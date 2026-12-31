"""Configured earning rules and coupons, through the API and at fixed times."""

import sqlite3
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import func, select

import loyalty
from loyalty.db import create_database
from loyalty.models import Coupon, Member, Staff, Transaction
from loyalty.schemas import PurchaseInput
from loyalty.service import LoyaltyError, purchase_result, record_purchase
from loyalty.settings import Settings

ZONE = ZoneInfo("Asia/Kolkata")
# A Wednesday, 16:00 in the cafe.
QUIET = datetime(2027, 1, 6, 16, 0, tzinfo=ZONE).astimezone(UTC)


def rule(client, active=True, name="Rule", **config):
    result = client.post("/api/rules", json={"name": name, "active": active, "config": config})
    assert result.status_code == 201, result.text
    return result.json()


def coupon(client, **changes):
    data = {"code": "SAVE", "name": "Coupon", "kind": "amount_off", "value": 5000, "active": True}
    result = client.post("/api/coupons", json=data | changes)
    assert result.status_code == 201, result.text
    return result.json()


def buy(client, member, amount=10_000, **extra):
    data = {"amount_minor": amount, "receipt": f"B-{uuid4()}", "operation_id": str(uuid4())}
    return client.post(f"/api/members/{member['id']}/purchases", json=data | extra)


def quote(client, member, amount=10_000, **extra):
    return client.post(f"/api/members/{member['id']}/quote", json={"amount_minor": amount, **extra})


def profile(client, member):
    return client.get(f"/api/members/{member['id']}").json()


def enroll(client, number, **extra):
    data = {"name": f"M{number}", "phone": f"+9190000001{number}", "card_identifier": f"C{number}"}
    result = client.post("/api/members", json=data | extra)
    assert result.status_code == 201, result.text
    return result.json()


@pytest.fixture
def buy_at(workspace, member):
    app, _ = workspace

    def run(now, amount=10_000, **extra):
        with app.state.sessions() as db:
            staff = db.scalar(select(Staff).where(Staff.username == "admin"))
            data = PurchaseInput(
                operation_id=uuid4(), receipt=str(uuid4()), amount_minor=amount, **extra
            )
            row = record_purchase(db, member["id"], staff, data, ZONE, now)
            return purchase_result(db, row)["total_points"]

    return run


@pytest.fixture(autouse=True)
def ledger_matches_balances(workspace):
    yield
    app, _ = workspace
    with app.state.sessions() as db:
        for member in db.scalars(select(Member)):
            rows = list(
                db.scalars(
                    select(Transaction)
                    .where(Transaction.member_id == member.id)
                    .order_by(Transaction.created_at)
                )
            )
            assert member.balance == sum(row.points for row in rows)


def test_inactive_rules_change_nothing(client, member):
    rule(client, active=False, kind="milestone", every_visits=2, points=50)
    rule(client, active=False, kind="limit", min_spend_minor=1_000_000)
    assert [buy(client, member).json()["total_points"] for _ in range(2)] == [10, 10]


def test_welcome_bonus_is_a_ledger_entry(client):
    rule(client, name="Welcome", kind="welcome", points=50)
    member = enroll(client, 1)
    assert member["balance"] == 50
    [row] = client.get(f"/api/members/{member['id']}/activity").json()
    assert (row["kind"], row["points"], row["description"]) == ("bonus", 50, "Welcome")
    assert profile(client, member)["visits"] == 0


def test_milestone_repeats_and_retry_does_not_award_twice(client, member):
    rule(client, kind="milestone", every_visits=2, points=100)
    ids = {"receipt": "SAME", "operation_id": str(uuid4())}
    assert buy(client, member).json()["total_points"] == 10
    first, retry = buy(client, member, **ids), buy(client, member, **ids)
    assert first.json() == retry.json()
    assert first.json()["total_points"] == 110
    assert first.json()["bonuses"] == [{"description": "Rule - visit 2", "points": 100}]
    assert [buy(client, member).json()["total_points"] for _ in range(2)] == [10, 110]
    assert profile(client, member)["balance"] == 240


