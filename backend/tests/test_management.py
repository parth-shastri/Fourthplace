from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from loyalty.models import Transaction

from .conftest import PASSWORD


def test_analytics_uses_ledger_amounts(client, member, reward):
    client.post(
        f"/api/members/{member['id']}/purchases",
        json={
            "operation_id": str(uuid4()),
            "amount_minor": 25050,
            "receipt": "REPORT-1",
        },
    ).raise_for_status()
    client.post(
        f"/api/members/{member['id']}/redemptions",
        json={"operation_id": str(uuid4()), "reward_id": reward["id"]},
    ).raise_for_status()
    data = client.get("/api/analytics?days=7").json()
    assert len(data["series"]) == 7
    assert data["totals"]["spend_minor"] == 25050
    assert data["totals"]["points_earned"] == 25
    assert data["totals"]["points_redeemed"] == 10
    assert data["outstanding_points"] == 15
    assert data["totals"]["purchases"] == 1
    assert data["totals"]["redemptions"] == 1
    assert sum(row["spend_minor"] for row in data["series"]) == 25050
    assert data["top_members"][0]["id"] == member["id"]
    assert data["reward_redemptions"][0]["count"] == 1


def test_staff_can_use_an_email_as_the_username(client):
    account = {
        "username": "Sample.Person+cafe@Example.com",
        "name": "Sample Person",
        "password": PASSWORD,
    }
    result = client.post("/api/staff", json=account)
    assert result.status_code == 201
    assert result.json()["username"] == "sample.person+cafe@example.com"
    assert client.post("/api/staff", json=account).status_code == 409
    login = client.post(
        "/api/auth/login",
        json={"username": account["username"], "password": PASSWORD},
    )
    assert login.status_code == 200


@pytest.mark.parametrize("username", ["two words", "name/other", "<name>", ""])
def test_staff_username_rejects_other_characters(client, username):
    result = client.post(
        "/api/staff",
        json={"username": username, "name": "Sample", "password": PASSWORD},
    )
    assert result.status_code == 422


def test_staff_cannot_read_reports_or_manage_accounts(workspace, client):
    app, _ = workspace
    result = client.post(
        "/api/staff",
        json={"username": "counter", "name": "Counter staff", "password": PASSWORD},
    )
    assert result.status_code == 201
    with TestClient(app) as staff:
        login = staff.post(
            "/api/auth/login", json={"username": "counter", "password": PASSWORD}
        )
        staff.headers["X-CSRF-Token"] = login.json()["csrf_token"]
        assert staff.get("/api/analytics").status_code == 403
        assert staff.get("/api/staff").status_code == 403
        assert (
            staff.post(
                "/api/staff",
                json={"username": "other", "name": "Other", "password": PASSWORD},
            ).status_code
            == 403
        )
        assert staff.get("/api/members").status_code == 200


def test_access_changes_revoke_sessions(workspace, client):
    app, _ = workspace
    row = client.post(
        "/api/staff",
        json={"username": "counter", "name": "Counter", "password": PASSWORD},
    ).json()
    with TestClient(app) as staff:
        assert (
            staff.post(
                "/api/auth/login", json={"username": "counter", "password": PASSWORD}
            ).status_code
            == 200
        )
        assert staff.get("/api/members").status_code == 200
        assert (
            client.put(
                f"/api/staff/{row['id']}",
                json={"name": "Counter", "active": False, "is_admin": False},
            ).status_code
            == 200
        )
        assert staff.get("/api/members").status_code == 401


def test_cannot_remove_own_admin_access(client):
    me = client.get("/api/auth/session").json()["staff"]
    for values in [
        {"active": False, "is_admin": True},
        {"active": True, "is_admin": False},
    ]:
        assert (
            client.put(
                f"/api/staff/{me['id']}", json={"name": me["name"], **values}
            ).status_code
            == 422
        )


