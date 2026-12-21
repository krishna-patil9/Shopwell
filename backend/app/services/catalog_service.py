from datetime import datetime, timezone
import re
from urllib.parse import urlparse
from uuid import uuid4

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.catalog import (
    Category,
    OnlineOffer,
    OrderIntent,
    Product,
    ProductImage,
    WatchlistItem,
)
from app.schemas.catalog import (
    CategoryInfoOut,
    ExtensionMatchResponse,
    ImageHealthReportOut,
    OnlineOfferOut,
    OrderIntentOut,
    PaginatedProductsOut,
    PriceHistoryPointOut,
    PriceIntelligenceMetricsOut,
    PriceIntelligenceOut,
    ProductDetailOut,
    ProductImageOut,
    ProductImageRegisterIn,
    ProductSpecOut,
    ProductSummaryOut,
    SearchSuggestionOut,
    WatchlistEntryOut,
)
from app.services.image_acquisition import (
    build_cloudinary_fetch_url,
    check_remote_image_reachable,
    compute_source_hash,
    is_safe_public_image_url,
)


def _calc_discount(mrp: int, current: int) -> int:
    if mrp <= 0 or current >= mrp:
        return 0
    return round(((mrp - current) / mrp) * 100)


def _extract_tokens_from_query_or_url(raw_query: str) -> tuple[list[str], str | None]:
    """Extracts normalized search tokens and optional marketplace domain when user pastes a product URL."""
    trimmed = raw_query.strip()
    if trimmed.startswith(("http://", "https://")) or any(
        dom in trimmed.lower()
        for dom in (
            "amazon.in",
            "flipkart.com",
            "myntra.com",
            "meesho.com",
            "croma.com",
            "reliancedigital.in",
            "tatacliq.com",
            "vijaysales.com",
        )
    ):
        parsed = urlparse(trimmed if "://" in trimmed else f"https://{trimmed}")
        domain = parsed.netloc.lower().replace("www.", "")
        path_tokens = re.split(r"[^a-zA-Z0-9]+", parsed.path.lower())
        stop = {"dp", "gp", "product", "p", "itm", "ref", "www", "html", "com", "in", "demo", "offer", "b0demo"}
        meaningful = [t for t in path_tokens if len(t) >= 2 and t not in stop and not t.startswith("pid")]
        return meaningful, domain
    tokens = [t for t in re.split(r"\s+", trimmed.lower()) if t]
    return tokens, None


def _score_product_match(product: Product, raw_query: str) -> float:
    tokens, domain = _extract_tokens_from_query_or_url(raw_query)
    if not tokens and not domain:
        return 1.0

    # Direct URL match against stored online offers
    if domain:
        q_lower = raw_query.lower().strip()
        for offer in product.online_offers:
            if q_lower in offer.url.lower():
                return 10.0

    haystack = " ".join(
        [
            product.name,
            product.brand,
            product.slug.replace("-", " "),
            product.category.name if product.category else product.category_slug,
            product.short_description,
            " ".join(f"{s['label']} {s['value']}" for s in (product.specs or [])),
        ]
    ).lower()

    if not tokens:
        return 1.0 if domain else 0.0

    matched = sum(1 for tok in tokens if tok in haystack)
    if matched == 0:
        return 0.0

    name_boost = 2.0 if " ".join(tokens) in product.name.lower() else 0.0
    return (matched / len(tokens)) + name_boost


def _to_image_out(img: ProductImage) -> ProductImageOut:
    return ProductImageOut(
        id=img.id,
        imageUrl=img.cdn_url or img.image_url,
        cdnUrl=img.cdn_url,
        altText=img.alt_text,
        marketplaceId=img.marketplace_id,
        marketplaceName=img.marketplace_name,
        sourceType=img.source_type,
        sourceProvider=img.source_provider,
        licenseMode=img.license_mode,
        status=img.status,
        isPrimary=img.is_primary,
        displayOrder=img.display_order,
        width=img.width,
        height=img.height,
    )


