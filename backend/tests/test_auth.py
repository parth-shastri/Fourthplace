"""Staff access, CSRF, session lifecycle and demo isolation."""

import time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from loyalty.main import create_app
from loyalty.models import LoginAttempt, Staff, StaffSession
from loyalty.security import hash_password
from loyalty.seed import DEMO_MEMBERS
from loyalty.settings import Settings

from .conftest import PASSWORD, PROGRAM


@pytest.mark.parametrize(
    "path", ["/members", "/activity", "/program", "/rewards", "/dashboard"]
)
def test_customer_records_require_staff_login(workspace, path):
    _, client = workspace
    assert client.get(f"/api{path}").status_code == 401


def test_unconfigured_program_does_not_award_points(workspace):
    _, client = workspace
    result = client.post(
        "/api/auth/login", json={"username": "admin", "password": PASSWORD}
    )
    client.headers["X-CSRF-Token"] = result.json()["csrf_token"]
    assert not client.get("/api/program").json()["configured"]
    member = client.post(
        "/api/members",
        json={
            "name": "New regular",
            "phone": "+919000000001",
            "card_identifier": "0001",
        },
    ).json()
    result = client.post(
        f"/api/members/{member['id']}/purchases",
        json={
            "operation_id": "00000000-0000-4000-8000-000000000001",
            "amount_minor": 1000,
            "receipt": "1",
        },
    )
    assert result.status_code == 422
    assert client.get("/api/activity").json() == []


def test_csrf_and_cross_origin_requests_are_rejected(client):
    csrf = client.headers.pop("X-CSRF-Token")
    assert client.put("/api/program", json=PROGRAM).status_code == 403
    client.headers["X-CSRF-Token"] = csrf
    assert (
        client.put(
            "/api/program", json=PROGRAM, headers={"Origin": "https://other.test"}
        ).status_code
        == 403
    )
    assert client.put("/api/program", json=PROGRAM).status_code == 200


def test_non_admin_cannot_change_programme(workspace):
    app, client = workspace
    with app.state.sessions.begin() as db:
        db.add(
            Staff(
                username="counter",
                name="Counter",
                password_hash=hash_password(PASSWORD),
            )
        )
    result = client.post(
        "/api/auth/login", json={"username": "counter", "password": PASSWORD}
    )
    client.headers["X-CSRF-Token"] = result.json()["csrf_token"]
    assert client.put("/api/program", json=PROGRAM).status_code == 403
    assert client.post("/api/rewards", json={"name": "x", "cost": 1}).status_code == 403
    assert client.get("/api/members").status_code == 200


def test_logout_revokes_the_server_session(client):
    token = client.cookies.get("loyalty_session")
    assert client.post("/api/auth/logout").status_code == 204
    client.cookies.set("loyalty_session", token)
    assert client.get("/api/members").status_code == 401


def test_expired_session_cannot_read_member_data(client, workspace):
    app, _ = workspace
    with app.state.sessions.begin() as db:
        session = db.scalar(select(StaffSession))
        session.expires_at = int(time.time()) - 1
    assert client.get("/api/members").status_code == 401


def test_disabled_account_cannot_use_existing_session(client, workspace):
    app, _ = workspace
    with app.state.sessions.begin() as db:
        staff = db.scalar(select(Staff).where(Staff.username == "admin"))
        staff.active = False
    assert client.get("/api/members").status_code == 401


def test_login_throttles_repeated_incorrect_passwords(workspace):
    _, client = workspace
    for _ in range(5):
        assert (
            client.post(
                "/api/auth/login", json={"username": "admin", "password": "wrong"}
            ).status_code
            == 401
        )
    assert (
        client.post(
            "/api/auth/login", json={"username": "admin", "password": PASSWORD}
        ).status_code
        == 429
    )


def test_demo_login_is_disabled_in_real_workspace(workspace):
    _, client = workspace
    assert client.post("/api/auth/demo").status_code == 404


def test_demo_cannot_be_enabled_on_a_real_database(tmp_path):
    with pytest.raises(ValueError, match="separate SQLite database"):
        create_app(
            Settings(
                database_url=f"sqlite:///{tmp_path / 'loyalty.sqlite3'}", demo_mode=True
            )
        )


def test_demo_has_a_separate_database_and_explicit_mode(tmp_path):
    app = create_app(
        Settings(
            database_url=f"sqlite:///{tmp_path / 'demo.sqlite3'}",
            demo_mode=True,
            allowed_hosts=["testserver"],
        )
    )
    with TestClient(app) as client:
        assert client.get("/api/bootstrap").json()["demo_mode"] is True
        result = client.post("/api/auth/demo")
        assert result.status_code == 200
        client.headers["X-CSRF-Token"] = result.json()["csrf_token"]
        members = client.get("/api/members").json()
        assert len(members) == len(DEMO_MEMBERS)
        report = client.get("/api/analytics?days=90").json()
        assert report["totals"]["purchases"] and report["previous"]["purchases"]
        assert report["outstanding_points"] == sum(row["balance"] for row in members)


def test_currency_cannot_change_after_initialization(client):
    result = client.put("/api/program", json={**PROGRAM, "currency": "USD"})
    assert result.status_code == 422
    assert client.get("/api/program").json()["currency"] == "INR"


def test_session_cookie_and_private_responses_are_protected(workspace):
    _, client = workspace
    result = client.post(
        "/api/auth/login", json={"username": "admin", "password": PASSWORD}
    )
    cookie = result.headers["set-cookie"].casefold()
    assert "httponly" in cookie
    assert "samesite=strict" in cookie
    assert result.headers["cache-control"] == "no-store"
    assert result.headers["x-frame-options"] == "DENY"


def test_staff_page_loads_and_host_validation_is_active(workspace):
    _, client = workspace
    result = client.get("/", follow_redirects=False)
    assert result.status_code == 307
    assert result.headers["location"] == "/staff"
    assert client.get("/", headers={"Host": "untrusted.test"}).status_code == 400


@pytest.mark.parametrize("username", [1, None, "   "])
def test_invalid_username_is_a_validation_error(workspace, username):
    _, client = workspace
    result = client.post(
        "/api/auth/login", json={"username": username, "password": PASSWORD}
    )
    assert result.status_code == 422


def test_expired_login_lockout_restarts_the_attempt_counter(workspace):
    app, client = workspace
    for _ in range(5):
        client.post("/api/auth/login", json={"username": "admin", "password": "wrong"})
    with app.state.sessions.begin() as db:
        attempt = db.scalar(select(LoginAttempt))
        attempt.locked_until = int(time.time()) - 1
    for _ in range(5):
        assert (
            client.post(
                "/api/auth/login", json={"username": "admin", "password": "wrong"}
            ).status_code
            == 401
        )
    assert (
        client.post(
            "/api/auth/login", json={"username": "admin", "password": PASSWORD}
        ).status_code
        == 429
    )


def test_guide_is_public_generic_and_has_working_script_policy(workspace):
    _, client = workspace
    result = client.get("/guide")
    assert result.status_code == 200
    assert "How an NFC Loyalty System Works" in result.text
    assert "Fourth Place" not in result.text
    assert "6b292edc-9044-83ec-ab30-987b805aee60" in result.text
    assert "sha256-" in result.headers["content-security-policy"]
    assert "'unsafe-inline'" not in result.headers["content-security-policy"]


def test_data_and_rules_survive_an_application_restart(client, member, workspace):
    app, _ = workspace
    restarted = create_app(app.state.settings)
    with TestClient(restarted) as other:
        result = other.post(
            "/api/auth/login", json={"username": "admin", "password": PASSWORD}
        )
        assert result.status_code == 200
        assert (
            other.get(f"/api/members/{member['id']}").json()["name"] == member["name"]
        )
        assert other.get("/api/program").json()["configured"] is True


def test_a_configured_website_can_forward_staff_requests(tmp_path):
    app = create_app(
        Settings(
            _env_file=None,
            database_url=f"sqlite:///{tmp_path / 'proxy.sqlite3'}",
            allowed_hosts=["testserver"],
            allowed_origins=["https://www.example.com"],
        )
    )
    login = {"username": "nobody", "password": "a wrong password"}
    with TestClient(app) as client:
        for origin, status in (
            ("https://www.example.com", 401),
            ("http://www.example.com", 403),
            ("https://www.example.com.evil.test", 403),
        ):
            result = client.post(
                "/api/auth/login", json=login, headers={"Origin": origin}
            )
            assert result.status_code == status


def test_loyalty_shares_a_website_postgres_server(monkeypatch):
    monkeypatch.delenv("LOYALTY_DATABASE_URL", raising=False)
    monkeypatch.setenv("DATABASE_URL", "postgres://user@db.example/site")
    assert Settings(_env_file=None).database_url == "postgresql://user@db.example/site"
    monkeypatch.setenv("LOYALTY_DATABASE_URL", "postgresql://user@db.example/other")
    assert Settings(_env_file=None).database_url == "postgresql://user@db.example/other"
    monkeypatch.delenv("LOYALTY_DATABASE_URL")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///./database/fourth_place.db")
    assert Settings(_env_file=None).database_url == "sqlite:///data/loyalty.sqlite3"


def test_render_refuses_a_temporary_loyalty_database(monkeypatch):
    monkeypatch.delenv("LOYALTY_DATABASE_URL", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("RENDER", "true")
    with pytest.raises(ValueError, match="durable database"):
        Settings(_env_file=None)


def test_first_administrator_comes_from_the_settings_once(tmp_path):
    def open_workspace(password):
        return TestClient(
            create_app(
                Settings(
                    _env_file=None,
                    database_url=f"sqlite:///{tmp_path / 'first.sqlite3'}",
                    allowed_hosts=["testserver"],
                    admin_username="Owner",
                    admin_password=password,
                )
            )
        )

    def login(client, password):
        return client.post(
            "/api/auth/login", json={"username": "owner", "password": password}
        ).status_code

    with open_workspace(PASSWORD) as client:
        assert login(client, PASSWORD) == 200
        assert client.post("/api/auth/demo").status_code == 404
    with open_workspace("another long password") as client:
        assert login(client, "another long password") == 401
        assert login(client, PASSWORD) == 200


@pytest.mark.parametrize("values", [("owner", "tooshort"), ("owner", ""), ("", PASSWORD)])
def test_first_administrator_settings_are_checked(values):
    username, password = values
    with pytest.raises(ValueError) as error:
        Settings(_env_file=None, admin_username=username, admin_password=password)
    assert not password or password not in str(error.value)
