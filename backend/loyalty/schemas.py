"""Validated inputs and typed API responses."""

import re
from datetime import date, datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


class Schema(BaseModel):
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True, extra="forbid")


class LoginInput(Schema):
    model_config = ConfigDict(str_strip_whitespace=False, extra="forbid")

    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("username")
    @classmethod
    def trim_username(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("A username is required")
        return value


def normalize_phone(value: str) -> str:
    phone = re.sub(r"[\s()\-]", "", value)
    if not re.fullmatch(r"\+[1-9][0-9]{6,14}", phone):
        raise ValueError("Include the country code, for example +91 98765 43210")
    return phone


def validate_birthday(value: str) -> str:
    try:
        # A leap year accepts 29 February.
        date.fromisoformat(f"2000-{value}")
    except ValueError as exc:
        raise ValueError("Use a real month and day, for example 03-21") from exc
    return value


Phone = Annotated[str, Field(min_length=7, max_length=24), AfterValidator(normalize_phone)]
Birthday = Annotated[str, Field(pattern=r"^\d\d-\d\d$"), AfterValidator(validate_birthday)]


class MemberInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    phone: Phone
    notes: str = Field(default="", max_length=1000)
    card_identifier: str = Field(min_length=1, max_length=64)
    birthday: Birthday | None = None
    referrer_phone: Phone | None = None

    @field_validator("card_identifier")
    @classmethod
    def validate_card(cls, value: str) -> str:
        if not re.fullmatch(r"[A-Za-z0-9]{1,64}", value):
            raise ValueError("Card identifiers must contain only letters and digits")
        return value


class CardInput(Schema):
    identifier: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9]+$")


def normalize_code(value: str) -> str:
    value = value.upper()
    if not re.fullmatch(r"[A-Z0-9]{3,32}", value):
        raise ValueError("Coupon codes use 3 to 32 letters and digits")
    return value


CouponCode = Annotated[str, AfterValidator(normalize_code)]


class BirthdayInput(Schema):
    birthday: Birthday | None


class QuoteInput(Schema):
    """A bill before any coupon. Items map an item rule to the quantity bought."""

    amount_minor: int = Field(strict=True, ge=0, le=100_000_000)
    coupon_code: CouponCode | None = None
    items: dict[UUID, Annotated[int, Field(strict=True, ge=1, le=50)]] = Field(
        default_factory=dict, max_length=20
    )

    @model_validator(mode="after")
    def require_amount_or_coupon(self) -> Self:
        if self.amount_minor == 0 and self.coupon_code is None:
            raise ValueError("Enter a positive bill amount")
        return self


class PurchaseInput(QuoteInput):
    operation_id: UUID
    receipt: str = Field(min_length=1, max_length=80)

    @field_validator("receipt")
    @classmethod
    def normalize_receipt(cls, value: str) -> str:
        value = value.upper()
        if len(value) > 80:
            raise ValueError("Receipt numbers must fit within 80 characters after normalization")
        return value


class RedemptionInput(Schema):
    operation_id: UUID
    reward_id: UUID


class ProgramInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    currency: Literal["INR", "USD", "EUR", "GBP", "AED"] = "INR"
    point_label: str = Field(min_length=1, max_length=24)
    earn_mode: Literal["spend", "visit"]
    spend_step_minor: int = Field(strict=True, gt=0, le=100_000_000)
    points_per_step: int = Field(strict=True, gt=0, le=100_000)


class ProgramOutput(ProgramInput):
    configured: bool


class RewardInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=240)
    cost: int = Field(strict=True, gt=0, le=100_000_000)
    active: bool = True


class RewardOutput(RewardInput):
    id: str


Points = Annotated[int, Field(strict=True, gt=0, le=100_000)]
Money = Annotated[int, Field(strict=True, ge=0, le=100_000_000)]
# 200 doubles the base points. 100 would change nothing.
Multiplier = Annotated[int, Field(strict=True, gt=100, le=1000)]
ClockTime = Annotated[str, Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]


class WelcomeRule(Schema):
    """Points on joining."""

    kind: Literal["welcome"]
    points: Points


class MilestoneRule(Schema):
    """Points on every nth qualifying visit."""

    kind: Literal["milestone"]
    every_visits: int = Field(strict=True, ge=2, le=1000)
    points: Points


class LimitRule(Schema):
    """A purchase outside these limits is recorded but earns nothing."""

    kind: Literal["limit"]
    min_spend_minor: Money = 0
    max_per_day: int | None = Field(default=None, strict=True, ge=1, le=100)

    @model_validator(mode="after")
    def require_a_limit(self) -> Self:
        if not self.min_spend_minor and self.max_per_day is None:
            raise ValueError("Set a minimum spend, a daily cap, or both")
        return self