def test_staff_password_preserves_whitespace(workspace, client):
    app, _ = workspace
    password = "  a password with spaces  "
    assert (
        client.post(
            "/api/staff",
            json={"username": "spaced", "name": "Staff", "password": password},
        ).status_code
        == 201
    )
    with TestClient(app) as staff:
        assert (
            staff.post(
                "/api/auth/login",
                json={"username": "spaced", "password": password.strip()},
            ).status_code
            == 401
        )
        assert (
            staff.post(
                "/api/auth/login", json={"username": "spaced", "password": password}
            ).status_code
            == 200
        )


def test_analytics_groups_at_business_midnight(workspace, client, member):
    app, _ = workspace
    now = datetime.now(UTC)
    local_today = now.astimezone(__import__("zoneinfo").ZoneInfo("Asia/Kolkata")).date()
    boundary = datetime.combine(
        local_today,
        datetime.min.time(),
        tzinfo=__import__("zoneinfo").ZoneInfo("Asia/Kolkata"),
    ).astimezone(UTC)
    staff_id = client.get("/api/auth/session").json()["staff"]["id"]
    with app.state.sessions.begin() as db:
        for index, created in enumerate([boundary - timedelta(minutes=1), boundary]):
            db.add(
                Transaction(
                    operation_id=str(uuid4()),
                    member_id=member["id"],
                    staff_id=staff_id,
                    kind="purchase",
                    amount_minor=1000,
                    points=1,
                    balance_after=index + 1,
                    receipt=f"MIDNIGHT-{index}",
                    description="Test purchase",
                    created_at=created,
                )
            )
    data = client.get("/api/analytics?days=7").json()
    assert data["series"][-1]["purchases"] == 1
    assert data["series"][-2]["purchases"] == 1


def test_concurrent_admin_changes_keep_an_active_administrator(workspace, client):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier

    from sqlalchemy import select

    from loyalty.models import Staff

    app, _ = workspace
    first_id = client.get("/api/auth/session").json()["staff"]["id"]
    second = client.post(
        "/api/staff",
        json={
            "username": "second-admin",
            "name": "Second administrator",
            "password": PASSWORD,
            "is_admin": True,
        },
    ).json()
    barrier = Barrier(2)

    browsers = [TestClient(app), TestClient(app)]
    for browser, username in zip(browsers, ["admin", "second-admin"], strict=True):
        response = browser.post(
            "/api/auth/login", json={"username": username, "password": PASSWORD}
        )
        assert response.status_code == 200
        browser.headers["X-CSRF-Token"] = response.json()["csrf_token"]

    def disable_other(browser, target):
        barrier.wait(timeout=10)
        return browser.put(
            f"/api/staff/{target}",
            json={
                "name": "Administrator",
                "active": False,
                "is_admin": True,
            },
        ).status_code

    try:
        with ThreadPoolExecutor(max_workers=2) as executor:
            first = executor.submit(disable_other, browsers[0], second["id"])
            other = executor.submit(disable_other, browsers[1], first_id)
            statuses = [first.result(), other.result()]
    finally:
        for browser in browsers:
            browser.close()
    assert statuses.count(200) == 1
    assert any(status in {401, 403} for status in statuses)

    with app.state.sessions() as db:
        assert (
            len(
                list(
                    db.scalars(
                        select(Staff).where(
                            Staff.is_admin.is_(True), Staff.active.is_(True)
                        )
                    )
                )
            )
            == 1
        )


def test_mounted_api_preserves_authentication_and_private_cache_policy(workspace):
    from fastapi import FastAPI

    app, _ = workspace
    parent = FastAPI()
    parent.mount("/loyalty-api", app)
    with TestClient(parent) as browser:
        result = browser.post(
            "/loyalty-api/api/auth/login",
            headers={"Origin": "http://testserver"},
            json={"username": "admin", "password": PASSWORD},
        )
        assert result.status_code == 200
        assert result.headers["cache-control"] == "no-store"
        browser.headers["X-CSRF-Token"] = result.json()["csrf_token"]
        assert browser.get("/loyalty-api/api/members").status_code == 200
        assert (
            browser.post(
                "/loyalty-api/api/auth/logout",
                headers={"Origin": "https://untrusted.test"},
            ).status_code
            == 403
        )
        assert (
            browser.post(
                "/loyalty-api/api/auth/logout", headers={"Origin": "http://testserver"}
            ).status_code
            == 204
        )