def test_minimum_spend_records_the_purchase_without_earning_or_counting(client, member):
    rule(client, kind="limit", min_spend_minor=20_000)
    rule(client, kind="milestone", every_visits=2, points=100)
    small = buy(client, member, 19_999)
    assert small.status_code == 200
    assert small.json()["total_points"] == 0
    assert buy(client, member, 20_000).json()["total_points"] == 20
    assert buy(client, member, 20_000).json()["total_points"] == 120
    assert profile(client, member)["visits"] == 3


def test_daily_cap_resets_at_local_midnight(client, buy_at):
    rule(client, kind="limit", max_per_day=1)
    late = datetime(2027, 1, 6, 23, 59, tzinfo=ZONE).astimezone(UTC)
    assert [buy_at(late), buy_at(late), buy_at(late + timedelta(minutes=1))] == [10, 0, 10]


@pytest.mark.parametrize(
    "offset,points",
    [
        (timedelta(0), 20),
        (timedelta(hours=-1), 20),
        (timedelta(hours=-1, minutes=-1), 10),
        (timedelta(hours=2), 10),
        (timedelta(days=1), 10),
    ],
)
def test_quiet_hours_use_local_day_and_time(client, buy_at, offset, points):
    rule(client, kind="hours", days=[2], start="15:00", end="18:00", multiplier_percent=200)
    assert buy_at(QUIET + offset) == points


@pytest.mark.parametrize(
    "birthday,now,points",
    [
        ("12-30", datetime(2027, 1, 2, 8, tzinfo=UTC), 20),
        ("12-29", datetime(2027, 1, 2, 8, tzinfo=UTC), 10),
        ("01-02", datetime(2026, 12, 30, 8, tzinfo=UTC), 20),
        ("02-29", datetime(2027, 2, 28, 8, tzinfo=UTC), 20),
        (None, datetime(2027, 1, 2, 8, tzinfo=UTC), 10),
    ],
)
def test_birthday_window_crosses_the_year(client, member, buy_at, birthday, now, points):
    rule(client, kind="birthday", days_either_side=3, multiplier_percent=200)
    path = f"/api/members/{member['id']}/birthday"
    assert client.put(path, json={"birthday": birthday}).status_code == 204
    assert buy_at(now) == points


def test_tier_uses_a_rolling_period(client, buy_at):
    rule(
        client, kind="tier", qualify_by="visits", threshold=2, period_days=30,
        multiplier_percent=150,
    )  # fmt: skip
    assert [buy_at(QUIET + timedelta(days=day)) for day in (0, 1, 2, 60)] == [10, 10, 15, 10]


def test_spend_tier_and_only_the_best_multiplier_applies(client, buy_at):
    tier = {"kind": "tier", "qualify_by": "spend", "period_days": 30}
    rule(client, **tier, threshold=10_000, multiplier_percent=150)
    rule(client, kind="hours", days=[2], start="15:00", end="18:00", multiplier_percent=200)
    assert [buy_at(QUIET), buy_at(QUIET), buy_at(QUIET + timedelta(days=1))] == [20, 20, 15]


def test_referral_thanks_both_once_after_a_qualifying_purchase(client, member):
    rule(client, kind="referral", referrer_points=50, member_points=30)
    friend = enroll(client, 1, referrer_phone="+91 90000 00001")
    assert profile(client, member)["balance"] == 0
    assert buy(client, friend).json()["total_points"] == 40
    assert buy(client, friend).json()["total_points"] == 10
    assert profile(client, member)["balance"] == 50
    assert buy(client, member).json()["total_points"] == 10


def test_unknown_referrer_enrolls_nobody(client):
    data = {"name": "X", "phone": "+919000000011", "card_identifier": "X"}
    result = client.post("/api/members", json=data | {"referrer_phone": "+919999999999"})
    assert result.status_code == 422
    assert client.get("/api/members").json() == []


def test_items_award_per_unit_and_reject_other_rules(client, member):
    item = rule(client, name="Pour-over", kind="item", points=5)
    other = rule(client, kind="milestone", every_visits=50, points=5)
    result = buy(client, member, items={item["id"]: 3})
    assert result.json()["total_points"] == 25
    assert buy(client, member, items={other["id"]: 1}).status_code == 422
    assert buy(client, member, items={item["id"]: 0}).status_code == 422


