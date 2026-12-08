from pathlib import Path

from conftest import register
from robo.db import Session, User


def test_enrolment_grading_pdf_and_login(client):
    assert client.get("/api/progress").status_code == 401
    assert register(client).status_code == 201
    course = client.get("/api/courses/programming-explorer").json()
    assert "answer" not in course["lessons"][0]
    url = "/api/courses/programming-explorer"
    assert client.post(url + "/enrol").json()["cursor"] == 0
    assert client.post(url + "/lessons/1/answer", json={"option": 1}).status_code == 409
    assert client.post(url + "/lessons/0/answer", json={"option": 0}).json() == {"passed": False, "cursor": 0}
    assert client.get("/api/progress").json()["certificates"] == []
    assert client.post(url + "/lessons/0/answer", json={"option": 1}).json()["cursor"] == 1
    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/progress").status_code == 401
    assert client.post("/api/auth/login", json={"email": "learner@example.org", "password": "secure-local-test-123"}).status_code == 200
    assert client.get("/api/progress").json()["courses"]["programming-explorer"] == 1
    assert client.post(url + "/lessons/1/answer", json={"option": 1}).json()["cursor"] == 2
    client.post(url + "/lessons/1/answer", json={"option": 1})
    records = client.get("/api/progress").json()["certificates"]
    assert len(records) == 1
    code = records[0]["code"]
    assert client.get(f"/api/certificates/{code}").json()["course"] == "Programming Academy"
    pdf = client.get(f"/api/certificates/{code}/pdf")
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF-")


def test_admin_project_ownership_and_origin(client):
    student = register(client).json()
    assert client.get("/api/admin").status_code == 403
    payload = {"title": "Lab", "language": "JavaScript", "files": {"main.js": "print(1)"}}
    project = client.put("/api/projects/0", json=payload).json()
    assert client.put("/api/projects/0", json=payload | {"files": {"../bad": ""}}).status_code == 422
    assert client.post("/api/auth/logout", headers={"Origin": "https://untrusted.example"}).status_code == 403
    assert client.post("/api/auth/logout").status_code == 204
    admin = register(client, "owner@example.org").json()
    assert client.put(f"/api/projects/{project['id']}", json=payload).status_code == 404
    with Session.begin() as session:
        session.get(User, admin["id"]).role = "administrator"
    assert client.get("/api/admin").json()["counts"]["users"] == 2
    assert client.put(f"/api/admin/users/{student['id']}/instructor").json()["role"] == "instructor"
    course = {"slug":"new-course","level":1,"title":"New course","description":"Authoring test",
              "track":"math","objectives":["Learn"],"lessons":[{"title":"Adding","body":"Combining two quantities gives a sum.",
              "practical":"Add the values.","prompt":"One plus one?","choices":["2","3"],"answer":0}]}
    assert client.post("/api/staff/courses", json=course).status_code == 201
    assert client.get("/api/courses/new-course").status_code == 200


def test_numeric_upload_real_training_and_save(client):
    register(client)
    csv = (Path(__file__).parents[2] / "samples/study-scores.csv").read_text()
    payload = {"csv": csv, "target": "Score", "algorithm": "linear"}
    assert client.post("/api/training/preview", json=payload).json()["rows"] == 24
    assert client.post("/api/training/preview", json=payload | {"csv": "Hours,Score\n1,broken"}).status_code == 422
    response = client.post("/api/training", json=payload)
    assert response.status_code == 200, response.text
    run = response.json()
    assert run["train_rows"] == 18 and run["test_rows"] == 6
    assert .9 < run["metrics"]["r2"] < 1
    assert len(run["predictions"]) == 6
    assert client.get("/api/training").json()[0]["id"] == run["id"]


def test_dataset_csv_error_and_limit(client):
    register(client)
    assert client.post("/api/training/preview", json={"csv": 'A,B\n"1,2', "algorithm":"kmeans"}).status_code == 422
    assert client.post("/api/training/preview", content=b"x" * 1_000_001).status_code == 413