def _to_summary(product: Product) -> ProductSummaryOut:
    online_sorted = sorted(product.online_offers, key=lambda o: (not o.in_stock, o.total_price))
    best_online = online_sorted[0] if online_sorted else None

    lowest_online = best_online.total_price if best_online else product.mrp
    best_marketplace_id = best_online.marketplace_id if best_online else "unknown"
    best_marketplace_name = best_online.marketplace_name if best_online else "N/A"

    intel = product.intelligence
    verdict = intel.verdict if intel else "NEUTRAL"
    confidence = intel.confidence if intel else 0.7
    expected_change = float((intel.metrics or {}).get("expectedChangePercent", 0.0)) if intel else 0.0

    images = [
        _to_image_out(img)
        for img in sorted(product.images, key=lambda i: i.display_order)
        if img.status != "broken"
    ]
    primary_img = images[0].imageUrl if images else product.primary_image_url

    return ProductSummaryOut(
        id=product.id,
        slug=product.slug,
        name=product.name,
        brand=product.brand,
        category=product.category_slug,
        categoryLabel=product.category.name if product.category else product.category_slug.title(),
        shortDescription=product.short_description,
        imageUrl=primary_img,
        images=images,
        mrp=product.mrp,
        rating=product.rating,
        reviewCount=product.review_count,
        isDemoData=product.is_demo_data,
        lowestOnlinePrice=lowest_online,
        bestMarketplaceId=best_marketplace_id,
        bestMarketplaceName=best_marketplace_name,
        onlineOfferCount=len(product.online_offers),
        savingsVsMrpPercent=_calc_discount(product.mrp, lowest_online),
        verdict=verdict,
        confidence=confidence,
        expectedChangePercent=expected_change,
        trendingDropPercent=product.trending_drop_percent,
        specs=[ProductSpecOut(label=s["label"], value=s["value"]) for s in (product.specs or [])],
    )


def _to_detail(product: Product) -> ProductDetailOut:
    online_sorted = sorted(product.online_offers, key=lambda o: (not o.in_stock, o.total_price))

    images = [
        _to_image_out(img)
        for img in sorted(product.images, key=lambda i: i.display_order)
        if img.status != "broken"
    ]
    primary_img = images[0].imageUrl if images else product.primary_image_url

    intel = product.intelligence
    metrics_raw = (intel.metrics if intel else {}) or {}

    return ProductDetailOut(
        id=product.id,
        slug=product.slug,
        name=product.name,
        brand=product.brand,
        category=product.category_slug,
        categoryLabel=product.category.name if product.category else product.category_slug.title(),
        shortDescription=product.short_description,
        imageUrl=primary_img,
        images=images,
        mrp=product.mrp,
        rating=product.rating,
        reviewCount=product.review_count,
        isDemoData=product.is_demo_data,
        specs=[ProductSpecOut(label=s["label"], value=s["value"]) for s in (product.specs or [])],
        onlineOffers=[
            OnlineOfferOut(
                id=o.id,
                marketplaceId=o.marketplace_id,
                marketplaceName=o.marketplace_name,
                marketplaceType=o.marketplace_type,
                price=o.price,
                originalMrp=o.original_mrp,
                shippingCost=o.shipping_cost,
                totalPrice=o.total_price,
                inStock=o.in_stock,
                deliveryEstimate=o.delivery_estimate,
                sellerNote=o.seller_note,
                url=o.url,
                listingImageUrl=o.listing_image_url or primary_img,
                isDemoData=o.is_demo_data,
                lastUpdatedAt=o.last_updated_at.isoformat(),
            )
            for o in online_sorted
        ],
        intelligence=PriceIntelligenceOut(
            verdict=intel.verdict if intel else "NEUTRAL",
            confidence=intel.confidence if intel else 0.7,
            headline=intel.headline if intel else "Price Analysis",
            summary=intel.summary if intel else "",
            rationale=list(intel.rationale if intel else []),
            metrics=PriceIntelligenceMetricsOut(
                currentLowest=int(metrics_raw.get("currentLowest", product.mrp)),
                avg30d=int(metrics_raw.get("avg30d", product.mrp)),
                avg90d=int(metrics_raw.get("avg90d", product.mrp)),
                allTimeLow=int(metrics_raw.get("allTimeLow", product.mrp)),
                allTimeHigh=int(metrics_raw.get("allTimeHigh", product.mrp)),
                predicted30dLow=int(metrics_raw.get("predicted30dLow", product.mrp)),
                expectedChangePercent=float(metrics_raw.get("expectedChangePercent", 0.0)),
            ),
            history=[
                PriceHistoryPointOut(
                    date=h.recorded_date,
                    minOnlinePrice=h.min_online_price,
                    avgOnlinePrice=h.avg_online_price,
                )
                for h in sorted(product.price_history, key=lambda pt: pt.recorded_date)
            ],
            forecast=list(intel.forecast if intel else []),
        ),
        trendingDropPercent=product.trending_drop_percent,
        featuredComparison=product.featured_comparison,
    )


