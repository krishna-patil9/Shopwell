from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Category(Base):
    __tablename__ = "categories"

    slug: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    products: Mapped[list["Product"]] = relationship(back_populates="category")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    brand: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    category_slug: Mapped[str] = mapped_column(
        String(64), ForeignKey("categories.slug", ondelete="RESTRICT"), nullable=False, index=True
    )
    short_description: Mapped[str] = mapped_column(Text, nullable=False)
    primary_image_url: Mapped[str] = mapped_column(Text, nullable=False)
    gtin_ean: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    mpn: Mapped[str | None] = mapped_column(String(80), nullable=True)
    external_ids: Mapped[dict[str, str]] = mapped_column(JSONB, nullable=False, default=dict)
    mrp: Mapped[int] = mapped_column(Integer, nullable=False)
    specs: Mapped[list[dict[str, str]]] = mapped_column(JSONB, nullable=False, default=list)
    rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    review_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    trending_drop_percent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    featured_comparison: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_demo_data: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    category: Mapped["Category"] = relationship(back_populates="products")
    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductImage.display_order",
    )
    online_offers: Mapped[list["OnlineOffer"]] = relationship(
        back_populates="product", cascade="all, delete-orphan"
    )
    price_history: Mapped[list["PriceHistoryPoint"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="PriceHistoryPoint.recorded_date",
    )
    intelligence: Mapped["PriceIntelligenceRecord | None"] = relationship(
        back_populates="product", cascade="all, delete-orphan", uselist=False
    )


class ProductImage(Base):
    """Stores canonical and marketplace-specific product image URLs and acquisition metadata."""

    __tablename__ = "product_images"
    __table_args__ = (
        Index("ix_product_images_product_order", "product_id", "display_order"),
    )

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    product_id: Mapped[str] = mapped_column(
        String(80), ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    marketplace_id: Mapped[str | None] = mapped_column(String(50), nullable=True)
    marketplace_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    cdn_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    alt_text: Mapped[str] = mapped_column(String(255), nullable=False)
    source_type: Mapped[str] = mapped_column(String(40), nullable=False, default="demo_studio")
    source_provider: Mapped[str] = mapped_column(String(120), nullable=False, default="Shopwell Studio Demo")
    license_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="local_demo")
    source_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="active", index=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_verified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    product: Mapped["Product"] = relationship(back_populates="images")


class OnlineOffer(Base):
    __tablename__ = "online_offers"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    product_id: Mapped[str] = mapped_column(
        String(80), ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    marketplace_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    marketplace_name: Mapped[str] = mapped_column(String(100), nullable=False)
    marketplace_type: Mapped[str] = mapped_column(String(40), nullable=False)
    external_listing_id: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    original_mrp: Mapped[int] = mapped_column(Integer, nullable=False)
    shipping_cost: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_price: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    in_stock: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    delivery_estimate: Mapped[str] = mapped_column(String(120), nullable=False)
    seller_note: Mapped[str] = mapped_column(String(200), nullable=False)
    url: Mapped[str] = mapped_column(Text, nullable=False)
    listing_image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_demo_data: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    last_updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    product: Mapped["Product"] = relationship(back_populates="online_offers")


class PriceHistoryPoint(Base):
    __tablename__ = "price_history_points"
    __table_args__ = (
        Index("ix_price_history_product_date", "product_id", "recorded_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id: Mapped[str] = mapped_column(
        String(80), ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    recorded_date: Mapped[str] = mapped_column(String(16), nullable=False)
    min_online_price: Mapped[int] = mapped_column(Integer, nullable=False)
    avg_online_price: Mapped[int] = mapped_column(Integer, nullable=False)

    product: Mapped["Product"] = relationship(back_populates="price_history")


class PriceIntelligenceRecord(Base):
    __tablename__ = "price_intelligence"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    product_id: Mapped[str] = mapped_column(
        String(80), ForeignKey("products.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    verdict: Mapped[str] = mapped_column(String(24), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    headline: Mapped[str] = mapped_column(String(255), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    rationale: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    metrics: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    forecast: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, nullable=False, default=list)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    product: Mapped["Product"] = relationship(back_populates="intelligence")


class WatchlistItem(Base):
    __tablename__ = "watchlist_items"
    __table_args__ = (
        UniqueConstraint("client_id", "product_slug", name="uq_watchlist_client_slug"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    client_id: Mapped[str] = mapped_column(String(80), nullable=False, default="default-local", index=True)
    product_slug: Mapped[str] = mapped_column(
        String(180), ForeignKey("products.slug", ondelete="CASCADE"), nullable=False
    )
    saved_price: Mapped[int] = mapped_column(Integer, nullable=False)
    target_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


class OrderIntent(Base):
    """Human-in-the-Loop purchase preparation record before safe merchant checkout handoff."""

    __tablename__ = "order_intents"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    client_id: Mapped[str] = mapped_column(String(80), nullable=False, default="default-local", index=True)
    product_slug: Mapped[str] = mapped_column(
        String(180), ForeignKey("products.slug", ondelete="CASCADE"), nullable=False, index=True
    )
    offer_id: Mapped[str] = mapped_column(String(80), nullable=False)
    marketplace_id: Mapped[str] = mapped_column(String(50), nullable=False)
    marketplace_name: Mapped[str] = mapped_column(String(100), nullable=False)
    quoted_price: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="pending_confirmation", index=True
    )
    agent_rationale: Mapped[str] = mapped_column(Text, nullable=False)
    merchant_url: Mapped[str] = mapped_column(Text, nullable=False)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )
