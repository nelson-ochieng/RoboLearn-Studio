import hashlib
import secrets
import time

from fastapi import Depends, HTTPException, Request
from pwdlib import PasswordHash
from sqlalchemy.orm import Session as DB

from .db import Session, Token, User

passwords = PasswordHash.recommended()
DUMMY_HASH = passwords.hash(secrets.token_urlsafe(32))


def db():
    with Session() as session:
        yield session


def digest(token: str):
    return hashlib.sha256(token.encode()).hexdigest()


def get_user(request: Request, session: DB = Depends(db)):
    raw = request.cookies.get("robo_session", "")
    record = session.get(Token, digest(raw)) if raw else None
    if not record or record.expires <= int(time.time()):
        raise HTTPException(401, "Sign in to continue")
    return session.get(User, record.user_id)


def staff(user: User = Depends(get_user)):
    if user.role not in {"instructor", "administrator"}:
        raise HTTPException(403, "Instructor access required")
    return user


def administrator(user: User = Depends(get_user)):
    if user.role != "administrator":
        raise HTTPException(403, "Administrator access required")
    return user