class HoursRule(Schema):
    """Multiply base points in a weekly window. Monday is 0; the end time is exclusive."""

    kind: Literal["hours"]
    days: list[Annotated[int, Field(strict=True, ge=0, le=6)]] = Field(min_length=1, max_length=7)
    start: ClockTime
    end: ClockTime
    multiplier_percent: Multiplier

    @model_validator(mode="after")
    def check_window(self) -> Self:
        if self.start >= self.end:
            raise ValueError("The end time must be later than the start time on the same day")
        self.days = sorted(set(self.days))
        return self


class BirthdayRule(Schema):
    """Multiply base points near a birthday. Three days either side makes a week."""

    kind: Literal["birthday"]
    days_either_side: int = Field(strict=True, ge=0, le=30)
    multiplier_percent: Multiplier


class ReferralRule(Schema):
    """Thank both members on the new member's first qualifying purchase."""

    kind: Literal["referral"]
    referrer_points: int = Field(strict=True, ge=0, le=100_000)
    member_points: int = Field(strict=True, ge=0, le=100_000)

    @model_validator(mode="after")
    def require_points(self) -> Self:
        if not self.referrer_points and not self.member_points:
            raise ValueError("Give points to at least one of the two members")
        return self


class TierRule(Schema):
    """Multiply base points for members who did enough in a rolling period."""

    kind: Literal["tier"]
    qualify_by: Literal["visits", "spend"]
    threshold: int = Field(strict=True, gt=0, le=1_000_000_000)
    period_days: int = Field(strict=True, ge=1, le=730)
    multiplier_percent: Multiplier


class ItemRule(Schema):
    """Points for each unit of an item that staff add to the purchase."""

    kind: Literal["item"]
    points: Points


RuleConfig = Annotated[
    WelcomeRule
    | MilestoneRule
    | LimitRule
    | HoursRule
    | BirthdayRule
    | ReferralRule
    | TierRule
    | ItemRule,
    Field(discriminator="kind"),
]


class RuleInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    active: bool = False
    config: RuleConfig


class RuleOutput(RuleInput):
    id: str


class CouponInput(Schema):
    code: CouponCode
    name: str = Field(min_length=1, max_length=100)
    kind: Literal["amount_off", "percent_off", "free_item", "bonus_points"]
    value: Money = 0
    max_discount_minor: int | None = Field(default=None, strict=True, gt=0, le=100_000_000)
    min_spend_minor: Money = 0
    audience: Literal["everyone", "selected"] = "everyone"
    starts_on: date | None = None
    ends_on: date | None = None
    max_uses: int | None = Field(default=None, strict=True, gt=0, le=1_000_000)
    max_uses_per_member: int | None = Field(default=1, strict=True, gt=0, le=1000)
    active: bool = False

    @model_validator(mode="after")
    def check_offer(self) -> Self:
        if self.kind == "free_item":
            if self.value:
                raise ValueError("A free item has no value. Describe the item in the name")
        elif not self.value:
            raise ValueError("Enter how much this coupon gives")
        if self.kind == "percent_off" and self.value > 100:
            raise ValueError("A percentage cannot be more than 100")
        if self.kind == "bonus_points" and self.value > 100_000:
            raise ValueError("A coupon can give at most 100,000 points")
        if self.max_discount_minor is not None and self.kind != "percent_off":
            raise ValueError("Only percentage coupons use a maximum discount")
        if self.starts_on and self.ends_on and self.ends_on < self.starts_on:
            raise ValueError("The end date must not be before the start date")
        return self


class CouponOutput(CouponInput):
    id: str
    uses: int


class GrantInput(Schema):
    member_id: UUID


class BonusOutput(Schema):
    description: str
    points: int


class QuoteOutput(Schema):
    discount_minor: int
    pay_minor: int
    points: int
    bonuses: list[BonusOutput]
    total_points: int
    qualifying: bool
    coupon_name: str | None


class MemberOutput(Schema):
    id: str
    name: str
    phone: str
    notes: str
    birthday: str | None
    balance: int
    joined_at: datetime


class TransactionOutput(Schema):
    id: str
    member_id: str
    kind: str
    amount_minor: int
    points: int
    balance_after: int
    receipt: str | None
    description: str
    created_at: datetime


class PurchaseOutput(TransactionOutput):
    discount_minor: int
    bonuses: list[BonusOutput]
    total_points: int


class StaffOutput(Schema):
    id: str
    name: str
    username: str
    is_admin: bool


class StaffCreate(Schema):
    model_config = ConfigDict(str_strip_whitespace=False, extra="forbid")
    username: str = Field(min_length=1, max_length=80, pattern=r"^[A-Za-z0-9._@+-]+$")
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=12, max_length=256)
    is_admin: bool = False

    @field_validator("name", "username", mode="before")
    @classmethod
    def trim_staff_fields(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class StaffUpdate(Schema):
    name: str = Field(min_length=1, max_length=100)
    is_admin: bool
    active: bool


class StaffManageOutput(StaffOutput):
    active: bool
