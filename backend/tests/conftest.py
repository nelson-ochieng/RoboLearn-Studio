import os
import tempfile
from pathlib import Path

import pytest

root = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = "sqlite:///" + (Path(root.name) / "tests.db").as_posix()

from fastapi.testclient import TestClient
from robo.db import Base, engine
from robo.main import app, attempt_windows


@pytest.fixture
def client():
    attempt_windows.clear()
    with TestClient(app, base_url="http://localhost") as test:
        yield test
    Base.metadata.drop_all(engine)


def register(client, email="learner@example.org"):
    return client.post("/api/auth/register", json={
        "name": "Robo Learner", "email": email, "password": "secure-local-test-123",
    })