def test_prediction_from_saved_model(client):
    register(client)
    csv = "X,Y\n" + "\n".join(f"{x},{2*x+3}" for x in range(20))
    response = client.post("/api/training", json={"csv": csv, "target":"Y", "algorithm":"linear"})
    url = f"/api/training/{response.json()['id']}/predict"
    assert abs(client.post(url, json={"values":[50]}).json()["prediction"] - 103) < 1e-8
    assert client.post(url, json={"values":[50, 2]}).status_code == 422
    client.post("/api/auth/logout")
    register(client, "different@example.org")
    assert client.post(url, json={"values":[50]}).status_code == 404


def test_tutorials_include_ordered_labs_and_hide_answers(client):
    expected = {
        "javascript-tutorial": ["javascript"] * 5,
        "arduino-tutorial": ["digital", "button", "analog", "analog"],
        "robotics-tutorial": ["button", "analog", "distance", "drive", "button"],
    }
    for slug, labs in expected.items():
        lessons = client.get(f"/api/courses/{slug}").json()["lessons"]
        assert [item["lab"] for item in lessons] == labs
        assert all("answer" not in item for item in lessons)


def test_robotics_curriculum_matches_outline_and_links_real_projects(client):
    entries = client.get("/api/courses").json()
    modules = sorted((course for course in entries if course.get("programme") == "robotics-curriculum"),
                     key=lambda course: course["module"])
    assert [course["module"] for course in modules] == list(range(1, 31))
    assert sum(course["lesson_count"] - 1 for course in modules) == 172
    assert {course["level"] for course in modules} == set(range(1, 7))
    assert modules[1]["prerequisites"] == [modules[0]["slug"]]
    course = client.get("/api/courses/robotics-module-11").json()
    assert course["lessons"][0]["review"] is True
    practical = course["lessons"][-1]
    assert practical["guide"]["path"] == "/electronics/workbench?project=distance"
    assert len(practical["guide"]["steps"]) == 3
    assert "pulseIn" in practical["code"]
    assert all("answer" not in lesson for lesson in course["lessons"])


def test_robotics_checkpoint_unlocks_next_module(client):
    register(client)
    first = "/api/courses/robotics-module-01"
    second = "/api/courses/robotics-module-02"
    assert client.post(second + "/enrol").status_code == 409
    assert client.post(first + "/enrol").status_code == 200
    for index in range(5):
        response = client.post(f"{first}/lessons/{index}/answer", json={"option": 0})
        assert response.json()["cursor"] == index + 1
    assert client.post(first + "/lessons/5/answer", json={"option": 1}).json()["passed"] is False
    assert client.post(second + "/enrol").status_code == 409
    assert client.post(first + "/lessons/5/answer", json={"option": 0}).json()["passed"] is True
    assert client.post(second + "/enrol").status_code == 200


def test_academies_have_full_editor_coverage_and_course_plans(client):
    courses = [course for course in client.get("/api/courses").json() if "academy" in course]
    language_slugs = {"javascript", "python", "typescript", "java", "c", "cpp", "csharp", "php", "go",
                      "rust", "kotlin", "swift", "dart", "ruby", "r", "sql", "html", "css", "bash",
                      "powershell", "arduino", "micropython"}
    assert {course["slug"].removeprefix("academy-programming-") for course in courses
            if course["track"] == "programming"} == language_slugs
    assert sum(course["track"] == "ai" for course in courses) == 11
    for course in courses:
        detail = client.get("/api/courses/" + course["slug"]).json()
        assert detail["academy"]["reference"]["url"].startswith("https://")
        assert len(detail["lessons"]) == 4
        assert detail["lessons"][-1]["title"] == "Project and review"
        for lesson in detail["lessons"]:
            assert "answer" not in lesson
            assert len(lesson["choices"]) == 3
            assert len(lesson["plan"]["steps"]) == 3
    js = client.get("/api/courses/academy-programming-javascript").json()
    assert js["lessons"][0]["lab"] == "javascript"
    assert "12 false" == js["lessons"][0]["plan"]["expected"]
    ai = client.get("/api/courses/academy-ai-regression").json()
    assert ai["lessons"][0]["plan"]["path"] == "/training"
    assert ai["prerequisites"] == ["academy-ai-foundations"]