@pytest.mark.parametrize(
    "config",
    [
        {"kind": "limit"},
        {"kind": "hours", "days": [1], "start": "18:00", "end": "15:00", "multiplier_percent": 200},
        {"kind": "hours", "days": [7], "start": "15:00", "end": "18:00", "multiplier_percent": 200},
        {"kind": "birthday", "days_either_side": 3, "multiplier_percent": 100},
        {"kind": "referral", "referrer_points": 0, "member_points": 0},
        {"kind": "welcome", "points": 5, "surprise": True},
        {"kind": "unknown"},
    ],
)
def test_invalid_rules_are_rejected(client, config):
    assert client.post("/api/rules", json={"name": "Bad", "config": config}).status_code == 422
    assert client.get("/api/rules").json() == []


def test_a_rule_can_change_values_but_not_type(client):
    saved = rule(client, kind="welcome", points=5)
    path = f"/api/rules/{saved['id']}"
    data = {"name": "New", "active": False, "config": {"kind": "welcome", "points": 9}}
    assert client.put(path, json=data).json()["config"]["points"] == 9
    data["config"] = {"kind": "item", "points": 9}
    assert client.put(path, json=data).status_code == 422


@pytest.mark.parametrize(
    "offer,amount,discount,points",
    [
        ({"value": 5000}, 20_000, 5000, 15),
        ({"value": 50_000}, 20_000, 20_000, 0),
        ({"kind": "percent_off", "value": 10}, 12_345, 1234, 11),
        ({"kind": "percent_off", "value": 50, "max_discount_minor": 3000}, 20_000, 3000, 17),
        ({"kind": "free_item", "value": 0}, 20_000, 0, 20),
        ({"kind": "free_item", "value": 0}, 0, 0, 0),
        ({"kind": "bonus_points", "value": 25}, 20_000, 0, 45),
    ],
)
def test_coupon_kinds_match_their_quote(client, member, offer, amount, discount, points):
    coupon(client, **offer)
    preview = quote(client, member, amount, coupon_code="save").json()
    result = buy(client, member, amount, coupon_code="save").json()
    assert preview["discount_minor"] == result["discount_minor"] == discount
    assert preview["pay_minor"] == result["amount_minor"] == amount - discount
    assert preview["total_points"] == result["total_points"] == points
    assert profile(client, member)["total_spent_minor"] == amount - discount


def test_quote_writes_nothing(client, member):
    coupon(client)
    assert quote(client, member, coupon_code="SAVE").status_code == 200
    assert client.get("/api/activity").json() == []
    assert client.get("/api/coupons").json()[0]["uses"] == 0


@pytest.mark.parametrize(
    "limits",
    [
        {"active": False},
        {"starts_on": "2099-01-01"},
        {"ends_on": "2020-01-01"},
        {"min_spend_minor": 10_001},
        {"audience": "selected"},
    ],
)
def test_unusable_coupons_record_nothing(client, member, limits):
    coupon(client, **limits)
    assert buy(client, member, coupon_code="SAVE").status_code == 422
    assert buy(client, member, coupon_code="MISSING").status_code == 422
    assert client.get("/api/activity").json() == []


def test_zero_bill_needs_a_free_item_coupon(client, member):
    coupon(client)
    assert buy(client, member, 0).status_code == 422
    assert buy(client, member, 0, coupon_code="SAVE").status_code == 422


def test_coupon_limits_per_member_and_in_total(client, member):
    coupon(client, max_uses=2)
    second, third = enroll(client, 1), enroll(client, 2)
    ids = {"receipt": "R", "operation_id": str(uuid4()), "coupon_code": "SAVE"}
    assert buy(client, member, **ids).json() == buy(client, member, **ids).json()
    assert buy(client, member, **(ids | {"coupon_code": None})).status_code == 409
    assert buy(client, member, coupon_code="SAVE").status_code == 422
    assert buy(client, second, coupon_code="SAVE").status_code == 200
    assert buy(client, third, coupon_code="SAVE").status_code == 422
    assert client.get("/api/coupons").json()[0]["uses"] == 2


def test_duplicate_receipt_does_not_use_the_coupon(client, member):
    coupon(client)
    buy(client, member, receipt="R")
    assert buy(client, member, receipt="R", coupon_code="SAVE").status_code == 409
    assert client.get("/api/coupons").json()[0]["uses"] == 0


