"""Member operations and the loyalty ledger, independent of HTTP."""

from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from uuid import UUID, uuid5
from zoneinfo import ZoneInfo

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from loyalty import earning
from loyalty.models import (
    Card,
    Coupon,
    CouponGrant,
    EarningRule,
    Member,
    Program,
    Reward,
    Staff,
    Transaction,
)
from loyalty.schemas import (
    CouponInput,
    ItemRule,
    MemberInput,
    PurchaseInput,
    QuoteInput,
    RedemptionInput,
    RuleInput,
    WelcomeRule,
)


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


def active_rules(db: Session) -> list[EarningRule]:
    return list(
        db.scalars(
            select(EarningRule)
            .where(EarningRule.active)
            .order_by(EarningRule.created_at, EarningRule.id)
        )
    )


def register_member(db: Session, staff: Staff, data: MemberInput) -> Member:
    referrer_id = None
    if data.referrer_phone:
        referrer_id = db.scalar(select(Member.id).where(Member.phone == data.referrer_phone))
        if referrer_id is None:
            raise LoyaltyError("No member has the referrer's phone number", 422)
    member = Member(
        name=data.name,
        phone=data.phone,
        notes=data.notes,
        birthday=data.birthday,
        referred_by_id=referrer_id,
    )
    try:
        db.add(member)
        db.flush()
        db.add(Card(identifier=data.card_identifier, member_id=member.id))
        for rule in active_rules(db):
            config = earning.parse(rule)
            if isinstance(config, WelcomeRule):
                bonus = earning.Bonus(rule.id, rule.name, config.points)
                add_bonus(db, member.id, staff, bonus, UUID(member.id), datetime.now(UTC))
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise LoyaltyError("This phone number or card is already registered") from exc
    db.refresh(member)
    return member


def add_bonus(
    db: Session,
    member_id: str,
    staff: Staff,
    bonus: earning.Bonus,
    source: UUID,
    at: datetime,
    *,
    purchase_id: str | None = None,
    coupon_id: str | None = None,
) -> Transaction:
    """Credit a bonus with its own ledger entry. The caller commits."""
    transaction = Transaction(
        # Derived from the source action, so one action can never award a bonus twice.
        operation_id=str(uuid5(source, f"{bonus.rule_id}:{member_id}")),
        member_id=member_id,
        staff_id=staff.id,
        kind="bonus",
        points=bonus.points,
        balance_after=add_points(db, member_id, bonus.points),
        rule_id=None if coupon_id else bonus.rule_id,
        coupon_id=coupon_id,
        purchase_id=purchase_id,
        description=bonus.description,
        created_at=at,
    )
    db.add(transaction)
    return transaction


def add_points(db: Session, member_id: str, points: int) -> int:
    balance = db.scalar(
        update(Member)
        .where(Member.id == member_id)
        .values(balance=Member.balance + points)
        .returning(Member.balance)
    )
    if balance is None:
        raise LoyaltyError("Member not found", 404)
    return balance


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


def member_details(db: Session, member: Member, today: date) -> dict[str, Any]:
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
        "birthday": member.birthday,
        "balance": member.balance,
        "joined_at": member.joined_at.replace(tzinfo=UTC).isoformat(),
        "coupons": granted_coupons(db, member.id, today),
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
    bill_minor: int = 0,
    receipt: str | None = None,
    reward_id: str | None = None,
    coupon_id: str | None = None,
    items: dict[str, int] | None = None,
) -> Transaction:
    if (
        transaction.member_id != member_id
        or transaction.kind != kind
        or transaction.amount_minor + transaction.discount_minor != bill_minor
        or transaction.receipt != receipt
        or transaction.reward_id != reward_id
        or transaction.coupon_id != coupon_id
        or transaction.items != (items or {})
    ):
        raise LoyaltyError("This operation ID was used for a different request")
    return transaction


def find_coupon(db: Session, code: str | None) -> Coupon | None:
    return db.scalar(select(Coupon).where(Coupon.code == code)) if code else None


