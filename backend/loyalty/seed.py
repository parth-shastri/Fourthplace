"""Illustrative records for a separate, explicitly enabled demo database."""

from datetime import UTC, datetime, time, timedelta
from random import Random
from typing import Any
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from loyalty.models import (
    Card,
    Coupon,
    EarningRule,
    Member,
    Program,
    Reward,
    Staff,
    Transaction,
)
from loyalty.security import hash_password

# Two full 90-day reports, so every period has an earlier one to compare with.
HISTORY_DAYS = 180
# Name, chance of a visit on an average day, and days since joining.
DEMO_MEMBERS = [
    ("Mira Desai", 0.30, 220),
    ("Arjun Joshi", 0.22, 210),
    ("Neha Kulkarni", 0.26, 205),
    ("Kabir Shah", 0.12, 200),
    ("Ananya Patil", 0.20, 190),
    ("Rohan Bhosale", 0.16, 160),
    ("Isha Deshmukh", 0.18, 130),
    ("Dev Mehta", 0.10, 105),
    ("Sara Shaikh", 0.17, 84),
    ("Vikram Jadhav", 0.13, 61),
    ("Tara Nair", 0.20, 40),
    ("Omkar Pawar", 0.14, 24),
    ("Leela Rao", 0.18, 11),
    ("Farhan Khan", 0.12, 5),
]
# Monday to Sunday. Weekends are busier.
WEEKDAY_PACE = [0.7, 0.8, 0.85, 0.95, 1.2, 1.7, 1.5]


def seed_demo(db: Session, timezone: str) -> None:
    if db.scalar(select(Staff).where(Staff.username == "demo")):
        return
    staff = Staff(
        username="demo",
        name="Demo staff",
        password_hash=hash_password("This demo account has no password login"),
        is_admin=True,
    )
    db.add(staff)
    program = db.get(Program, 1)
    assert program is not None
    program.configured = True
    program.points_per_step = 1
    program.spend_step_minor = 1000
    rewards = [
        Reward(
            name="A coffee, on the house",
            description="One regular coffee of your choice.",
            cost=60,
        ),
        Reward(
            name="Something sweet",
            description="A little treat from the counter.",
            cost=100,
        ),
        Reward(
            name="Coffee for two",
            description="Bring someone. Stay a little longer.",
            cost=150,
        ),
    ]
    db.add_all(rewards)
    rules: list[tuple[str, dict[str, Any]]] = [
        ("Welcome to the club", {"kind": "welcome", "points": 20}),
        ("Every tenth visit", {"kind": "milestone", "every_visits": 10, "points": 50}),
        ("Pour-over", {"kind": "item", "points": 5}),
        (
            "Slow afternoons",
            {
                "kind": "hours",
                "days": [0, 1, 2, 3, 4],
                "start": "15:00",
                "end": "18:00",
                "multiplier_percent": 200,
            },
        ),
    ]
    db.add_all(EarningRule(name=name, active=True, config=config) for name, config in rules)
    db.add(
        Coupon(
            code="HELLO10",
            name="Ten percent hello",
            kind="percent_off",
            value=10,
            max_discount_minor=10_000,
            max_uses_per_member=1,
            active=True,
        )
    )
    db.flush()
    seed_history(db, staff, rewards, timezone)
    db.commit()


def seed_history(
    db: Session, staff: Staff, rewards: list[Reward], timezone: str
) -> None:
    """Add sample visits. The fixed seed gives the same pattern each time."""
    random = Random(4)
    zone = ZoneInfo(timezone)
    now = datetime.now(UTC)
    today = now.astimezone(zone).date()
    for index, (name, pace, joined_days) in enumerate(DEMO_MEMBERS, start=1):
        member = Member(
            name=name,
            phone=f"+9190000000{index:02}",
            notes="Illustrative member. No real customer data.",
            joined_at=now - timedelta(days=joined_days),
        )
        db.add(member)
        db.flush()
        db.add(Card(identifier=f"DEMO10{index:02}", member_id=member.id))
        balance = 0
        goal = random.choices(rewards, weights=[5, 3, 2])[0]
        for days_ago in range(min(HISTORY_DAYS, joined_days) - 1, -1, -1):
            date = today - timedelta(days=days_ago)
            if random.random() > pace * WEEKDAY_PACE[date.weekday()]:
                continue
            visit = datetime.combine(
                date, time(random.randint(9, 21), random.randint(0, 59)), tzinfo=zone
            ).astimezone(UTC)
            if visit > now:
                continue
            entry = {"member_id": member.id, "staff_id": staff.id}
            if balance >= goal.cost:
                balance -= goal.cost
                db.add(
                    Transaction(
                        **entry,
                        operation_id=str(uuid4()),
                        kind="redemption",
                        points=-goal.cost,
                        balance_after=balance,
                        reward_id=goal.id,
                        description=goal.name,
                        created_at=visit - timedelta(minutes=1),
                    )
                )
                goal = random.choices(rewards, weights=[5, 3, 2])[0]
            points = random.randint(12, 48)
            balance += points
            db.add(
                Transaction(
                    **entry,
                    operation_id=str(uuid4()),
                    kind="purchase",
                    amount_minor=points * 1000,
                    points=points,
                    balance_after=balance,
                    receipt=f"DEMO-{index:02}-{date:%Y%m%d}",
                    description="Illustrative purchase",
                    created_at=visit,
                )
            )
        member.balance = balance
