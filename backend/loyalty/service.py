"""Member operations and the loyalty ledger, independent of HTTP."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from loyalty.models import Card, Member, Program, Reward, Staff, Transaction
from loyalty.schemas import MemberInput, PurchaseInput, RedemptionInput


class LoyaltyError(Exception):
    def __init__(self, message: str, status_code: int = 409):
        super().__init__(message)
        self.status_code = status_code


def get_program(db: Session) -> Program:
    program = db.get(Program, 1)
    if program is None:
        raise LoyaltyError("Programme is not initialized", 503)
    return program


def get_member(db: Session, member_id: str) -> Member:
    member = db.get(Member, member_id)
    if member is None:
        raise LoyaltyError("Member not found", 404)
    return member


def calculate_points(amount_minor: int, program: Program) -> int:
    if not program.configured:
        raise LoyaltyError("Configure the earning rule before recording purchases", 422)
    if program.earn_mode == "visit":
        return program.points_per_step
    return (amount_minor // program.spend_step_minor) * program.points_per_step


def register_member(db: Session, data: MemberInput) -> Member:
    member = Member(name=data.name, phone=data.phone, notes=data.notes)
    try:
        db.add(member)
        db.flush()
        db.add(Card(identifier=data.card_identifier, member_id=member.id))
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise LoyaltyError("This phone number or card is already registered") from exc
    return member


def replace_card(db: Session, member: Member, identifier: str) -> None:
    if db.get(Card, identifier) is not None:
        raise LoyaltyError("This card has already been issued. Use a new card.")
    db.execute(update(Card).where(Card.member_id == member.id).values(active=False))
    db.add(Card(identifier=identifier, member_id=member.id))
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise LoyaltyError("This card has already been issued") from exc


def member_details(db: Session, member: Member) -> dict[str, Any]:
    visits, spent = db.execute(
        select(
            func.count(Transaction.id), func.coalesce(func.sum(Transaction.amount_minor), 0)
        ).where(Transaction.member_id == member.id, Transaction.kind == "purchase")
    ).one()
    return {
        "id": member.id,
        "name": member.name,
        "phone": member.phone,
        "notes": member.notes,
        "balance": member.balance,
        "joined_at": member.joined_at.replace(tzinfo=UTC).isoformat(),
        "visits": visits,
        "total_spent_minor": spent,
        "cards": [
            {"identifier": card.identifier, "active": card.active}
            for card in db.scalars(
                select(Card).where(Card.member_id == member.id).order_by(Card.issued_at.desc())
            )
        ],
    }


def find_operation(db: Session, operation_id: str) -> Transaction | None:
    return db.scalar(select(Transaction).where(Transaction.operation_id == operation_id))


def check_retry(
    transaction: Transaction,
    member_id: str,
    *,
    kind: str,
    amount_minor: int = 0,
    receipt: str | None = None,
    reward_id: str | None = None,
) -> Transaction:
    if (
        transaction.member_id != member_id
        or transaction.kind != kind
        or transaction.amount_minor != amount_minor
        or transaction.receipt != receipt
        or transaction.reward_id != reward_id
    ):
        raise LoyaltyError("This operation ID was used for a different request")
    return transaction


def record_purchase(db: Session, member_id: str, staff: Staff, data: PurchaseInput) -> Transaction:
    operation_id = str(data.operation_id)
    receipt = data.receipt.upper()
    existing = find_operation(db, operation_id)
    if existing:
        return check_retry(
            existing, member_id, kind="purchase", amount_minor=data.amount_minor, receipt=receipt
        )

    get_member(db, member_id)
    program = get_program(db)
    points = calculate_points(data.amount_minor, program)
    balance = db.scalar(
        update(Member)
        .where(Member.id == member_id)
        .values(balance=Member.balance + points)
        .returning(Member.balance)
    )
    assert balance is not None
    transaction = Transaction(
        operation_id=operation_id,
        member_id=member_id,
        staff_id=staff.id,
        kind="purchase",
        amount_minor=data.amount_minor,
        points=points,
        balance_after=balance,
        receipt=receipt,
        description=f"Purchase - {receipt}",
    )
    db.add(transaction)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        existing = find_operation(db, operation_id)
        if existing:
            return check_retry(
                existing,
                member_id,
                kind="purchase",
                amount_minor=data.amount_minor,
                receipt=receipt,
            )
        raise LoyaltyError("This receipt has already earned points") from exc
    return transaction


def redeem_reward(db: Session, member_id: str, staff: Staff, data: RedemptionInput) -> Transaction:
    operation_id = str(data.operation_id)
    reward_id = str(data.reward_id)
    existing = find_operation(db, operation_id)
    if existing:
        return check_retry(existing, member_id, kind="redemption", reward_id=reward_id)

    get_member(db, member_id)
    reward = db.get(Reward, reward_id)
    if reward is None or not reward.active:
        raise LoyaltyError("This reward is no longer available", 422)

    # A guarded UPDATE keeps concurrent redemptions from spending the same balance.
    balance = db.scalar(
        update(Member)
        .where(Member.id == member_id, Member.balance >= reward.cost)
        .values(balance=Member.balance - reward.cost)
        .returning(Member.balance)
    )
    if balance is None:
        raise LoyaltyError("There are not enough points for this reward", 422)
    transaction = Transaction(
        operation_id=operation_id,
        member_id=member_id,
        staff_id=staff.id,
        kind="redemption",
        amount_minor=0,
        points=-reward.cost,
        balance_after=balance,
        reward_id=reward.id,
        description=reward.name,
    )
    db.add(transaction)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        existing = find_operation(db, operation_id)
        if existing:
            return check_retry(existing, member_id, kind="redemption", reward_id=reward_id)
        raise LoyaltyError("Redemption could not be saved. Please try again.") from exc
    return transaction


def activity(
    db: Session, *, member_id: str | None = None, limit: int = 50, offset: int = 0
) -> list[dict[str, Any]]:
    query = (
        select(Transaction, Member.name, Staff.name)
        .join(Member, Member.id == Transaction.member_id)
        .join(Staff, Staff.id == Transaction.staff_id)
        .order_by(Transaction.created_at.desc(), Transaction.id.desc())
        .offset(offset)
        .limit(limit)
    )
    if member_id:
        query = query.where(Transaction.member_id == member_id)
    return [
        {
            "id": row.id,
            "member_id": row.member_id,
            "member_name": member_name,
            "staff_name": staff_name,
            "kind": row.kind,
            "amount_minor": row.amount_minor,
            "points": row.points,
            "balance_after": row.balance_after,
            "receipt": row.receipt,
            "description": row.description,
            "created_at": row.created_at.replace(tzinfo=UTC).isoformat(),
        }
        for row, member_name, staff_name in db.execute(query)
    ]


def dashboard(db: Session, day_start: datetime, day_end: datetime) -> dict[str, Any]:
    daily = select(Transaction).where(
        Transaction.created_at >= day_start, Transaction.created_at < day_end
    )
    transactions = list(db.scalars(daily))
    return {
        "members": db.scalar(select(func.count(Member.id))) or 0,
        "visits_today": sum(row.kind == "purchase" for row in transactions),
        "points_today": sum(row.points for row in transactions if row.kind == "purchase"),
        "rewards_today": sum(row.kind == "redemption" for row in transactions),
        "recent": activity(db, limit=5),
    }