def coupon_uses(db: Session, coupon_id: str, member_id: str) -> int:
    return (
        db.scalar(
            select(func.count(Transaction.id)).where(
                Transaction.coupon_id == coupon_id,
                Transaction.member_id == member_id,
                Transaction.kind == "purchase",
            )
        )
        or 0
    )


def coupon_problem(db: Session, coupon: Coupon, member_id: str, today: date) -> str | None:
    """Why this member cannot use the coupon today, whatever the bill."""
    if not coupon.active:
        return "This coupon is paused"
    if coupon.starts_on and today < coupon.starts_on:
        return f"This coupon starts on {coupon.starts_on:%d %b %Y}"
    if coupon.ends_on and today > coupon.ends_on:
        return f"This coupon expired on {coupon.ends_on:%d %b %Y}"
    if coupon.max_uses is not None and coupon.uses >= coupon.max_uses:
        return "This coupon has been fully used"
    if coupon.audience == "selected" and db.get(CouponGrant, (coupon.id, member_id)) is None:
        return "This coupon was not given to this member"
    if (
        coupon.max_uses_per_member is not None
        and coupon_uses(db, coupon.id, member_id) >= coupon.max_uses_per_member
    ):
        return "This member has already used this coupon"
    return None


def coupon_discount(coupon: Coupon, bill_minor: int) -> int:
    if coupon.kind == "amount_off":
        return min(coupon.value, bill_minor)
    if coupon.kind == "percent_off":
        discount = bill_minor * coupon.value // 100
        return min(discount, coupon.max_discount_minor or discount)
    return 0


def granted_coupons(db: Session, member_id: str, today: date) -> list[dict[str, Any]]:
    coupons = db.scalars(
        select(Coupon)
        .join(CouponGrant, CouponGrant.coupon_id == Coupon.id)
        .where(CouponGrant.member_id == member_id)
        .order_by(Coupon.ends_on, Coupon.name)
    )
    return [
        {
            "code": coupon.code,
            "name": coupon.name,
            "min_spend_minor": coupon.min_spend_minor,
            "ends_on": coupon.ends_on.isoformat() if coupon.ends_on else None,
        }
        for coupon in coupons
        if coupon.audience == "selected" and coupon_problem(db, coupon, member_id, today) is None
    ]


def grant_coupon(db: Session, coupon_id: str, member_id: str, staff: Staff) -> None:
    coupon = get_coupon(db, coupon_id)
    get_member(db, member_id)
    if coupon.audience != "selected":
        raise LoyaltyError("Everyone can already use this coupon with its code", 422)
    db.add(CouponGrant(coupon_id=coupon.id, member_id=member_id, staff_id=staff.id))
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise LoyaltyError("This member already has this coupon") from exc


def get_coupon(db: Session, coupon_id: str) -> Coupon:
    coupon = db.get(Coupon, coupon_id)
    if coupon is None:
        raise LoyaltyError("Coupon not found", 404)
    return coupon