def _load_products(db: Session, include_history: bool = False) -> list[Product]:
    opts = [
        selectinload(Product.category),
        selectinload(Product.images),
        selectinload(Product.online_offers),
        selectinload(Product.intelligence),
    ]
    if include_history:
        opts.append(selectinload(Product.price_history))
    stmt = select(Product).options(*opts)
    return list(db.scalars(stmt).all())


def list_categories(db: Session) -> list[CategoryInfoOut]:
    rows = db.scalars(select(Category)).all()
    counts_rows = db.execute(
        select(Product.category_slug, func.count(Product.id)).group_by(Product.category_slug)
    ).all()
    counts = {slug: cnt for slug, cnt in counts_rows}
    return [
        CategoryInfoOut(
            slug=r.slug,
            name=r.name,
            description=r.description,
            productCount=counts.get(r.slug, 0),
        )
        for r in rows
    ]


def get_trending_products(db: Session) -> list[ProductSummaryOut]:
    products = _load_products(db)
    trending = [p for p in products if (p.trending_drop_percent or 0) > 0]
    trending.sort(key=lambda p: p.trending_drop_percent or 0, reverse=True)
    return [_to_summary(p) for p in trending[:4]]


def get_featured_comparisons(db: Session) -> list[ProductSummaryOut]:
    products = _load_products(db)
    featured = [p for p in products if p.featured_comparison]
    return [_to_summary(p) for p in featured]


def search_products(
    db: Session,
    q: str | None = None,
    category: str | None = None,
    brand: str | None = None,
    marketplace: str | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    verdict: str = "ALL",
    in_stock: bool = False,
    sort: str = "relevance",
    page: int = 1,
    limit: int = 24,
) -> PaginatedProductsOut:
    products = _load_products(db)
    matched: list[tuple[float, ProductSummaryOut]] = []

    for prod in products:
        rel = _score_product_match(prod, q) if q else 1.0
        if q and rel == 0.0:
            continue
        if category and category != "all" and prod.category_slug != category:
            continue
        if brand and brand != "all" and prod.brand.lower() != brand.lower():
            continue
        if (
            marketplace
            and marketplace != "all"
            and not any(
                o.marketplace_id.lower() == marketplace.lower()
                or o.marketplace_name.lower() == marketplace.lower()
                for o in prod.online_offers
            )
        ):
            continue

        summary = _to_summary(prod)
        if verdict and verdict != "ALL" and summary.verdict != verdict:
            continue
        if min_price is not None and summary.lowestOnlinePrice < min_price:
            continue
        if max_price is not None and summary.lowestOnlinePrice > max_price:
            continue
        if in_stock and not any(o.in_stock for o in prod.online_offers):
            continue

        matched.append((rel, summary))

    scoped_products = [
        p
        for p in products
        if not category or category == "all" or p.category_slug == category
    ]
    available_brands = sorted({p.brand for p in scoped_products})
    available_marketplaces = sorted(
        {o.marketplace_name for p in scoped_products for o in p.online_offers}
    )

    if sort == "price_asc":
        matched.sort(key=lambda x: x[1].lowestOnlinePrice)
    elif sort == "price_desc":
        matched.sort(key=lambda x: x[1].lowestOnlinePrice, reverse=True)
    elif sort == "biggest_drop":
        matched.sort(key=lambda x: x[1].savingsVsMrpPercent, reverse=True)
    elif sort == "confidence_desc":
        matched.sort(key=lambda x: x[1].confidence, reverse=True)
    else:
        matched.sort(key=lambda x: (-x[0], x[1].lowestOnlinePrice))

    total = len(matched)
    start = max(0, (page - 1) * limit)
    items = [m[1] for m in matched[start : start + limit]]

    return PaginatedProductsOut(
        items=items,
        total=total,
        page=page,
        limit=limit,
        availableBrands=available_brands,
        availableMarketplaces=available_marketplaces,
    )


