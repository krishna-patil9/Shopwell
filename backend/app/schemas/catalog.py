from pydantic import BaseModel, Field


class CategoryInfoOut(BaseModel):
    slug: str
    name: str
    description: str
    productCount: int


class ProductSpecOut(BaseModel):
    label: str
    value: str


class ProductImageOut(BaseModel):
    id: str
    imageUrl: str
    cdnUrl: str | None = None
    altText: str
    marketplaceId: str | None = None
    marketplaceName: str | None = None
    sourceType: str
    sourceProvider: str
    licenseMode: str = "local_demo"
    status: str = "active"
    isPrimary: bool
    displayOrder: int
    width: int | None = None
    height: int | None = None


class OnlineOfferOut(BaseModel):
    id: str
    marketplaceId: str
    marketplaceName: str
    marketplaceType: str
    price: int
    originalMrp: int
    shippingCost: int
    totalPrice: int
    inStock: bool
    deliveryEstimate: str
    sellerNote: str
    url: str
    listingImageUrl: str | None = None
    isDemoData: bool = True
    lastUpdatedAt: str


class PriceHistoryPointOut(BaseModel):
    date: str
    minOnlinePrice: int
    avgOnlinePrice: int


class PriceForecastPointOut(BaseModel):
    date: str
    predictedPrice: int
    lowerBound: int
    upperBound: int


class PriceIntelligenceMetricsOut(BaseModel):
    currentLowest: int
    avg30d: int
    avg90d: int
    allTimeLow: int
    allTimeHigh: int
    predicted30dLow: int
    expectedChangePercent: float


class PriceIntelligenceOut(BaseModel):
    verdict: str
    confidence: float
    headline: str
    summary: str
    rationale: list[str]
    metrics: PriceIntelligenceMetricsOut
    history: list[PriceHistoryPointOut]
    forecast: list[PriceForecastPointOut]


class ProductDetailOut(BaseModel):
    id: str
    slug: str
    name: str
    brand: str
    category: str
    categoryLabel: str
    shortDescription: str
    imageUrl: str
    images: list[ProductImageOut] = Field(default_factory=list)
    mrp: int
    rating: float | None = None
    reviewCount: int | None = None
    isDemoData: bool = True
    specs: list[ProductSpecOut]
    onlineOffers: list[OnlineOfferOut]
    intelligence: PriceIntelligenceOut
    trendingDropPercent: int | None = None
    featuredComparison: bool = False


class ProductSummaryOut(BaseModel):
    id: str
    slug: str
    name: str
    brand: str
    category: str
    categoryLabel: str
    shortDescription: str
    imageUrl: str
    images: list[ProductImageOut] = Field(default_factory=list)
    mrp: int
    rating: float | None = None
    reviewCount: int | None = None
    isDemoData: bool = True
    lowestOnlinePrice: int
    bestMarketplaceId: str
    bestMarketplaceName: str
    onlineOfferCount: int
    savingsVsMrpPercent: int
    verdict: str
    confidence: float
    expectedChangePercent: float
    trendingDropPercent: int | None = None
    specs: list[ProductSpecOut]


class PaginatedProductsOut(BaseModel):
    items: list[ProductSummaryOut]
    total: int
    page: int
    limit: int
    availableBrands: list[str]
    availableMarketplaces: list[str]


class SearchSuggestionOut(BaseModel):
    type: str  # 'product' | 'brand' | 'category'
    label: str
    subtitle: str
    slug: str | None = None
    query: str
    imageUrl: str | None = None
    lowestPrice: int | None = None


class WatchlistEntryOut(BaseModel):
    slug: str
    addedAt: str
    savedPrice: int
    targetPrice: int | None = None


class WatchlistUpsertIn(BaseModel):
    slug: str
    savedPrice: int = Field(gt=0)
    targetPrice: int | None = Field(default=None, gt=0)
    clientId: str = "default-local"


class CopilotMessageIn(BaseModel):
    role: str
    content: str


class CopilotChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1200)
    productSlug: str | None = None
    history: list[CopilotMessageIn] = Field(default_factory=list)


class CopilotComparisonRowOut(BaseModel):
    slug: str
    name: str
    bestMarketplace: str
    lowestPrice: int
    avg90d: int
    verdict: str


class CopilotConfirmationActionOut(BaseModel):
    type: str  # 'watchlist_alert' | 'merchant_handoff' | 'order_intent'
    label: str
    description: str
    productSlug: str
    offerId: str | None = None
    suggestedTargetPrice: int | None = None
    merchantUrl: str | None = None
    merchantName: str | None = None


class CopilotChatResponse(BaseModel):
    reply: str
    usedGemini: bool
    activitySteps: list[str]
    products: list[ProductSummaryOut]
    comparisonRows: list[CopilotComparisonRowOut] = Field(default_factory=list)
    confirmationAction: CopilotConfirmationActionOut | None = None


class ExtensionMatchRequest(BaseModel):
    url: str
    pageTitle: str | None = None


class ExtensionMatchResponse(BaseModel):
    matched: bool
    detectedMarketplace: str | None = None
    product: ProductDetailOut | None = None
    summary: ProductSummaryOut | None = None
    message: str


class OrderIntentCreateIn(BaseModel):
    productSlug: str
    offerId: str | None = None
    quantity: int = Field(default=1, ge=1, le=5)
    clientId: str = "default-local"
    agentRationale: str | None = None


class OrderIntentOut(BaseModel):
    id: str
    clientId: str
    productSlug: str
    productName: str
    offerId: str
    marketplaceId: str
    marketplaceName: str
    quotedPrice: int
    quantity: int
    status: str  # 'pending_confirmation' | 'confirmed_handoff' | 'cancelled'
    agentRationale: str
    merchantUrl: str
    confirmedAt: str | None = None
    createdAt: str


class ProductImageRegisterIn(BaseModel):
    imageUrl: str = Field(min_length=8, max_length=2000)
    altText: str = Field(min_length=2, max_length=255)
    sourceType: str = "brand_media"  # 'official_api' | 'affiliate_feed' | 'open_catalog' | 'brand_media'
    sourceProvider: str = "Verified Brand Media"
    licenseMode: str = "external_direct"  # 'external_direct' | 'cdn_mirrored'
    marketplaceId: str | None = None
    marketplaceName: str | None = None
    isPrimary: bool = False
    verifyRemote: bool = True


class ImageHealthReportOut(BaseModel):
    checked: int
    active: int
    broken: int
    skippedLocal: int


class ImageProviderStatusOut(BaseModel):
    amazon_paapi: bool
    flipkart_affiliate: bool
    open_icecat: bool
    cloudinary_cdn: bool
    demo_studio: bool
    totalStoredImages: int
