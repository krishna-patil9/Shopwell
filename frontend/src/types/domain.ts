export type CategorySlug =
  | 'laptops'
  | 'smartphones'
  | 'audio'
  | 'monitors'
  | 'wearables'
  | 'footwear'

export type VerdictType = 'BUY_NOW' | 'WAIT' | 'NEUTRAL'

export type ChannelFilter = 'all' | 'online' | 'nearby'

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

export interface LocationArea {
  id: string
  city: string
  locality: string
  pincode: string
  state: string
}

export interface OnlineOffer {
  id: string
  marketplaceId: string
  marketplaceName: string
  marketplaceType: 'marketplace' | 'retail_chain_online'
  price: number
  originalMrp: number
  shippingCost: number
  totalPrice: number
  inStock: boolean
  deliveryEstimate: string
  sellerNote: string
  url: string
  lastUpdatedAt: string
}

export interface PhysicalStoreOffer {
  id: string
  storeId: string
  storeName: string
  storeType: 'chain' | 'independent'
  cityId: string
  city: string
  locality: string
  pincode: string
  address: string
  distanceKm: number
  inStorePrice: number
  originalMrp: number
  pickupAvailable: boolean
  stockStatus: 'in_stock' | 'limited' | 'call_to_confirm'
  openHours: string
  phone: string
  highlights: string[]
  lastVerifiedAt: string
}

export interface PriceHistoryPoint {
  date: string
  minOnlinePrice: number
  avgOnlinePrice: number
  minOfflinePrice: number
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
  mrp: number
  specs: ProductSpec[]
  onlineOffers: OnlineOffer[]
  physicalOffers: PhysicalStoreOffer[]
  intelligence: PriceIntelligence
  trendingDropPercent?: number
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
  mrp: number
  lowestOnlinePrice: number | null
  lowestNearbyPrice: number | null
  overallLowestPrice: number
  bestChannel: 'online' | 'nearby'
  bestSourceName: string
  onlineOfferCount: number
  nearbyStoreCount: number
  savingsVsMrpPercent: number
  verdict: VerdictType
  confidence: number
  expectedChangePercent: number
  trendingDropPercent?: number
  specs: ProductSpec[]
}

export interface SearchParams {
  q?: string
  category?: string
  brand?: string
  minPrice?: number
  maxPrice?: number
  channel?: ChannelFilter
  verdict?: VerdictType | 'ALL'
  inStockOnly?: boolean
  sort?: SortOption
  cityId?: string
  page?: number
  limit?: number
}

export interface PaginatedProductsResponse {
  items: ProductSummary[]
  total: number
  page: number
  limit: number
  availableBrands: string[]
}

export interface NearbyStoreDirectoryItem {
  storeId: string
  storeName: string
  storeType: 'chain' | 'independent'
  cityId: string
  city: string
  locality: string
  pincode: string
  address: string
  distanceKm: number
  openHours: string
  phone: string
  highlights: string[]
  trackedProductCount: number
  lowestTrackedPrice: number
  sampleProducts: {
    slug: string
    name: string
    inStorePrice: number
    stockStatus: 'in_stock' | 'limited' | 'call_to_confirm'
  }[]
}