def get_search_suggestions(db: Session, q: str) -> list[SearchSuggestionOut]:
    trimmed = q.strip()
    if not trimmed:
        return []

    products = _load_products(db)
    scored: list[tuple[float, Product]] = []
    for prod in products:
        s = _score_product_match(prod, trimmed)
        if s > 0:
            scored.append((s, prod))
    scored.sort(key=lambda x: -x[0])

    suggestions: list[SearchSuggestionOut] = []
    for _, prod in scored[:5]:
        summary = _to_summary(prod)
        suggestions.append(
            SearchSuggestionOut(
                type="product",
                label=summary.name,
                subtitle=f"{summary.brand} · {summary.categoryLabel} · Lowest on {summary.bestMarketplaceName}",
                slug=summary.slug,
                query=summary.name,
                imageUrl=summary.imageUrl,
                lowestPrice=summary.lowestOnlinePrice,
            )
        )
    return suggestions


def get_product_by_slug(db: Session, slug: str) -> ProductDetailOut | None:
    stmt = (
        select(Product)
        .where(Product.slug == slug)
        .options(
            selectinload(Product.category),
            selectinload(Product.images),
            selectinload(Product.online_offers),
            selectinload(Product.price_history),
            selectinload(Product.intelligence),
        )
    )
    prod = db.scalar(stmt)
    if not prod:
        return None
    return _to_detail(prod)


def get_products_by_slugs(db: Session, slugs: list[str]) -> list[ProductDetailOut]:
    if not slugs:
        return []
    stmt = (
        select(Product)
        .where(Product.slug.in_(slugs))
        .options(
            selectinload(Product.category),
            selectinload(Product.images),
            selectinload(Product.online_offers),
            selectinload(Product.price_history),
            selectinload(Product.intelligence),
        )
    )
    prods = {p.slug: p for p in db.scalars(stmt).all()}
    return [_to_detail(prods[s]) for s in slugs if s in prods]


def get_watchlist(db: Session, client_id: str = "default-local") -> list[WatchlistEntryOut]:
    rows = db.scalars(
        select(WatchlistItem)
        .where(WatchlistItem.client_id == client_id)
        .order_by(WatchlistItem.created_at.desc())
    ).all()
    return [
        WatchlistEntryOut(
            slug=r.product_slug,
            addedAt=r.created_at.isoformat(),
            savedPrice=r.saved_price,
            targetPrice=r.target_price,
        )
        for r in rows
    ]


def upsert_watchlist(
    db: Session, slug: str, saved_price: int, target_price: int | None, client_id: str = "default-local"
) -> WatchlistEntryOut | None:
    prod = db.scalar(select(Product).where(Product.slug == slug))
    if not prod:
        return None
    existing = db.scalar(
        select(WatchlistItem).where(
            WatchlistItem.client_id == client_id, WatchlistItem.product_slug == slug
        )
    )
    if existing:
        existing.saved_price = saved_price
        if target_price is not None:
            existing.target_price = target_price
        db.commit()
        db.refresh(existing)
        row = existing
    else:
        row = WatchlistItem(
            client_id=client_id,
            product_slug=slug,
            saved_price=saved_price,
            target_price=target_price,
        )
        db.add(row)
        db.commit()
        db.refresh(row)

    return WatchlistEntryOut(
        slug=row.product_slug,
        addedAt=row.created_at.isoformat(),
        savedPrice=row.saved_price,
        targetPrice=row.target_price,
    )


