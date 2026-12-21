"""scalable_image_pipeline_ids

Revision ID: c29b7d4e1f03
Revises: 8f4c1a2e9b10
Create Date: 2026-12-21 16:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "c29b7d4e1f03"
down_revision: Union[str, Sequence[str], None] = "8f4c1a2e9b10"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add external SKU identifiers and image lifecycle/CDN metadata."""
    op.add_column("products", sa.Column("gtin_ean", sa.String(length=32), nullable=True))
    op.add_column("products", sa.Column("mpn", sa.String(length=80), nullable=True))
    op.add_column(
        "products",
        sa.Column(
            "external_ids",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )
    op.create_index(op.f("ix_products_gtin_ean"), "products", ["gtin_ean"], unique=False)

    op.add_column("online_offers", sa.Column("external_listing_id", sa.String(length=80), nullable=True))
    op.create_index(
        op.f("ix_online_offers_external_listing_id"),
        "online_offers",
        ["external_listing_id"],
        unique=False,
    )

    op.add_column("product_images", sa.Column("cdn_url", sa.Text(), nullable=True))
    op.add_column(
        "product_images",
        sa.Column("license_mode", sa.String(length=32), nullable=False, server_default="local_demo"),
    )
    op.add_column("product_images", sa.Column("source_hash", sa.String(length=64), nullable=True))
    op.add_column(
        "product_images",
        sa.Column("status", sa.String(length=24), nullable=False, server_default="active"),
    )
    op.add_column("product_images", sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f("ix_product_images_source_hash"), "product_images", ["source_hash"], unique=False)
    op.create_index(op.f("ix_product_images_status"), "product_images", ["status"], unique=False)


def downgrade() -> None:
    """Revert external SKU identifiers and image lifecycle columns."""
    op.drop_index(op.f("ix_product_images_status"), table_name="product_images")
    op.drop_index(op.f("ix_product_images_source_hash"), table_name="product_images")
    op.drop_column("product_images", "expires_at")
    op.drop_column("product_images", "status")
    op.drop_column("product_images", "source_hash")
    op.drop_column("product_images", "license_mode")
    op.drop_column("product_images", "cdn_url")

    op.drop_index(op.f("ix_online_offers_external_listing_id"), table_name="online_offers")
    op.drop_column("online_offers", "external_listing_id")

    op.drop_index(op.f("ix_products_gtin_ean"), table_name="products")
    op.drop_column("products", "external_ids")
    op.drop_column("products", "mpn")
    op.drop_column("products", "gtin_ean")
