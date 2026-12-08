from collections import defaultdict, deque
from contextlib import asynccontextmanager
import csv
import io
import json
import logging
import os
from pathlib import Path
import secrets
import subprocess
import sys
from threading import BoundedSemaphore, Lock
import time
import urllib.error
import urllib.request

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from reportlab.pdfgen import canvas
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DB

from .content import seed_courses
from .db import Attempt, Base, Certificate, Course, Enrolment, Experiment, Project, Session, Token, User, engine
from .schemas import Answer, AuthorCourse, Credentials, PredictionRequest, Profile, ProjectInput, Registration, TrainRequest, TutorRequest
from .predict import predict
from .security import DUMMY_HASH, administrator, db, digest, get_user, passwords, staff
from .training import read_dataset


@asynccontextmanager
async def lifespan(_):
    Base.metadata.create_all(engine)
    with Session.begin() as session:
        for data in seed_courses():
            if not session.get(Course, data["slug"]):
                session.add(Course(**data))
    yield


app = FastAPI(title="RoboLearn Studio", version="0.1.0", lifespan=lifespan)
attempt_windows = defaultdict(deque)
window_lock = Lock()
training_slot = BoundedSemaphore(1)
logger = logging.getLogger("uvicorn.error")


class RequestLimits:
    """Apply a streamed body limit before JSON parsing, including chunked uploads."""
    def __init__(self, application):
        self.application = application

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] not in {"POST", "PUT", "PATCH", "DELETE"}:
            await self.application(scope, receive, send)
            return
        headers = dict(scope["headers"])
        origin = headers.get(b"origin")
        # Loopback development and same-origin production only.
        allowed = {b"http://" + headers.get(b"host", b""), b"http://localhost:5173", b"http://127.0.0.1:5173"}
        if origin and origin not in allowed:
            await JSONResponse({"detail": "Request origin is not allowed"}, 403)(scope, receive, send)
            return
        body = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            body.extend(message.get("body", b""))
            if len(body) > 1_000_000:
                await JSONResponse({"detail": "Request exceeds 1 MB"}, 413)(scope, receive, send)
                return
            if not message.get("more_body", False):
                break

        sent_body = False

        async def replay():
            nonlocal sent_body
            if sent_body:
                return await receive()
            sent_body = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        await self.application(scope, replay, send)


app.add_middleware(RequestLimits)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "[::1]"])


def rate_limit(request, bucket, limit, seconds):
    key = (request.client.host, bucket)
    current = time.monotonic()
    with window_lock:
        if len(attempt_windows) >= 1024:
            for entry in list(attempt_windows):
                values = attempt_windows[entry]
                if not values or current - values[-1] > 120:
                    del attempt_windows[entry]
            if key not in attempt_windows and len(attempt_windows) >= 1024:
                raise HTTPException(429, "Too many clients. Try again shortly.")
        window = attempt_windows[key]
        while window and window[0] <= current - seconds:
            window.popleft()
        if len(window) >= limit:
            raise HTTPException(429, "Too many requests. Try again shortly.")
        window.append(current)


def public_user(user):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "preferences": user.preferences}


def sign_in(response, session, user):
    raw = secrets.token_urlsafe(32)
    expires = int(time.time()) + 8 * 3600
    session.execute(delete(Token).where(Token.expires <= int(time.time())))
    session.add(Token(digest=digest(raw), user_id=user.id, expires=expires))
    session.commit()
    response.set_cookie("robo_session", raw, httponly=True, samesite="strict", max_age=8 * 3600, path="/api")
    return public_user(user)


@app.get("/api/health")
def health():
    return {"status": "ok", "training": "CPU", "logical_cpus": os.cpu_count(), "ollama_model": os.getenv("OLLAMA_MODEL") or None}


@app.post("/api/auth/register", status_code=201)
def register(payload: Registration, response: Response, request: Request, session: DB = Depends(db)):
    rate_limit(request, "register", 6, 120)
    user = User(email=payload.email.lower(), name=payload.name, password=passwords.hash(payload.password))
    session.add(user)
    try:
        session.flush()
    except IntegrityError as error:
        raise HTTPException(409, "An account already uses that email") from error
    return sign_in(response, session, user)