def delete_watchlist(db: Session, slug: str, client_id: str = "default-local") -> bool:
    existing = db.scalar(
        select(WatchlistItem).where(
            WatchlistItem.client_id == client_id, WatchlistItem.product_slug == slug
        )
    )
    if not existing:
        return False
    db.delete(existing)
    db.commit()
    return True


def match_extension_product(
    db: Session, url: str, page_title: str | None = None
) -> ExtensionMatchResponse:
    """Matches an active browser marketplace tab URL/title against PostgreSQL products."""
    parsed = urlparse(url if "://" in url else f"https://{url}")
    domain = parsed.netloc.lower().replace("www.", "")
    marketplace_map = {
        "amazon.in": "Amazon.in",
        "flipkart.com": "Flipkart",
        "myntra.com": "Myntra",
        "meesho.com": "Meesho",
        "croma.com": "Croma",
        "reliancedigital.in": "Reliance Digital",
        "tatacliq.com": "Tata CLiQ",
        "vijaysales.com": "Vijay Sales",
    }
    detected_marketplace = next((name for dom, name in marketplace_map.items() if dom in domain), None)

    products = _load_products(db, include_history=True)
    combined_query = f"{url} {page_title or ''}".strip()

    best_score = 0.0
    best_prod: Product | None = None
    for prod in products:
        score = _score_product_match(prod, combined_query)
        if score > best_score:
            best_score = score
            best_prod = prod

    if not best_prod or best_score < 0.35:
        return ExtensionMatchResponse(
            matched=False,
            detectedMarketplace=detected_marketplace,
            message="No exact match found in the Shopwell catalog for this page yet. Try searching by model name in Shopwell.",
        )

    detail = _to_detail(best_prod)
    summary = _to_summary(best_prod)
    return ExtensionMatchResponse(
        matched=True,
        detectedMarketplace=detected_marketplace,
        product=detail,
        summary=summary,
        message=f"Matched {detail.name} across {summary.onlineOfferCount} online marketplaces.",
    )


def _to_order_intent_out(intent: OrderIntent, product_name: str) -> OrderIntentOut:
    return OrderIntentOut(
        id=intent.id,
        clientId=intent.client_id,
        productSlug=intent.product_slug,
        productName=product_name,
        offerId=intent.offer_id,
        marketplaceId=intent.marketplace_id,
        marketplaceName=intent.marketplace_name,
        quotedPrice=intent.quoted_price,
        quantity=intent.quantity,
        status=intent.status,
        agentRationale=intent.agent_rationale,
        merchantUrl=intent.merchant_url,
        confirmedAt=intent.confirmed_at.isoformat() if intent.confirmed_at else None,
        createdAt=intent.created_at.isoformat(),
    )


def create_order_intent(
    db: Session,
    product_slug: str,
    offer_id: str | None = None,
    quantity: int = 1,
    client_id: str = "default-local",
    agent_rationale: str | None = None,
) -> OrderIntentOut | None:
    """Prepares a safe HITL purchase draft anchored to the verified best or selected online offer."""
    prod = db.scalar(
        select(Product)
        .where(Product.slug == product_slug)
        .options(selectinload(Product.online_offers))
    )
    if not prod or not prod.online_offers:
        return None

    in_stock_offers = sorted(
        [o for o in prod.online_offers if o.in_stock], key=lambda o: o.total_price
    )
    selected: OnlineOffer | None = None
    if offer_id:
        selected = next((o for o in prod.online_offers if o.id == offer_id), None)
    if not selected:
        selected = in_stock_offers[0] if in_stock_offers else prod.online_offers[0]

    rationale = agent_rationale or (
        f"Selected {selected.marketplace_name} at ₹{selected.total_price:,} "
        f"({selected.delivery_estimate}). Awaiting explicit human confirmation before checkout handoff."
    )
    intent = OrderIntent(
        id=f"oi-{uuid4().hex[:12]}",
        client_id=client_id,
        product_slug=prod.slug,
        offer_id=selected.id,
        marketplace_id=selected.marketplace_id,
        marketplace_name=selected.marketplace_name,
        quoted_price=selected.total_price,
        quantity=quantity,
        status="pending_confirmation",
        agent_rationale=rationale,
        merchant_url=selected.url,
    )
    db.add(intent)
    db.commit()
    db.refresh(intent)
    return _to_order_intent_out(intent, prod.name)


