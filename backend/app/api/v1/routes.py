from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.catalog import ProductImage
from app.schemas.catalog import (
    CategoryInfoOut,
    CopilotChatRequest,
    CopilotChatResponse,
    ExtensionMatchRequest,
    ExtensionMatchResponse,
    ImageHealthReportOut,
    ImageProviderStatusOut,
    OrderIntentCreateIn,
    OrderIntentOut,
    PaginatedProductsOut,
    ProductDetailOut,
    ProductImageOut,
    ProductImageRegisterIn,
    ProductSummaryOut,
    SearchSuggestionOut,
    WatchlistEntryOut,
    WatchlistUpsertIn,
)
from app.services import catalog_service, copilot_service
from app.services.image_acquisition import get_image_provider_status

router = APIRouter(prefix="/api/v1", tags=["Shopwell API v1"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/categories", response_model=list[CategoryInfoOut])
def list_categories(db: Session = Depends(get_db)):
    return catalog_service.list_categories(db)


@router.get("/products/trending", response_model=list[ProductSummaryOut])
def trending_products(db: Session = Depends(get_db)):
    return catalog_service.get_trending_products(db)


@router.get("/products/featured", response_model=list[ProductSummaryOut])
def featured_products(db: Session = Depends(get_db)):
    return catalog_service.get_featured_comparisons(db)


@router.get("/products/suggestions", response_model=list[SearchSuggestionOut])
def search_suggestions(
    q: str = Query(default="", max_length=300),
    db: Session = Depends(get_db),
):
    return catalog_service.get_search_suggestions(db, q=q)


@router.get("/products/compare", response_model=list[ProductDetailOut])
def compare_products(
    slugs: str = Query(default=""),
    db: Session = Depends(get_db),
):
    slug_list = [s.strip() for s in slugs.split(",") if s.strip()][:3]
    return catalog_service.get_products_by_slugs(db, slug_list)


@router.get("/products", response_model=PaginatedProductsOut)
def search_products(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    brand: str | None = Query(default=None),
    marketplace: str | None = Query(default=None),
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    verdict: str = Query(default="ALL"),
    in_stock: bool = Query(default=False),
    sort: str = Query(default="relevance"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=24, ge=1, le=50),
    db: Session = Depends(get_db),
):
    return catalog_service.search_products(
        db,
        q=q,
        category=category,
        brand=brand,
        marketplace=marketplace,
        min_price=min_price,
        max_price=max_price,
        verdict=verdict,
        in_stock=in_stock,
        sort=sort,
        page=page,
        limit=limit,
    )


@router.get("/products/{slug}", response_model=ProductDetailOut)
def product_detail(
    slug: str,
    db: Session = Depends(get_db),
):
    product = catalog_service.get_product_by_slug(db, slug=slug)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.get("/watchlist", response_model=list[WatchlistEntryOut])
def get_watchlist(
    client_id: str = Query(default="default-local"),
    db: Session = Depends(get_db),
):
    return catalog_service.get_watchlist(db, client_id=client_id)


@router.post("/watchlist", response_model=WatchlistEntryOut)
def upsert_watchlist(payload: WatchlistUpsertIn, db: Session = Depends(get_db)):
    entry = catalog_service.upsert_watchlist(
        db,
        slug=payload.slug,
        saved_price=payload.savedPrice,
        target_price=payload.targetPrice,
        client_id=payload.clientId,
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Product not found")
    return entry


@router.delete("/watchlist/{slug}")
def remove_watchlist(
    slug: str,
    client_id: str = Query(default="default-local"),
    db: Session = Depends(get_db),
):
    deleted = catalog_service.delete_watchlist(db, slug=slug, client_id=client_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Watchlist item not found")
    return {"deleted": True, "slug": slug}


@router.post("/copilot/chat", response_model=CopilotChatResponse)
async def copilot_chat(payload: CopilotChatRequest, db: Session = Depends(get_db)):
    return await copilot_service.handle_copilot_chat(db, payload)


@router.post("/extension/match", response_model=ExtensionMatchResponse)
def extension_match(payload: ExtensionMatchRequest, db: Session = Depends(get_db)):
    return catalog_service.match_extension_product(
        db, url=payload.url, page_title=payload.pageTitle
    )


@router.get("/order-intents", response_model=list[OrderIntentOut])
def list_order_intents(
    client_id: str = Query(default="default-local"),
    db: Session = Depends(get_db),
):
    return catalog_service.list_order_intents(db, client_id=client_id)


@router.post("/order-intents", response_model=OrderIntentOut)
def create_order_intent(payload: OrderIntentCreateIn, db: Session = Depends(get_db)):
    created = catalog_service.create_order_intent(
        db,
        product_slug=payload.productSlug,
        offer_id=payload.offerId,
        quantity=payload.quantity,
        client_id=payload.clientId,
        agent_rationale=payload.agentRationale,
    )
    if not created:
        raise HTTPException(status_code=404, detail="Product or offer not found")
    return created


@router.post("/order-intents/{intent_id}/confirm", response_model=OrderIntentOut)
def confirm_order_intent(
    intent_id: str,
    client_id: str = Query(default="default-local"),
    db: Session = Depends(get_db),
):
    updated = catalog_service.transition_order_intent(
        db, intent_id=intent_id, new_status="confirmed_handoff", client_id=client_id
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Order intent not found")
    return updated


@router.post("/order-intents/{intent_id}/cancel", response_model=OrderIntentOut)
def cancel_order_intent(
    intent_id: str,
    client_id: str = Query(default="default-local"),
    db: Session = Depends(get_db),
):
    updated = catalog_service.transition_order_intent(
        db, intent_id=intent_id, new_status="cancelled", client_id=client_id
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Order intent not found")
    return updated


@router.get("/images/providers", response_model=ImageProviderStatusOut)
def image_providers_status(db: Session = Depends(get_db)):
    status = get_image_provider_status()
    total_images = db.scalar(select(func.count(ProductImage.id))) or 0
    return ImageProviderStatusOut(**status, totalStoredImages=total_images)


@router.post("/products/{slug}/images", response_model=ProductImageOut)
async def register_product_image(
    slug: str,
    payload: ProductImageRegisterIn,
    db: Session = Depends(get_db),
):
    created, error = await catalog_service.register_product_image(db, slug=slug, payload=payload)
    if error == "Product not found":
        raise HTTPException(status_code=404, detail=error)
    if error or not created:
        raise HTTPException(status_code=422, detail=error or "Unable to register image")
    return created


@router.post("/images/verify", response_model=ImageHealthReportOut)
async def verify_stored_images(db: Session = Depends(get_db)):
    return await catalog_service.verify_stored_images(db)