@app.post("/api/auth/login")
def login(payload: Credentials, response: Response, request: Request, session: DB = Depends(db)):
    rate_limit(request, "login", 12, 120)
    user = session.scalar(select(User).where(User.email == payload.email.lower()))
    valid = passwords.verify(payload.password, user.password if user else DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(401, "Email or password is incorrect")
    old = request.cookies.get("robo_session")
    if old:
        session.execute(delete(Token).where(Token.digest == digest(old)))
    return sign_in(response, session, user)


@app.post("/api/auth/logout", status_code=204)
def logout(request: Request, response: Response, session: DB = Depends(db)):
    raw = request.cookies.get("robo_session")
    if raw:
        session.execute(delete(Token).where(Token.digest == digest(raw)))
        session.commit()
    response.delete_cookie("robo_session", path="/api")


@app.get("/api/me")
def profile(user: User = Depends(get_user)):
    return public_user(user)


@app.put("/api/me")
def change_profile(payload: Profile, user: User = Depends(get_user), session: DB = Depends(db)):
    user.name = payload.name
    user.preferences = payload.model_dump(exclude={"name"})
    session.commit()
    return public_user(user)


def course_summary(course):
    return {"slug": course.slug, "title": course.title, "description": course.description,
            "track": course.track, "level": course.level, "lesson_count": len(course.content["lessons"]),
            "prerequisites": course.content["prerequisites"], "objectives": course.content["objectives"],
            **{key: course.content[key] for key in ("programme", "module", "level_title", "academy") if key in course.content}}


def find_course(session, slug):
    course = session.get(Course, slug)
    if not course:
        raise HTTPException(404, "Course was not found")
    return course


@app.get("/api/courses")
def courses(session: DB = Depends(db)):
    return [course_summary(course) for course in session.scalars(select(Course).order_by(Course.level, Course.title))]


@app.get("/api/courses/{slug}")
def course_detail(slug: str, session: DB = Depends(db)):
    course = find_course(session, slug)
    return course_summary(course) | {
        "lessons": [{key: value for key, value in lesson.items() if key != "answer"}
                    for lesson in course.content["lessons"]]
    }


@app.get("/api/progress")
def progress(user: User = Depends(get_user), session: DB = Depends(db)):
    enrolments = session.scalars(select(Enrolment).where(Enrolment.user_id == user.id))
    attempts = session.scalars(select(Attempt).where(Attempt.user_id == user.id).order_by(Attempt.id.desc()).limit(50))
    certificates = session.scalars(select(Certificate).where(Certificate.user_id == user.id))
    return {"courses": {entry.course: entry.cursor for entry in enrolments},
            "history": [{"course": entry.course, "lesson": entry.lesson, "score": entry.score, "when": entry.created}
                        for entry in attempts],
            "certificates": [{"course": entry.course, "code": entry.code, "issued": entry.issued}
                             for entry in certificates]}


@app.post("/api/courses/{slug}/enrol")
def enrol(slug: str, user: User = Depends(get_user), session: DB = Depends(db)):
    course = find_course(session, slug)
    existing = session.get(Enrolment, (user.id, slug))
    if existing:
        return {"cursor": existing.cursor}
    for required in course.content["prerequisites"]:
        record = session.scalar(select(Certificate).where(Certificate.user_id == user.id, Certificate.course == required))
        if not record:
            raise HTTPException(409, f"Complete {required} first")
    session.add(Enrolment(user_id=user.id, course=slug))
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        return {"cursor": session.get(Enrolment, (user.id, slug)).cursor}
    return {"cursor": 0}


@app.post("/api/courses/{slug}/lessons/{index}/answer")
def answer(slug: str, index: int, payload: Answer, user: User = Depends(get_user), session: DB = Depends(db)):
    course = find_course(session, slug)
    lessons = course.content["lessons"]
    if not 0 <= index < len(lessons):
        raise HTTPException(404, "Lesson was not found")
    enrolment = session.get(Enrolment, (user.id, slug))
    if not enrolment or index > enrolment.cursor:
        raise HTTPException(409, "Enrol and complete earlier lessons first")
    lesson = lessons[index]
    if payload.option >= len(lesson["choices"]):
        raise HTTPException(422, "Select one of the listed choices")
    passed = payload.option == lesson["answer"]
    cursor = enrolment.cursor
    session.add(Attempt(user_id=user.id, course=slug, lesson=index, score=int(passed)))
    if passed and index == cursor:
        changed = session.execute(update(Enrolment).where(
            Enrolment.user_id == user.id, Enrolment.course == slug, Enrolment.cursor == index
        ).values(cursor=index + 1))
        cursor = index + 1
        if changed.rowcount and cursor == len(lessons):
            session.add(Certificate(code=secrets.token_urlsafe(18), user_id=user.id, course=slug))
    session.commit()
    return {"passed": passed, "cursor": cursor}


@app.get("/api/certificates/{code}")
def verify(code: str, session: DB = Depends(db)):
    entry = session.get(Certificate, code)
    if not entry:
        raise HTTPException(404, "Certificate was not found")
    return {"code": code, "name": session.get(User, entry.user_id).name,
            "course": find_course(session, entry.course).title, "issued": entry.issued}


@app.get("/api/certificates/{code}/pdf")
def certificate_pdf(code: str, user: User = Depends(get_user), session: DB = Depends(db)):
    entry = session.get(Certificate, code)
    if not entry or entry.user_id != user.id:
        raise HTTPException(404, "Certificate was not found")
    info = verify(code, session)
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=(842, 595))
    pdf.setTitle("RoboLearn Studio Certificate")
    pdf.setFillColorRGB(0.04, 0.11, 0.22)
    pdf.rect(0, 0, 842, 595, fill=1)
    pdf.setFillColorRGB(0.85, 0.96, 1)
    for y, size, label in [(480, 20, "ROBOLEARN STUDIO"), (396, 36, "Certificate of Completion"),
                           (320, 27, info["name"]), (265, 20, info["course"]),
                           (170, 12, "Issued " + info["issued"][:10]), (143, 13, "Verification ID  " + code)]:
        while size > 8 and pdf.stringWidth(label, "Helvetica", size) > 750:
            size -= 1
        pdf.setFont("Helvetica", size)
        pdf.drawCentredString(421, y, label)
    pdf.save()
    return Response(buffer.getvalue(), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="RoboLearn-{code}.pdf"'})


@app.post("/api/staff/courses", status_code=201)
def author_course(payload: AuthorCourse, _: User = Depends(staff), session: DB = Depends(db)):
    data = payload.model_dump()
    if data["slug"] in data["prerequisites"] or any(not session.get(Course, slug) for slug in data["prerequisites"]):
        raise HTTPException(422, "Select existing prerequisite courses")
    if payload.level > 1 and not any(session.get(Course, slug).level == payload.level - 1 for slug in payload.prerequisites):
        raise HTTPException(422, "Add a prerequisite from the previous level")
    content = {key: data.pop(key) for key in ("prerequisites", "objectives", "lessons")}
    session.add(Course(**data, content=content))
    try:
        session.commit()
    except IntegrityError as error:
        raise HTTPException(409, "Course slug already exists") from error
    return {"slug": payload.slug}


@app.get("/api/admin")
def admin_panel(_: User = Depends(administrator), session: DB = Depends(db)):
    return {"users": [public_user(user) for user in session.scalars(select(User).limit(200))],
            "counts": {table.__tablename__: session.scalar(select(func.count()).select_from(table))
                       for table in (User, Course, Enrolment, Attempt, Certificate, Project, Experiment)}}


@app.put("/api/admin/users/{user_id}/{role}")
def change_role(user_id: int, role: str, actor: User = Depends(administrator), session: DB = Depends(db)):
    target = session.get(User, user_id)
    if not target:
        raise HTTPException(404, "User was not found")
    if role not in {"student", "instructor", "administrator"} or actor.id == user_id:
        raise HTTPException(422, "Select a valid role for another account")
    target.role = role
    session.commit()
    return public_user(target)


def project_view(record):
    return {"id": record.id, "title": record.title, "repository": record.repository, **record.source}


@app.get("/api/projects")
def projects(user: User = Depends(get_user), session: DB = Depends(db)):
    return [project_view(row) for row in session.scalars(select(Project).where(Project.user_id == user.id).order_by(Project.id.desc()))]


@app.put("/api/projects/{project_id}")
def save_project(project_id: int, payload: ProjectInput, user: User = Depends(get_user), session: DB = Depends(db)):
    record = session.get(Project, project_id) if project_id else Project(user_id=user.id)
    if not record or record.user_id != user.id:
        raise HTTPException(404, "Project was not found")
    record.title = payload.title
    record.repository = payload.repository
    record.source = payload.model_dump(include={"language", "files"})
    session.add(record)
    session.commit()
    return project_view(record)


@app.post("/api/training/preview")
def preview(payload: TrainRequest, _: User = Depends(get_user)):
    try:
        names, rows, removed = read_dataset(payload.csv, payload.drop_missing)
    except (ValueError, csv.Error) as error:
        raise HTTPException(422, str(error)) from error
    return {"columns": names, "rows": len(rows), "preview": rows[:8], "removed": removed}


@app.get("/api/training")
def experiments(user: User = Depends(get_user), session: DB = Depends(db)):
    rows = session.scalars(select(Experiment).where(Experiment.user_id == user.id).order_by(Experiment.id.desc()).limit(12))
    return [{"id": row.id, "created": row.created, **row.result} for row in rows]


@app.post("/api/training")
def fit(payload: TrainRequest, request: Request, user: User = Depends(get_user), session: DB = Depends(db)):
    rate_limit(request, "training", 8, 120)
    if not training_slot.acquire(blocking=False):
        raise HTTPException(429, "Another training run is in progress")
    try:
        worker = subprocess.run([sys.executable, "-m", "robo.training"], input=payload.model_dump_json(),
                                encoding="utf-8", capture_output=True, timeout=40, check=False)
        if worker.returncode:
            logger.error("Training worker exited with status %s", worker.returncode)
            raise HTTPException(503, "Training worker failed. Check the local installation.")
        result = json.loads(worker.stdout)
        if "error" in result:
            raise HTTPException(422, result["error"])
        record = Experiment(user_id=user.id, result=result)
        session.add(record)
        session.commit()
        return {"id": record.id, "created": record.created, **result}
    except subprocess.TimeoutExpired as error:
        raise HTTPException(504, "Training reached its 40-second limit") from error
    finally:
        training_slot.release()


@app.post("/api/training/{experiment_id}/predict")
def infer(experiment_id: int, payload: PredictionRequest, user: User = Depends(get_user), session: DB = Depends(db)):
    entry = session.get(Experiment, experiment_id)
    if not entry or entry.user_id != user.id:
        raise HTTPException(404, "Experiment was not found")
    try:
        value = predict(entry.result["algorithm"], entry.result["model"], payload.values)
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    return {"prediction": value}


@app.post("/api/tutor")
def tutor(payload: TutorRequest, request: Request, user: User = Depends(get_user), session: DB = Depends(db)):
    rate_limit(request, "tutor", 6, 120)
    model = os.getenv("OLLAMA_MODEL")
    if not model:
        raise HTTPException(503, "Set OLLAMA_MODEL to an installed local model and restart the API")
    context = "General learning question."
    if payload.course:
        course = find_course(session, payload.course)
        entry = session.get(Enrolment, (user.id, course.slug))
        lesson = course.content["lessons"][min(entry.cursor if entry else 0, len(course.content["lessons"]) - 1)]
        context = f'Course: {course.title}. Lesson: {lesson["title"]}. {lesson["body"]}'
    body = json.dumps({"model": model, "stream": False, "options": {"num_predict": 450, "num_ctx": 2048},
                       "system": "You are a technology tutor. Give practical hints and acknowledge uncertainty. " + context,
                       "prompt": payload.question}).encode()
    req = urllib.request.Request("http://127.0.0.1:11434/api/generate", body, {"Content-Type": "application/json"})
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(req, timeout=60) as result:
            reply = json.loads(result.read(150_000))["response"]
        if not reply.strip():
            raise ValueError("Empty tutor response")
    except (OSError, ValueError, KeyError) as error:
        raise HTTPException(503, "Ollama could not answer. Check whether the selected model is installed and running.") from error
    return {"answer": reply}


dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (dist / "index.html").exists():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str):
        if path == "api" or path.startswith("api/"):
            raise HTTPException(404, "API endpoint was not found")
        if path in {"sw.js", "manifest.webmanifest", "icon.svg"}:
            return FileResponse(dist / path)
        return FileResponse(dist / "index.html")