def test_selected_coupon_appears_until_used(client, member):
    saved = coupon(client, audience="selected")
    path = f"/api/coupons/{saved['id']}/grants"
    assert client.post(path, json={"member_id": member["id"]}).status_code == 204
    assert client.post(path, json={"member_id": member["id"]}).status_code == 409
    assert [c["code"] for c in profile(client, member)["coupons"]] == ["SAVE"]
    assert buy(client, member, coupon_code="SAVE").status_code == 200
    assert profile(client, member)["coupons"] == []


def test_concurrent_purchases_respect_coupon_and_milestone(client, member, workspace):
    app, _ = workspace
    coupon(client, max_uses=1, max_uses_per_member=None)
    rule(client, kind="milestone", every_visits=2, points=100)
    others = [member, enroll(client, 1), enroll(client, 2), enroll(client, 3)]

    def attempt(job):
        member_id, code = job
        with app.state.sessions() as db:
            staff = db.scalar(select(Staff).where(Staff.username == "admin"))
            data = PurchaseInput(
                operation_id=uuid4(), receipt=str(uuid4()), amount_minor=10_000, coupon_code=code
            )
            try:
                record_purchase(db, member_id, staff, data, ZONE)
                return "saved"
            except LoyaltyError:
                return "rejected"

    with ThreadPoolExecutor(max_workers=4) as pool:
        assert list(pool.map(attempt, [(m["id"], "SAVE") for m in others])).count("saved") == 1
        assert set(pool.map(attempt, [(others[1]["id"], None)] * 4)) == {"saved"}
    with app.state.sessions() as db:
        assert db.scalar(select(Coupon.uses)) == 1
        milestones = select(func.count(Transaction.id)).where(
            Transaction.member_id == others[1]["id"], Transaction.kind == "bonus"
        )
        assert db.scalar(milestones) == 2


def test_only_administrators_configure_rules_and_coupons(client, member, workspace):
    app, _ = workspace
    saved = coupon(client, audience="selected")
    with app.state.sessions.begin() as db:
        db.scalar(select(Staff).where(Staff.username == "admin")).is_admin = False
    config = {"kind": "welcome", "points": 5}
    grant = {"member_id": member["id"]}
    assert client.post("/api/rules", json={"name": "R", "config": config}).status_code == 403
    assert client.get("/api/coupons").status_code == 403
    assert client.post(f"/api/coupons/{saved['id']}/grants", json=grant).status_code == 403
    assert client.get("/api/rules").status_code == 200


def test_upgrade_preserves_an_existing_ledger(tmp_path):
    path = tmp_path / "old.sqlite3"
    engine, _ = create_database(Settings(_env_file=None, database_url=f"sqlite:///{path}"))
    config = Config()
    config.set_main_option(
        "script_location", str(Path(loyalty.__file__).parent / "migrations")
    )

    def upgrade(revision):
        with engine.begin() as connection:
            config.attributes["connection"] = connection
            command.upgrade(config, revision)

    upgrade("0001")
    with sqlite3.connect(path) as db:
        db.executescript("""
            INSERT INTO members VALUES ('m','A','+911234567','',10,'2026-01-01');
            INSERT INTO staff VALUES ('s','u','U','h',1,1);
            INSERT INTO transactions VALUES
              ('t','o','m','s','purchase',10000,10,10,'R',NULL,'Purchase','2026-01-01');
        """)
    upgrade("head")
    with sqlite3.connect(path) as db:
        row = db.execute(
            "SELECT id, points, receipt, discount_minor, items, qualifying FROM transactions"
        ).fetchall()
        assert row == [("t", 10, "R", 0, "{}", 1)]
        assert db.execute("PRAGMA foreign_key_check").fetchall() == []
        tables = {name for (name,) in db.execute("SELECT name FROM sqlite_master")}
        assert "transactions_0001" not in tables
    engine.dispose()


def test_reports_count_bonus_points_as_earned(client, member):
    rule(client, kind="milestone", every_visits=2, points=100)
    buy(client, member)
    buy(client, member)
    totals = client.get("/api/analytics").json()["totals"]
    assert (totals["purchases"], totals["points_earned"]) == (2, 120)