def save_coupon(db: Session, data: CouponInput, coupon: Coupon | None = None) -> Coupon:
    values = data.model_dump()
    if coupon is None:
        coupon = Coupon(**values)
        db.add(coupon)
    elif data.max_uses is not None and data.max_uses < coupon.uses:
        raise LoyaltyError(f"This coupon has already been used {coupon.uses} times", 422)
    else:
        for field, value in values.items():
            setattr(coupon, field, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise LoyaltyError("Another coupon already uses this code") from exc
    return coupon


def save_rule(db: Session, data: RuleInput, rule: EarningRule | None = None) -> EarningRule:
    config = data.config.model_dump(mode="json")
    if rule is None:
        rule = EarningRule()
        db.add(rule)
    elif rule.config["kind"] != config["kind"]:
        # Past bonuses point to this rule. Its meaning must stay the same.
        raise LoyaltyError("A rule keeps its type. Add a new rule instead.", 422)
    rule.name, rule.active, rule.config = data.name, data.active, config
    db.commit()
    return rule


@dataclass(frozen=True)
class PricedPurchase:
    bill_minor: int
    discount_minor: int
    coupon: Coupon | None
    items: dict[str, int]
    earnings: earning.Earnings

    @property
    def pay_minor(self) -> int:
        return self.bill_minor - self.discount_minor

    @property
    def coupon_points(self) -> int:
        coupon = self.coupon
        return coupon.value if coupon and coupon.kind == "bonus_points" else 0


def item_quantities(data: QuoteInput) -> dict[str, int]:
    return {str(rule_id): quantity for rule_id, quantity in data.items.items()}


def price_purchase(
    db: Session, member: Member, data: QuoteInput, now: datetime, zone: ZoneInfo
) -> PricedPurchase:
    """Work out the coupon and points. Writes nothing."""
    program = get_program(db)
    if not program.configured:
        raise LoyaltyError("Configure the earning rule before recording purchases", 422)
    local = now.astimezone(zone)

    coupon = find_coupon(db, data.coupon_code)
    if data.coupon_code:
        if coupon is None:
            raise LoyaltyError("No coupon has this code", 422)
        problem = coupon_problem(db, coupon, member.id, local.date())
        if problem:
            raise LoyaltyError(problem, 422)
        if data.amount_minor < coupon.min_spend_minor:
            raise LoyaltyError("The bill is below this coupon's minimum spend", 422)
        if data.amount_minor == 0 and coupon.kind != "free_item":
            raise LoyaltyError("Enter a positive bill amount", 422)
    discount = coupon_discount(coupon, data.amount_minor) if coupon else 0

    rules = active_rules(db)
    items = item_quantities(data)
    if items.keys() - {r.id for r in rules if isinstance(earning.parse(r), ItemRule)}:
        raise LoyaltyError("One of these items no longer earns extra points", 422)

    def history(since: datetime | None) -> tuple[int, int]:
        query = select(
            func.count(Transaction.id).filter(Transaction.qualifying),
            func.coalesce(func.sum(Transaction.amount_minor), 0),
        ).where(Transaction.member_id == member.id, Transaction.kind == "purchase")
        if since:
            query = query.where(Transaction.created_at >= since)
        visits, spend = db.execute(query).one()
        return visits, spend

    midnight = datetime.combine(local.date(), time.min, tzinfo=zone).astimezone(UTC)
    visit = earning.Visit(
        paid_minor=data.amount_minor - discount,
        at=local,
        birthday=member.birthday,
        referred=member.referred_by_id is not None,
        prior_visits=history(None)[0],
        visits_today=history(midnight)[0],
        items=items,
        recent=lambda days: history(now - timedelta(days=days)),
    )
    return PricedPurchase(
        bill_minor=data.amount_minor,
        discount_minor=discount,
        coupon=coupon,
        items=items,
        earnings=earning.evaluate(program, rules, visit),
    )


def quote_purchase(
    db: Session, member_id: str, data: QuoteInput, zone: ZoneInfo, now: datetime | None = None
) -> dict[str, Any]:
    priced = price_purchase(db, get_member(db, member_id), data, now or datetime.now(UTC), zone)
    bonuses: list[dict[str, Any]] = [
        {"description": bonus.description, "points": bonus.points}
        for bonus in priced.earnings.bonuses
    ]
    if priced.coupon and priced.coupon_points:
        bonuses.append({"description": priced.coupon.name, "points": priced.coupon_points})
    return {
        "discount_minor": priced.discount_minor,
        "pay_minor": priced.pay_minor,
        "points": priced.earnings.points,
        "bonuses": bonuses,
        "total_points": priced.earnings.points + sum(bonus["points"] for bonus in bonuses),
        "qualifying": priced.earnings.qualifying,
        "coupon_name": priced.coupon.name if priced.coupon else None,
    }


def purchase_result(db: Session, purchase: Transaction) -> dict[str, Any]:
    """The purchase with the bonuses this member received for it."""
    bonuses: list[dict[str, Any]] = [
        {"description": row.description, "points": row.points}
        for row in db.scalars(
            select(Transaction)
            .where(
                Transaction.purchase_id == purchase.id,
                Transaction.member_id == purchase.member_id,
            )
            .order_by(Transaction.created_at)
        )
    ]
    return {
        "id": purchase.id,
        "member_id": purchase.member_id,
        "kind": purchase.kind,
        "amount_minor": purchase.amount_minor,
        "discount_minor": purchase.discount_minor,
        "points": purchase.points,
        "balance_after": purchase.balance_after,
        "receipt": purchase.receipt,
        "description": purchase.description,
        "created_at": purchase.created_at.replace(tzinfo=UTC),
        "bonuses": bonuses,
        "total_points": purchase.points + sum(bonus["points"] for bonus in bonuses),
    }


def record_purchase(
    db: Session,
    member_id: str,
    staff: Staff,
    data: PurchaseInput,
    zone: ZoneInfo,
    now: datetime | None = None,
) -> Transaction:
    now = now or datetime.now(UTC)
    receipt = data.receipt.upper()

    def replay() -> Transaction | None:
        existing = find_operation(db, str(data.operation_id))
        if existing is None:
            return None
        coupon = find_coupon(db, data.coupon_code)
        return check_retry(
            existing,
            member_id,
            kind="purchase",
            bill_minor=data.amount_minor,
            receipt=receipt,
            coupon_id=coupon.id if coupon else None,
            items=item_quantities(data),
        )

    if existing := replay():
        return existing

    # Lock the member first. Visit counts and coupon limits must not change until the commit.
    add_points(db, member_id, 0)
    if existing := replay():
        db.rollback()
        return existing
    member = db.get(Member, member_id, populate_existing=True)
    assert member is not None
    priced = price_purchase(db, member, data, now, zone)
    coupon = priced.coupon
    if coupon:
        # A guarded UPDATE keeps concurrent purchases within the total limit.
        used = db.scalar(
            update(Coupon)
            .where(
                Coupon.id == coupon.id,
                or_(Coupon.max_uses.is_(None), Coupon.uses < Coupon.max_uses),
            )
            .values(uses=Coupon.uses + 1)
            .returning(Coupon.uses)
        )
        if used is None:
            raise LoyaltyError("This coupon has been fully used", 422)

    earnings = priced.earnings
    transaction = Transaction(
        operation_id=str(data.operation_id),
        member_id=member_id,
        staff_id=staff.id,
        kind="purchase",
        amount_minor=priced.pay_minor,
        discount_minor=priced.discount_minor,
        points=earnings.points,
        balance_after=add_points(db, member_id, earnings.points),
        receipt=receipt,
        coupon_id=coupon.id if coupon else None,
        items=priced.items,
        qualifying=earnings.qualifying,
        description=f"Purchase - {receipt}" + (f" - {coupon.name}" if coupon else ""),
        created_at=now,
    )
    try:
        db.add(transaction)
        db.flush()
        awards: list[tuple[str, earning.Bonus, str | None]] = [
            (member_id, bonus, None) for bonus in earnings.bonuses
        ]
        if coupon and priced.coupon_points:
            bonus = earning.Bonus(coupon.id, coupon.name, priced.coupon_points)
            awards.append((member_id, bonus, coupon.id))
        if member.referred_by_id:
            awards += [(member.referred_by_id, bonus, None) for bonus in earnings.referrer_bonuses]
        for order, (recipient, bonus, coupon_id) in enumerate(awards, start=1):
            add_bonus(
                db,
                recipient,
                staff,
                bonus,
                data.operation_id,
                now + timedelta(microseconds=order),  # Keep the ledger in balance order.
                purchase_id=transaction.id,
                coupon_id=coupon_id,
            )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if existing := replay():
            return existing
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
        "points_today": sum(row.points for row in transactions if row.points > 0),
        "rewards_today": sum(row.kind == "redemption" for row in transactions),
        "recent": activity(db, limit=5),
    }
