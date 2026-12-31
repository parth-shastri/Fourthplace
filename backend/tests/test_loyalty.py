"""Protect balances, identities and the audit trail across rejected operations."""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from sqlalchemy import func, select

from loyalty.models import Card, Member, Staff, Transaction
from loyalty.schemas import PurchaseInput, RedemptionInput
from loyalty.service import LoyaltyError, record_purchase, redeem_reward


def purchase(client, member_id, amount=10_000, receipt=None, operation_id=None):
    return client.post(
        f"/api/members/{member_id}/purchases",
        json={
            "amount_minor": amount,
            "receipt": receipt or f"BILL-{uuid4()}",
            "operation_id": operation_id or str(uuid4()),
        },
    )


def balance(client, member_id):
    return client.get(f"/api/members/{member_id}").json()["balance"]


def redeem(client, member_id, reward_id, operation_id=None):
    return client.post(
        f"/api/members/{member_id}/redemptions",
        json={"reward_id": reward_id, "operation_id": operation_id or str(uuid4())},
    )


def test_reader_identifier_is_preserved_and_tapping_does_not_award_points(client, member):
    for _ in range(3):
        result = client.get("/api/members/card/001801937924")
        assert result.status_code == 200
        assert result.json()["id"] == member["id"]
        assert result.json()["cards"][0]["identifier"] == "001801937924"
        assert result.json()["balance"] == 0
        assert result.json()["visits"] == 0
    assert client.get("/api/members/card/1801937924").status_code == 404


@pytest.mark.parametrize("field", ["phone", "card_identifier"])
def test_duplicate_enrollment_leaves_no_orphan_member(client, member, workspace, field):
    data = {
        "name": "Another regular",
        "phone": "+919000000002",
        "card_identifier": "DIFFERENT",
    }
    data[field] = member["phone"] if field == "phone" else "001801937924"
    assert client.post("/api/members", json=data).status_code == 409
    app, _ = workspace
    with app.state.sessions() as db:
        assert db.scalar(select(func.count(Member.id))) == 1
        assert db.scalar(select(func.count(Card.identifier))) == 1


@pytest.mark.parametrize("amount", [0, -1, 100_000_001, True, 99.5, "1000"])
def test_invalid_amounts_do_not_change_the_ledger(client, member, amount):
    assert purchase(client, member["id"], amount=amount).status_code == 422
    assert balance(client, member["id"]) == 0
    assert client.get("/api/activity").json() == []


@pytest.mark.parametrize("amount,points", [(999, 0), (1000, 1), (1999, 1), (12345, 12)])
def test_whole_spend_steps_use_integer_minor_units(client, member, amount, points):
    result = purchase(client, member["id"], amount)
    assert result.status_code == 200
    assert result.json()["points"] == points
    assert balance(client, member["id"]) == points


def test_purchase_retry_is_idempotent_and_duplicate_receipt_rolls_back(client, member):
    operation = str(uuid4())
    first = purchase(client, member["id"], receipt=" fp-10 ", operation_id=operation)
    retry = purchase(client, member["id"], receipt="FP-10", operation_id=operation)
    assert first.status_code == retry.status_code == 200
    assert first.json()["id"] == retry.json()["id"]
    assert purchase(client, member["id"], receipt="fp-10").status_code == 409
    assert purchase(client, member["id"], amount=20_000, operation_id=operation).status_code == 409
    assert balance(client, member["id"]) == 10
    assert len(client.get("/api/activity").json()) == 1


def test_earning_mode_can_change_without_rewriting_history(client, member):
    purchase(client, member["id"], 25_000)
    program = client.get("/api/program").json()
    program.pop("configured")
    program.update(earn_mode="visit", points_per_step=2, point_label="stamps")
    assert client.put("/api/program", json=program).status_code == 200
    assert purchase(client, member["id"], 100).json()["points"] == 2
    assert balance(client, member["id"]) == 27
    rows = client.get("/api/activity").json()
    assert sorted(row["points"] for row in rows) == [2, 25]


