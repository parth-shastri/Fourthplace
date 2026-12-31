"""Database records. Balances and their ledger entries change together."""

from datetime import UTC, date, datetime
from typing import Any
from uuid import uuid4

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def new_id() -> str:
    return str(uuid4())


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class Program(Base):
    __tablename__ = "program"
    __table_args__ = (
        CheckConstraint("id = 1"),
        CheckConstraint("points_per_step > 0"),
        CheckConstraint("spend_step_minor > 0"),
        CheckConstraint("earn_mode IN ('spend', 'visit')"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    name: Mapped[str] = mapped_column(String(100))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    point_label: Mapped[str] = mapped_column(String(24), default="points")
    earn_mode: Mapped[str] = mapped_column(String(10), default="spend")
    spend_step_minor: Mapped[int] = mapped_column(Integer, default=1000)
    points_per_step: Mapped[int] = mapped_column(Integer, default=1)
    configured: Mapped[bool] = mapped_column(Boolean, default=False)


class Staff(Base):
    __tablename__ = "staff"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    username: Mapped[str] = mapped_column(String(80), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(256))
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class StaffSession(Base):
    __tablename__ = "staff_sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    staff_id: Mapped[str] = mapped_column(ForeignKey("staff.id"))
    csrf_token: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[int] = mapped_column(Integer)


class LoginAttempt(Base):
    __tablename__ = "login_attempts"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    failures: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[int] = mapped_column(Integer, default=0)


class Member(Base):
    __tablename__ = "members"
    __table_args__ = (CheckConstraint("balance >= 0"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(100), index=True)
    phone: Mapped[str] = mapped_column(String(20), unique=True)
    notes: Mapped[str] = mapped_column(Text, default="")
    # Month and day only. The programme has no use for a birth year.
    birthday: Mapped[str | None] = mapped_column(String(5), nullable=True)
    referred_by_id: Mapped[str | None] = mapped_column(ForeignKey("members.id"), nullable=True)
    balance: Mapped[int] = mapped_column(BigInteger, default=0)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Card(Base):
    __tablename__ = "cards"

    identifier: Mapped[str] = mapped_column(String(64), primary_key=True)
    member_id: Mapped[str] = mapped_column(ForeignKey("members.id"), index=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Reward(Base):
    __tablename__ = "rewards"
    __table_args__ = (CheckConstraint("cost > 0"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(240), default="")
    cost: Mapped[int] = mapped_column(Integer)
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class EarningRule(Base):
    """An optional rule on top of the programme's base rate. `config` holds a RuleConfig."""

    __tablename__ = "earning_rules"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(100))
    active: Mapped[bool] = mapped_column(Boolean, default=False)
    config: Mapped[dict[str, Any]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Coupon(Base):
    __tablename__ = "coupons"
    __table_args__ = (
        CheckConstraint("kind IN ('amount_off', 'percent_off', 'free_item', 'bonus_points')"),
        CheckConstraint("audience IN ('everyone', 'selected')"),
        CheckConstraint("value >= 0"),
        CheckConstraint("min_spend_minor >= 0"),
        CheckConstraint("uses >= 0 AND (max_uses IS NULL OR uses <= max_uses)"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code: Mapped[str] = mapped_column(String(32), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    kind: Mapped[str] = mapped_column(String(16))
    # Minor units, a percentage or points, depending on kind. Zero for a free item.
    value: Mapped[int] = mapped_column(Integer, default=0)
    max_discount_minor: Mapped[int | None] = mapped_column(Integer, nullable=True)
    min_spend_minor: Mapped[int] = mapped_column(Integer, default=0)
    audience: Mapped[str] = mapped_column(String(16), default="everyone")
    starts_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    ends_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    max_uses: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_uses_per_member: Mapped[int | None] = mapped_column(Integer, nullable=True)
    uses: Mapped[int] = mapped_column(Integer, default=0)
    active: Mapped[bool] = mapped_column(Boolean, default=False)


class CouponGrant(Base):
    """A selected member who may use a coupon."""

    __tablename__ = "coupon_grants"

    coupon_id: Mapped[str] = mapped_column(ForeignKey("coupons.id"), primary_key=True)
    member_id: Mapped[str] = mapped_column(ForeignKey("members.id"), primary_key=True, index=True)
    staff_id: Mapped[str] = mapped_column(ForeignKey("staff.id"))
    granted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Transaction(Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("kind IN ('purchase', 'redemption', 'bonus')"),
        CheckConstraint("amount_minor >= 0"),
        CheckConstraint("discount_minor >= 0"),
        CheckConstraint("balance_after >= 0"),
        CheckConstraint(
            "(kind = 'purchase' AND points >= 0 "
            "AND (amount_minor + discount_minor > 0 OR coupon_id IS NOT NULL) "
            "AND receipt IS NOT NULL AND reward_id IS NULL "
            "AND rule_id IS NULL AND purchase_id IS NULL) OR "
            "(kind = 'redemption' AND points < 0 AND amount_minor = 0 AND discount_minor = 0 "
            "AND receipt IS NULL AND reward_id IS NOT NULL "
            "AND rule_id IS NULL AND purchase_id IS NULL AND coupon_id IS NULL) OR "
            "(kind = 'bonus' AND points > 0 AND amount_minor = 0 AND discount_minor = 0 "
            "AND receipt IS NULL AND reward_id IS NULL "
            "AND (rule_id IS NOT NULL OR coupon_id IS NOT NULL))"
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    operation_id: Mapped[str] = mapped_column(String(36), unique=True)
    member_id: Mapped[str] = mapped_column(ForeignKey("members.id"), index=True)
    staff_id: Mapped[str] = mapped_column(ForeignKey("staff.id"))
    kind: Mapped[str] = mapped_column(String(16))
    amount_minor: Mapped[int] = mapped_column(Integer, default=0)
    points: Mapped[int] = mapped_column(BigInteger)
    balance_after: Mapped[int] = mapped_column(BigInteger)
    receipt: Mapped[str | None] = mapped_column(String(80), unique=True, nullable=True)
    reward_id: Mapped[str | None] = mapped_column(ForeignKey("rewards.id"), nullable=True)
    # A purchase keeps what the member paid; the discount is the coupon's share of the bill.
    discount_minor: Mapped[int] = mapped_column(Integer, default=0)
    coupon_id: Mapped[str | None] = mapped_column(
        ForeignKey("coupons.id"), nullable=True, index=True
    )
    items: Mapped[dict[str, int]] = mapped_column(JSON, default=dict)
    # Whether earning limits let this purchase earn and count as a visit for rules.
    qualifying: Mapped[bool] = mapped_column(Boolean, default=True)
    # Set on bonus entries: the rule that awarded it and the purchase that triggered it.
    rule_id: Mapped[str | None] = mapped_column(ForeignKey("earning_rules.id"), nullable=True)
    purchase_id: Mapped[str | None] = mapped_column(
        ForeignKey("transactions.id"), nullable=True, index=True
    )
    description: Mapped[str] = mapped_column(String(240))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True
    )
