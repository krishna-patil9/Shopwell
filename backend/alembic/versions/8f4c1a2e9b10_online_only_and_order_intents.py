"""online_only_and_order_intents

Revision ID: 8f4c1a2e9b10
Revises: 608279debc79
Create Date: 2026-12-21 13:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "8f4c1a2e9b10"
down_revision: Union[str, Sequence[str], None] = "608279debc79"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Drop out-of-scope physical store / location tables and add HITL order_intents."""
    op.drop_index("ix_physical_offers_product_city", table_name="physical_store_offers")
    op.drop_index(op.f("ix_physical_store_offers_city_id"), table_name="physical_store_offers")
    op.drop_index(op.f("ix_physical_store_offers_store_id"), table_name="physical_store_offers")
    op.drop_table("physical_store_offers")
    op.drop_table("locations")

    op.drop_column("price_history_points", "min_offline_price")

    op.add_column(
        "product_images",
        sa.Column(
            "last_verified_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    op.create_table(
        "order_intents",
        sa.Column("id", sa.String(length=80), nullable=False),
        sa.Column("client_id", sa.String(length=80), nullable=False),
        sa.Column("product_slug", sa.String(length=180), nullable=False),
        sa.Column("offer_id", sa.String(length=80), nullable=False),
        sa.Column("marketplace_id", sa.String(length=50), nullable=False),
        sa.Column("marketplace_name", sa.String(length=100), nullable=False),
        sa.Column("quoted_price", sa.Integer(), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("agent_rationale", sa.Text(), nullable=False),
        sa.Column("merchant_url", sa.Text(), nullable=False),
        sa.Column("confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["product_slug"], ["products.slug"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_order_intents_client_id"), "order_intents", ["client_id"], unique=False)
    op.create_index(op.f("ix_order_intents_product_slug"), "order_intents", ["product_slug"], unique=False)
    op.create_index(op.f("ix_order_intents_status"), "order_intents", ["status"], unique=False)


def downgrade() -> None:
    """Restore previous schema tables."""
    op.drop_index(op.f("ix_order_intents_status"), table_name="order_intents")
    op.drop_index(op.f("ix_order_intents_product_slug"), table_name="order_intents")
    op.drop_index(op.f("ix_order_intents_client_id"), table_name="order_intents")
    op.drop_table("order_intents")

    op.drop_column("product_images", "last_verified_at")
    op.add_column(
        "price_history_points",
        sa.Column("min_offline_price", sa.Integer(), nullable=False, server_default="0"),
    )

    op.create_table(
        "locations",
        sa.Column("id", sa.String(length=24), nullable=False),
        sa.Column("city", sa.String(length=80), nullable=False),
        sa.Column("locality", sa.String(length=140), nullable=False),
        sa.Column("pincode", sa.String(length=12), nullable=False),
        sa.Column("state", sa.String(length=80), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "physical_store_offers",
        sa.Column("id", sa.String(length=100), nullable=False),
        sa.Column("product_id", sa.String(length=80), nullable=False),
        sa.Column("store_id", sa.String(length=60), nullable=False),
        sa.Column("store_name", sa.String(length=160), nullable=False),
        sa.Column("store_type", sa.String(length=30), nullable=False),
        sa.Column("city_id", sa.String(length=24), nullable=False),
        sa.Column("city", sa.String(length=80), nullable=False),
        sa.Column("locality", sa.String(length=140), nullable=False),
        sa.Column("pincode", sa.String(length=12), nullable=False),
        sa.Column("address", sa.Text(), nullable=False),
        sa.Column("distance_km", sa.Float(), nullable=False),
        sa.Column("in_store_price", sa.Integer(), nullable=False),
        sa.Column("original_mrp", sa.Integer(), nullable=False),
        sa.Column("pickup_available", sa.Boolean(), nullable=False),
        sa.Column("stock_status", sa.String(length=40), nullable=False),
        sa.Column("open_hours", sa.String(length=120), nullable=False),
        sa.Column("phone", sa.String(length=40), nullable=False),
        sa.Column("highlights", sa.dialects.postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("is_demo_data", sa.Boolean(), nullable=False),
        sa.Column("last_verified_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_physical_offers_product_city", "physical_store_offers", ["product_id", "city_id"], unique=False)
    op.create_index(op.f("ix_physical_store_offers_city_id"), "physical_store_offers", ["city_id"], unique=False)
    op.create_index(op.f("ix_physical_store_offers_store_id"), "physical_store_offers", ["store_id"], unique=False)
