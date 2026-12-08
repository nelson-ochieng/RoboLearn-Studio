import os
from datetime import datetime, timezone

from sqlalchemy import JSON, ForeignKey, String, Text, UniqueConstraint, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./robo.db")
engine = create_engine(DATABASE_URL)
if engine.dialect.name == "sqlite":
    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")
        connection.execute("PRAGMA busy_timeout=5000")


class Base(DeclarativeBase):
    pass


Session = sessionmaker(engine, expire_on_commit=False)


def now():
    return datetime.now(timezone.utc).isoformat()


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    password: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(20), default="student")
    preferences: Mapped[dict] = mapped_column(JSON, default=dict)


class Token(Base):
    __tablename__ = "sessions"
    digest: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    expires: Mapped[int]


class Course(Base):
    __tablename__ = "courses"
    slug: Mapped[str] = mapped_column(String(80), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    track: Mapped[str] = mapped_column(String(40))
    level: Mapped[int]
    content: Mapped[dict] = mapped_column(JSON)


class Enrolment(Base):
    __tablename__ = "enrolments"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    course: Mapped[str] = mapped_column(ForeignKey("courses.slug"), primary_key=True)
    cursor: Mapped[int] = mapped_column(default=0)


class Attempt(Base):
    __tablename__ = "attempts"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    course: Mapped[str] = mapped_column(ForeignKey("courses.slug"))
    lesson: Mapped[int]
    score: Mapped[int]
    created: Mapped[str] = mapped_column(String(40), default=now)


class Certificate(Base):
    __tablename__ = "certificates"
    __table_args__ = (UniqueConstraint("user_id", "course"),)
    code: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    course: Mapped[str] = mapped_column(ForeignKey("courses.slug"))
    issued: Mapped[str] = mapped_column(String(40), default=now)


class Project(Base):
    __tablename__ = "projects"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(100))
    source: Mapped[dict] = mapped_column(JSON)
    repository: Mapped[str] = mapped_column(String(500), default="")


class Experiment(Base):
    __tablename__ = "experiments"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    result: Mapped[dict] = mapped_column(JSON)
    created: Mapped[str] = mapped_column(String(40), default=now)