def list_order_intents(db: Session, client_id: str = "default-local") -> list[OrderIntentOut]:
    rows = db.execute(
        select(OrderIntent, Product.name)
        .join(Product, OrderIntent.product_slug == Product.slug)
        .where(OrderIntent.client_id == client_id)
        .order_by(OrderIntent.created_at.desc())
    ).all()
    return [_to_order_intent_out(intent, prod_name) for intent, prod_name in rows]


def transition_order_intent(
    db: Session, intent_id: str, new_status: str, client_id: str = "default-local"
) -> OrderIntentOut | None:
    row = db.execute(
        select(OrderIntent, Product.name)
        .join(Product, OrderIntent.product_slug == Product.slug)
        .where(OrderIntent.id == intent_id, OrderIntent.client_id == client_id)
    ).first()
    if not row:
        return None
    intent, prod_name = row
    intent.status = new_status
    if new_status == "confirmed_handoff":
        intent.confirmed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(intent)
    return _to_order_intent_out(intent, prod_name)


async def register_product_image(
    db: Session, slug: str, payload: ProductImageRegisterIn
) -> tuple[ProductImageOut | None, str | None]:
    """
    Validates, deduplicates (SHA-256), and persists a verified external product image URL
    into PostgreSQL product_images without storing binary blobs.
    """
    prod = db.scalar(select(Product).where(Product.slug == slug).options(selectinload(Product.images)))
    if not prod:
        return None, "Product not found"

    clean_url = payload.imageUrl.strip()
    if not is_safe_public_image_url(clean_url):
        return None, "Image URL must be a valid public HTTP/HTTPS address"

    if payload.verifyRemote:
        ok, err = await check_remote_image_reachable(clean_url)
        if not ok:
            return None, f"Remote image verification failed: {err}"

    source_hash = compute_source_hash(clean_url)
    existing = next((img for img in prod.images if img.source_hash == source_hash), None)
    if existing:
        existing.status = "active"
        existing.last_verified_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(existing)
        return _to_image_out(existing), None

    cdn_url = (
        build_cloudinary_fetch_url(clean_url)
        if payload.licenseMode == "cdn_mirrored"
        else None
    )

    if payload.isPrimary:
        for img in prod.images:
            img.is_primary = False
        prod.primary_image_url = cdn_url or clean_url

    next_order = (max((img.display_order for img in prod.images), default=-1) + 1)
    if payload.isPrimary:
        next_order = 0
        for idx, img in enumerate(sorted(prod.images, key=lambda i: i.display_order), start=1):
            img.display_order = idx

    record = ProductImage(
        id=f"{prod.id}-img-{uuid4().hex[:8]}",
        product_id=prod.id,
        marketplace_id=payload.marketplaceId,
        marketplace_name=payload.marketplaceName,
        image_url=clean_url,
        cdn_url=cdn_url,
        alt_text=payload.altText.strip(),
        source_type=payload.sourceType,
        source_provider=payload.sourceProvider.strip(),
        license_mode=payload.licenseMode,
        source_hash=source_hash,
        status="active",
        is_primary=payload.isPrimary,
        display_order=next_order,
        last_verified_at=datetime.now(timezone.utc),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _to_image_out(record), None


async def verify_stored_images(db: Session) -> ImageHealthReportOut:
    """Runs HEAD reachability checks across external stored image URLs and marks broken links."""
    all_images = db.scalars(select(ProductImage)).all()
    checked = 0
    active = 0
    broken = 0
    skipped_local = 0
    now = datetime.now(timezone.utc)

    for img in all_images:
        if not img.image_url.startswith(("http://", "https://")):
            skipped_local += 1
            continue
        checked += 1
        ok, _ = await check_remote_image_reachable(img.image_url)
        img.status = "active" if ok else "broken"
        img.last_verified_at = now
        if ok:
            active += 1
        else:
            broken += 1

    db.commit()
    return ImageHealthReportOut(
        checked=checked,
        active=active,
        broken=broken,
        skippedLocal=skipped_local,
    )
