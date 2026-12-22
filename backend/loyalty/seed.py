"""Illustrative records for a separate, explicitly enabled demo database."""

from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from loyalty.models import Card, Member, Program, Reward, Staff, Transaction
from loyalty.security import hash_password


def seed_demo(db: Session) -> None:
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
    db.add_all(
        [
            Reward(
                name="A coffee, on the house",
                description="One regular coffee of your choice.",
                cost=60,
            ),
            Reward(
                name="Something sweet", description="A little treat from the counter.", cost=100
            ),
            Reward(
                name="Coffee for two", description="Bring someone. Stay a little longer.", cost=150
            ),
        ]
    )
    db.flush()
    names = ["Mira Desai", "Arjun Joshi", "Neha Kulkarni", "Kabir Shah"]
    for index, (name, balance) in enumerate(zip(names, [84, 42, 126, 18], strict=True), start=1):
        member = Member(
            name=name,
            phone=f"+91900000000{index}",
            notes="Illustrative member. No real customer data.",
            balance=balance,
            joined_at=datetime.now(UTC) - timedelta(days=30 + index),
        )
        db.add(member)
        db.flush()
        db.add(Card(identifier=f"DEMO100{index}", member_id=member.id))
        db.add(
            Transaction(
                operation_id=f"00000000-0000-4000-8000-{index:012}",
                member_id=member.id,
                staff_id=staff.id,
                kind="purchase",
                amount_minor=balance * 1000,
                points=balance,
                balance_after=balance,
                receipt=f"DEMO-OPENING-{index}",
                description="Illustrative purchase",
                created_at=datetime.now(UTC) - timedelta(hours=index),
            )
        )
    db.commit()
