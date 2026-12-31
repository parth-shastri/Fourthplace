"""Earning rules as pure functions. The service supplies facts and records the result."""

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import date, datetime

from loyalty.models import EarningRule, Program
from loyalty.schemas import (
    BirthdayRule,
    HoursRule,
    ItemRule,
    LimitRule,
    MilestoneRule,
    ReferralRule,
    RuleConfig,
    RuleInput,
    TierRule,
)


@dataclass(frozen=True)
class Visit:
    """What the rules may know about one purchase, before it is recorded."""

    paid_minor: int
    at: datetime  # Business-local time.
    birthday: str | None
    referred: bool
    prior_visits: int  # Qualifying purchases, ever.
    visits_today: int  # Qualifying purchases on this local date.
    items: dict[str, int]
    recent: Callable[[int], tuple[int, int]]  # Days back -> (qualifying visits, spend).


@dataclass(frozen=True)
class Bonus:
    rule_id: str
    description: str
    points: int


@dataclass(frozen=True)
class Earnings:
    qualifying: bool
    points: int
    bonuses: list[Bonus]
    referrer_bonuses: list[Bonus]


def parse(rule: EarningRule) -> RuleConfig:
    return RuleInput.model_validate({"name": rule.name, "config": rule.config}).config


def base_points(amount_minor: int, program: Program) -> int:
    if program.earn_mode == "visit":
        return program.points_per_step
    return (amount_minor // program.spend_step_minor) * program.points_per_step


def near_birthday(birthday: str, today: date, days: int) -> bool:
    month, day = map(int, birthday.split("-"))
    for year in (today.year - 1, today.year, today.year + 1):
        try:
            celebrated = date(year, month, day)
        except ValueError:  # 29 February in a common year.
            celebrated = date(year, 2, 28)
        if abs((today - celebrated).days) <= days:
            return True
    return False


def _multiplier(config: RuleConfig, visit: Visit) -> int:
    """The multiplier this rule gives the visit, or 100 when it does not apply."""
    match config:
        case HoursRule():
            clock = visit.at.strftime("%H:%M")
            applies = visit.at.weekday() in config.days and config.start <= clock < config.end
        case BirthdayRule():
            applies = visit.birthday is not None and near_birthday(
                visit.birthday, visit.at.date(), config.days_either_side
            )
        case TierRule():
            visits, spend = visit.recent(config.period_days)
            applies = (visits if config.qualify_by == "visits" else spend) >= config.threshold
        case _:
            return 100
    return config.multiplier_percent if applies else 100


def evaluate(program: Program, rules: Sequence[EarningRule], visit: Visit) -> Earnings:
    """Apply active rules. Limits come first, one best multiplier applies, bonuses add up."""
    parsed = [(rule, parse(rule)) for rule in rules]
    qualifying = visit.paid_minor > 0 and all(
        visit.paid_minor >= config.min_spend_minor
        and (config.max_per_day is None or visit.visits_today < config.max_per_day)
        for _, config in parsed
        if isinstance(config, LimitRule)
    )
    if not qualifying:
        return Earnings(False, 0, [], [])

    points = base_points(visit.paid_minor, program)
    bonuses: list[Bonus] = []
    referrer_bonuses: list[Bonus] = []

    best, percent = None, 100
    for rule, config in parsed:
        candidate = _multiplier(config, visit)
        if candidate > percent:
            best, percent = rule, candidate
    extra = points * (percent - 100) // 100
    if best is not None and extra:
        bonuses.append(Bonus(best.id, f"{best.name} - {percent / 100:g}x", extra))

    visit_number = visit.prior_visits + 1
    for rule, config in parsed:
        match config:
            case MilestoneRule() if visit_number % config.every_visits == 0:
                bonuses.append(Bonus(rule.id, f"{rule.name} - visit {visit_number}", config.points))
            case ItemRule() if quantity := visit.items.get(rule.id):
                bonuses.append(
                    Bonus(rule.id, f"{rule.name} x {quantity}", config.points * quantity)
                )
            case ReferralRule() if visit.referred and visit_number == 1:
                if config.member_points:
                    bonuses.append(Bonus(rule.id, rule.name, config.member_points))
                if config.referrer_points:
                    referrer_bonuses.append(Bonus(rule.id, rule.name, config.referrer_points))
    return Earnings(True, points, bonuses, referrer_bonuses)