def test_reward_deducts_once_and_rejected_redemption_does_not_mutate(client, member, reward):
    operation = str(uuid4())
    assert redeem(client, member["id"], reward["id"]).status_code == 422
    assert client.get("/api/activity").json() == []
    purchase(client, member["id"])
    first = redeem(client, member["id"], reward["id"], operation)
    retry = redeem(client, member["id"], reward["id"], operation)
    assert first.status_code == retry.status_code == 200
    assert first.json()["id"] == retry.json()["id"]
    assert first.json()["points"] == -10
    assert balance(client, member["id"]) == 0
    assert redeem(client, member["id"], reward["id"]).status_code == 422
    assert len(client.get("/api/activity").json()) == 2


def test_paused_reward_is_not_redeemable(client, member, reward):
    purchase(client, member["id"])
    data = {key: value for key, value in reward.items() if key != "id"}
    data["active"] = False
    assert client.put(f"/api/rewards/{reward['id']}", json=data).status_code == 200
    assert redeem(client, member["id"], reward["id"]).status_code == 422
    assert balance(client, member["id"]) == 10


def test_lost_card_is_retired_without_losing_the_members_story(client, member):
    purchase(client, member["id"])
    result = client.post(f"/api/members/{member['id']}/card", json={"identifier": "NEW0001"})
    assert result.status_code == 204
    assert client.get("/api/members/card/001801937924").status_code == 410
    profile = client.get("/api/members/card/NEW0001").json()
    assert profile["id"] == member["id"]
    assert profile["balance"] == 10
    assert profile["visits"] == 1
    assert len(profile["cards"]) == 2


def test_replacement_cannot_take_an_existing_card(client, member):
    other = client.post(
        "/api/members",
        json={"name": "Other", "phone": "+919000000002", "card_identifier": "TAKEN"},
    ).json()
    result = client.post(f"/api/members/{member['id']}/card", json={"identifier": "TAKEN"})
    assert result.status_code == 409
    assert client.get("/api/members/card/001801937924").json()["id"] == member["id"]
    assert client.get("/api/members/card/TAKEN").json()["id"] == other["id"]


def test_search_is_case_insensitive_and_treats_wildcards_as_text(client, member):
    assert len(client.get("/api/members?q=REGULAR").json()) == 1
    assert client.get("/api/members?q=%25").json() == []
    assert client.get("/api/members?q=_").json() == []


def test_unknown_member_has_no_side_effects(client):
    assert purchase(client, str(uuid4())).status_code == 404
    assert client.get("/api/activity").json() == []


def test_concurrent_redemptions_cannot_overdraw(client, member, reward, workspace):
    purchase(client, member["id"])
    app, _ = workspace

    def attempt():
        with app.state.sessions() as db:
            staff = db.scalar(select(Staff).where(Staff.username == "admin"))
            try:
                redeem_reward(
                    db,
                    member["id"],
                    staff,
                    RedemptionInput(operation_id=uuid4(), reward_id=reward["id"]),
                )
                return "saved"
            except LoyaltyError:
                return "rejected"

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: attempt(), range(2)))
    assert sorted(results) == ["rejected", "saved"]
    assert balance(client, member["id"]) == 0
    with app.state.sessions() as db:
        assert (
            db.scalar(select(func.count(Transaction.id)).where(Transaction.kind == "redemption"))
            == 1
        )


def test_concurrent_purchase_retry_credits_once(client, member, workspace):
    app, _ = workspace
    data = PurchaseInput(operation_id=uuid4(), amount_minor=10_000, receipt="CONCURRENT-1")

    def attempt():
        with app.state.sessions() as db:
            staff = db.scalar(select(Staff).where(Staff.username == "admin"))
            return record_purchase(db, member["id"], staff, data, ZoneInfo("Asia/Kolkata")).id

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: attempt(), range(2)))
    assert results[0] == results[1]
    assert balance(client, member["id"]) == 10
    assert len(client.get("/api/activity").json()) == 1
