"""Temporary, authenticated workspaces for API tests."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from loyalty.main import create_app
from loyalty.models import Staff
from loyalty.security import hash_password
from loyalty.settings import Settings

PASSWORD = "a test password with spaces "
PROGRAM = {
    "name": "Test programme",
    "currency": "INR",
    "point_label": "points",
    "earn_mode": "spend",
    "spend_step_minor": 1000,
    "points_per_step": 1,
}


@pytest.fixture
def workspace(tmp_path: Path):
    app = create_app(
        Settings(
            _env_file=None,
            database_url=f"sqlite:///{tmp_path / 'test.sqlite3'}",
            allowed_hosts=["testserver"],
        )
    )
    with TestClient(app) as client:
        with app.state.sessions.begin() as db:
            db.add(
                Staff(
                    username="admin",
                    name="Test administrator",
                    is_admin=True,
                    password_hash=hash_password(PASSWORD),
                )
            )
        yield app, client


@pytest.fixture
def client(workspace):
    app, client = workspace
    result = client.post("/api/auth/login", json={"username": "admin", "password": PASSWORD})
    assert result.status_code == 200
    client.headers["X-CSRF-Token"] = result.json()["csrf_token"]
    result = client.put("/api/program", json=PROGRAM)
    assert result.status_code == 200
    return client


@pytest.fixture
def member(client):
    result = client.post(
        "/api/members",
        json={
            "name": "A regular",
            "phone": "+91 90000 00001",
            "card_identifier": "001801937924",
        },
    )
    assert result.status_code == 201
    return result.json()


@pytest.fixture
def reward(client):
    result = client.post(
        "/api/rewards", json={"name": "Test coffee", "description": "A sample", "cost": 10}
    )
    assert result.status_code == 201
    return result.json()
