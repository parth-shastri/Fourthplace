"""add earning rules and coupons

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "earning_rules",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("config", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "coupons",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("code", sa.String(length=32), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("value", sa.Integer(), nullable=False),
        sa.Column("max_discount_minor", sa.Integer(), nullable=True),
        sa.Column("min_spend_minor", sa.Integer(), nullable=False),
        sa.Column("audience", sa.String(length=16), nullable=False),
        sa.Column("starts_on", sa.Date(), nullable=True),
        sa.Column("ends_on", sa.Date(), nullable=True),
        sa.Column("max_uses", sa.Integer(), nullable=True),
        sa.Column("max_uses_per_member", sa.Integer(), nullable=True),
        sa.Column("uses", sa.Integer(), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.CheckConstraint("kind IN ('amount_off', 'percent_off', 'free_item', 'bonus_points')"),
        sa.CheckConstraint("audience IN ('everyone', 'selected')"),
        sa.CheckConstraint("value >= 0"),
        sa.CheckConstraint("min_spend_minor >= 0"),
        sa.CheckConstraint("uses >= 0 AND (max_uses IS NULL OR uses <= max_uses)"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.create_table(
        "coupon_grants",
        sa.Column("coupon_id", sa.String(length=36), nullable=False),
        sa.Column("member_id", sa.String(length=36), nullable=False),
        sa.Column("staff_id", sa.String(length=36), nullable=False),
        sa.Column("granted_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["coupon_id"], ["coupons.id"]),
        sa.ForeignKeyConstraint(["member_id"], ["members.id"]),
        sa.ForeignKeyConstraint(["staff_id"], ["staff.id"]),
        sa.PrimaryKeyConstraint("coupon_id", "member_id"),
    )
    op.create_index(op.f("ix_coupon_grants_member_id"), "coupon_grants", ["member_id"])

    op.add_column("members", sa.Column("birthday", sa.String(length=5), nullable=True))
    # Inline SQL: SQLite accepts a foreign key only as part of ADD COLUMN.
    op.execute("ALTER TABLE members ADD COLUMN referred_by_id VARCHAR(36) REFERENCES members (id)")

    # SQLite cannot change a CHECK constraint, so rebuild the ledger and copy every entry.
    op.drop_index(op.f("ix_transactions_member_id"), table_name="transactions")
    op.drop_index(op.f("ix_transactions_created_at"), table_name="transactions")
    op.rename_table("transactions", "transactions_0001")
    op.create_table(
        "transactions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("operation_id", sa.String(length=36), nullable=False),
        sa.Column("member_id", sa.String(length=36), nullable=False),
        sa.Column("staff_id", sa.String(length=36), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("amount_minor", sa.Integer(), nullable=False),
        sa.Column("points", sa.BigInteger(), nullable=False),
        sa.Column("balance_after", sa.BigInteger(), nullable=False),
        sa.Column("receipt", sa.String(length=80), nullable=True),
        sa.Column("reward_id", sa.String(length=36), nullable=True),
        sa.Column("discount_minor", sa.Integer(), nullable=False),
        sa.Column("coupon_id", sa.String(length=36), nullable=True),
        sa.Column("items", sa.JSON(), nullable=False),
        sa.Column("qualifying", sa.Boolean(), nullable=False),
        sa.Column("rule_id", sa.String(length=36), nullable=True),
        sa.Column("purchase_id", sa.String(length=36), nullable=True),
        sa.Column("description", sa.String(length=240), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("kind IN ('purchase', 'redemption', 'bonus')"),
        sa.CheckConstraint("amount_minor >= 0"),
        sa.CheckConstraint("discount_minor >= 0"),
        sa.CheckConstraint("balance_after >= 0"),
        sa.CheckConstraint(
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
        sa.ForeignKeyConstraint(["member_id"], ["members.id"]),
        sa.ForeignKeyConstraint(["staff_id"], ["staff.id"]),
        sa.ForeignKeyConstraint(["reward_id"], ["rewards.id"]),
        sa.ForeignKeyConstraint(["coupon_id"], ["coupons.id"]),
        sa.ForeignKeyConstraint(["rule_id"], ["earning_rules.id"]),
        sa.ForeignKeyConstraint(["purchase_id"], ["transactions.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("operation_id"),
        sa.UniqueConstraint("receipt"),
    )
    op.execute(
        "INSERT INTO transactions (id, operation_id, member_id, staff_id, kind, amount_minor, "
        "points, balance_after, receipt, reward_id, discount_minor, items, qualifying, "
        "description, created_at) "
        "SELECT id, operation_id, member_id, staff_id, kind, amount_minor, points, "
        "balance_after, receipt, reward_id, 0, '{}', true, description, created_at "
        "FROM transactions_0001"
    )
    op.drop_table("transactions_0001")
    for column in ("member_id", "created_at", "coupon_id", "purchase_id"):
        op.create_index(op.f(f"ix_transactions_{column}"), "transactions", [column])


def downgrade() -> None:
    raise NotImplementedError(
        "Revision 0001 cannot store bonuses or coupons. Restore the backup from before the upgrade."
    )
