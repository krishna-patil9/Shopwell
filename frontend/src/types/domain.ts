export type CategorySlug =
  | 'laptops'
  | 'smartphones'
  | 'audio'
  | 'monitors'
  | 'wearables'
  | 'footwear'

export type VerdictType = 'BUY_NOW' | 'WAIT' | 'NEUTRAL'

export type SortOption =
  | 'relevance'
  | 'price_asc'
  | 'price_desc'
  | 'biggest_drop'
  | 'confidence_desc'

export type TimeRange = '30d' | '90d' | '6m' | '1y'

export interface CategoryInfo {
  slug: CategorySlug
  name: string
  description: string
  productCount: number
}

export interface ProductImageAsset {
  id: string
  imageUrl: string
  altText: string
  marketplaceId?: string | null
  marketplaceName?: string | null
  sourceType: string
  sourceProvider: string
  isPrimary: boolean
  displayOrder: number
}

export interface OnlineOffer {
  id: string
  marketplaceId: string
  marketplaceName: string
  price: number
  originalMrp: number
  shippingCost: number
  totalPrice: number
  inStock: boolean
  deliveryEstimate: string
  sellerNote: string
  url: string
  listingImageUrl?: string | null
  lastUpdatedAt: string
}

export interface PriceHistoryPoint {
  date: string
  minOnlinePrice: number
  avgOnlinePrice: number
}

export interface PriceForecastPoint {
  date: string
  predictedPrice: number
  lowerBound: number
  upperBound: number
}

export interface PriceIntelligenceMetrics {
  currentLowest: number
  avg30d: number
  avg90d: number
  allTimeLow: number
  allTimeHigh: number
  predicted30dLow: number
  expectedChangePercent: number
}

export interface PriceIntelligence {
  verdict: VerdictType
  confidence: number
  headline: string
  summary: string
  rationale: string[]
  metrics: PriceIntelligenceMetrics
  history: PriceHistoryPoint[]
  forecast: PriceForecastPoint[]
}

export interface ProductSpec {
  label: string
  value: string
}

export interface Product {
  id: string
  slug: string
  name: string
  brand: string
  category: CategorySlug
  categoryLabel: string
  shortDescription: string
  imageUrl: string
  images?: ProductImageAsset[]
  mrp: number
  rating?: number | null
  reviewCount?: number | null
  specs: ProductSpec[]
  onlineOffers: OnlineOffer[]
  intelligence: PriceIntelligence
  trendingDropPercent?: number | null
  featuredComparison?: boolean
}

export interface ProductSummary {
  id: string
  slug: string
  name: string
  brand: string
  category: CategorySlug
  categoryLabel: string
  shortDescription: string
  imageUrl: string
  images?: ProductImageAsset[]
  mrp: number
  rating?: number | null
  reviewCount?: number | null
  lowestOnlinePrice: number
  bestMarketplaceId: string
  bestMarketplaceName: string
  onlineOfferCount: number
  savingsVsMrpPercent: number
  verdict: VerdictType
  confidence: number
  expectedChangePercent: number
  trendingDropPercent?: number | null
  specs: ProductSpec[]
}

export interface SearchParams {
  q?: string
  category?: string
  brand?: string
  marketplace?: string
  minPrice?: number
  maxPrice?: number
  verdict?: VerdictType | 'ALL'
  inStockOnly?: boolean
  sort?: SortOption
  page?: number
  limit?: number
}

export interface PaginatedProductsResponse {
  items: ProductSummary[]
  total: number
  page: number
  limit: number
  availableBrands: string[]
  availableMarketplaces: string[]
}

export interface SearchSuggestion {
  type: 'product' | 'brand' | 'category'
  label: string
  subtitle: string
  slug?: string | null
  query: string
  imageUrl?: string | null
  lowestPrice?: number | null
}

export interface CopilotComparisonRow {
  slug: string
  name: string
  bestMarketplace: string
  lowestPrice: number
  avg90d: number
  verdict: VerdictType
}

export interface CopilotConfirmationAction {
  type: 'watchlist_alert' | 'merchant_handoff' | 'order_intent'
  label: string
  description: string
  productSlug: string
  offerId?: string | null
  suggestedTargetPrice?: number | null
  merchantUrl?: string | null
  merchantName?: string | null
}

export interface OrderIntentCreateInput {
  productSlug: string
  offerId?: string
  quantity?: number
  clientId?: string
  agentRationale?: string
}

export interface OrderIntent {
  id: string
  clientId: string
  productSlug: string
  productName: string
  offerId: string
  marketplaceId: string
  marketplaceName: string
  quotedPrice: number
  quantity: number
  status: 'pending_confirmation' | 'confirmed_handoff' | 'cancelled'
  agentRationale: string
  merchantUrl: string
  confirmedAt?: string | null
  createdAt: string
}

export interface CopilotChatRequest {
  message: string
  productSlug?: string
  history?: { role: string; content: string }[]
}

export interface CopilotChatResponse {
  reply: string
  activitySteps: string[]
  products: ProductSummary[]
  comparisonRows: CopilotComparisonRow[]
  confirmationAction?: CopilotConfirmationAction | null
}

export interface ExtensionMatchResponse {
  matched: boolean
  detectedMarketplace?: string | null
  product?: Product | null
  summary?: ProductSummary | null
  message: string
}
