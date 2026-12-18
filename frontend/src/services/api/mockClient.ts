import { CATEGORIES, DEMO_LOCATIONS, MOCK_PRODUCTS } from '@/mocks/data'
import type {
  CategoryInfo,
  LocationArea,
  NearbyStoreDirectoryItem,
  PaginatedProductsResponse,
  Product,
  ProductSummary,
  SearchParams,
} from '@/types/domain'
import type { ShopwellApiClient } from './types'
import { calculateDiscountPercent } from '@/utils/format'

const MOCK_LATENCY_MS = 180

function delay(ms = MOCK_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Projects a canonical product into a neutral summary sorted strictly by lowest price for the active city. */
export function toProductSummary(product: Product, cityId: string): ProductSummary {
  const inStockOnline = product.onlineOffers
    .filter((offer) => offer.inStock)
    .slice()
    .sort((a, b) => a.totalPrice - b.totalPrice)

  const allOnlineSorted = product.onlineOffers
    .slice()
    .sort((a, b) => a.totalPrice - b.totalPrice)

  const cityPhysical = product.physicalOffers
    .filter((offer) => offer.cityId === cityId)
    .slice()
    .sort((a, b) => a.inStorePrice - b.inStorePrice)

  const bestOnline = inStockOnline[0] ?? allOnlineSorted[0] ?? null
  const bestPhysical = cityPhysical[0] ?? null

  const lowestOnlinePrice = bestOnline ? bestOnline.totalPrice : null
  const lowestNearbyPrice = bestPhysical ? bestPhysical.inStorePrice : null

  let overallLowestPrice = product.mrp
  let bestChannel: 'online' | 'nearby' = 'online'
  let bestSourceName = bestOnline?.marketplaceName ?? 'N/A'

  if (lowestOnlinePrice !== null && lowestNearbyPrice !== null) {
    if (lowestNearbyPrice < lowestOnlinePrice) {
      overallLowestPrice = lowestNearbyPrice
      bestChannel = 'nearby'
      bestSourceName = bestPhysical!.storeName
    } else {
      overallLowestPrice = lowestOnlinePrice
      bestChannel = 'online'
      bestSourceName = bestOnline!.marketplaceName
    }
  } else if (lowestOnlinePrice !== null) {
    overallLowestPrice = lowestOnlinePrice
  } else if (lowestNearbyPrice !== null) {
    overallLowestPrice = lowestNearbyPrice
    bestChannel = 'nearby'
    bestSourceName = bestPhysical!.storeName
  }

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category,
    categoryLabel: product.categoryLabel,
    shortDescription: product.shortDescription,
    imageUrl: product.imageUrl,
    mrp: product.mrp,
    lowestOnlinePrice,
    lowestNearbyPrice,
    overallLowestPrice,
    bestChannel,
    bestSourceName,
    onlineOfferCount: product.onlineOffers.length,
    nearbyStoreCount: cityPhysical.length,
    savingsVsMrpPercent: calculateDiscountPercent(product.mrp, overallLowestPrice),
    verdict: product.intelligence.verdict,
    confidence: product.intelligence.confidence,
    expectedChangePercent: product.intelligence.metrics.expectedChangePercent,
    trendingDropPercent: product.trendingDropPercent,
    specs: product.specs,
  }
}

function scoreQueryMatch(product: Product, query: string): number {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return 1

  const haystack = `${product.name} ${product.brand} ${product.categoryLabel} ${product.shortDescription} ${product.specs.map((s) => `${s.label} ${s.value}`).join(' ')}`.toLowerCase()

  let matched = 0
  for (const token of tokens) {
    if (haystack.includes(token)) matched += 1
  }
  if (matched === 0) return 0
  // Exact name boost without favoring any brand/retailer
  const nameBoost = product.name.toLowerCase().includes(query.toLowerCase().trim()) ? 2 : 0
  return matched / tokens.length + nameBoost
}

export const mockClient: ShopwellApiClient = {
  async getLocations(): Promise<LocationArea[]> {
    await delay(60)
    return DEMO_LOCATIONS
  },

  async getCategories(): Promise<CategoryInfo[]> {
    await delay(60)
    return CATEGORIES
  },

  async getTrendingProducts(cityId: string): Promise<ProductSummary[]> {
    await delay()
    return MOCK_PRODUCTS.filter((p) => (p.trendingDropPercent ?? 0) > 0)
      .sort((a, b) => (b.trendingDropPercent ?? 0) - (a.trendingDropPercent ?? 0))
      .slice(0, 4)
      .map((p) => toProductSummary(p, cityId))
  },

  async getFeaturedComparisons(cityId: string): Promise<ProductSummary[]> {
    await delay()
    return MOCK_PRODUCTS.filter((p) => p.featuredComparison)
      .map((p) => toProductSummary(p, cityId))
  },

  async searchProducts(params: SearchParams): Promise<PaginatedProductsResponse> {
    await delay()
    const cityId = params.cityId ?? 'blr'
    const page = params.page ?? 1
    const limit = params.limit ?? 12

    const matchedWithScores = MOCK_PRODUCTS.map((product) => ({
      product,
      summary: toProductSummary(product, cityId),
      relevance: params.q ? scoreQueryMatch(product, params.q) : 1,
    })).filter(({ relevance, product, summary }) => {
      if (params.q && relevance === 0) return false
      if (params.category && params.category !== 'all' && product.category !== params.category) return false
      if (params.brand && params.brand !== 'all' && product.brand.toLowerCase() !== params.brand.toLowerCase()) {
        return false
      }
      if (params.verdict && params.verdict !== 'ALL' && summary.verdict !== params.verdict) return false
      if (params.minPrice !== undefined && summary.overallLowestPrice < params.minPrice) return false
      if (params.maxPrice !== undefined && summary.overallLowestPrice > params.maxPrice) return false
      if (params.channel === 'online' && summary.lowestOnlinePrice === null) return false
      if (params.channel === 'nearby' && summary.nearbyStoreCount === 0) return false
      if (params.inStockOnly) {
        const hasOnlineStock = product.onlineOffers.some((o) => o.inStock)
        const hasLocalStock = product.physicalOffers.some(
          (o) => o.cityId === cityId && o.stockStatus !== 'call_to_confirm',
        )
        if (!hasOnlineStock && !hasLocalStock) return false
      }
      return true
    })

    const availableBrands = Array.from(
      new Set(
        MOCK_PRODUCTS.filter((p) => !params.category || params.category === 'all' || p.category === params.category).map(
          (p) => p.brand,
        ),
      ),
    ).sort()

    const sort = params.sort ?? 'relevance'
    matchedWithScores.sort((a, b) => {
      switch (sort) {
        case 'price_asc':
          return a.summary.overallLowestPrice - b.summary.overallLowestPrice
        case 'price_desc':
          return b.summary.overallLowestPrice - a.summary.overallLowestPrice
        case 'biggest_drop':
          return b.summary.savingsVsMrpPercent - a.summary.savingsVsMrpPercent
        case 'confidence_desc':
          return b.summary.confidence - a.summary.confidence
        case 'relevance':
        default:
          if (b.relevance !== a.relevance) return b.relevance - a.relevance
          return a.summary.overallLowestPrice - b.summary.overallLowestPrice
      }
    })

    const total = matchedWithScores.length
    const start = (page - 1) * limit
    const items = matchedWithScores.slice(start, start + limit).map((m) => m.summary)

    return {
      items,
      total,
      page,
      limit,
      availableBrands,
    }
  },

  async getProductBySlug(slug: string, cityId: string): Promise<Product | null> {
    await delay()
    const found = MOCK_PRODUCTS.find((p) => p.slug === slug)
    if (!found) return null

    // Neutral ranking: strictly sort online offers by totalPrice ascending, and local stores by price then distance
    return {
      ...found,
      onlineOffers: found.onlineOffers.slice().sort((a, b) => a.totalPrice - b.totalPrice),
      physicalOffers: found.physicalOffers
        .filter((o) => o.cityId === cityId)
        .slice()
        .sort((a, b) => a.inStorePrice - b.inStorePrice || a.distanceKm - b.distanceKm),
    }
  },

  async getProductsBySlugs(slugs: string[], cityId: string): Promise<Product[]> {
    await delay(120)
    const results: Product[] = []
    for (const slug of slugs) {
      const found = MOCK_PRODUCTS.find((p) => p.slug === slug)
      if (found) {
        results.push({
          ...found,
          onlineOffers: found.onlineOffers.slice().sort((a, b) => a.totalPrice - b.totalPrice),
          physicalOffers: found.physicalOffers
            .filter((o) => o.cityId === cityId)
            .slice()
            .sort((a, b) => a.inStorePrice - b.inStorePrice || a.distanceKm - b.distanceKm),
        })
      }
    }
    return results
  },

  async getNearbyStores(
    cityId: string,
    storeType: 'all' | 'chain' | 'independent' = 'all',
  ): Promise<NearbyStoreDirectoryItem[]> {
    await delay()
    const storeMap = new Map<string, NearbyStoreDirectoryItem>()

    for (const product of MOCK_PRODUCTS) {
      for (const offer of product.physicalOffers) {
        if (offer.cityId !== cityId) continue
        if (storeType !== 'all' && offer.storeType !== storeType) continue

        const existing = storeMap.get(offer.storeId)
        if (!existing) {
          storeMap.set(offer.storeId, {
            storeId: offer.storeId,
            storeName: offer.storeName,
            storeType: offer.storeType,
            cityId: offer.cityId,
            city: offer.city,
            locality: offer.locality,
            pincode: offer.pincode,
            address: offer.address,
            distanceKm: offer.distanceKm,
            openHours: offer.openHours,
            phone: offer.phone,
            highlights: offer.highlights,
            trackedProductCount: 1,
            lowestTrackedPrice: offer.inStorePrice,
            sampleProducts: [
              {
                slug: product.slug,
                name: product.name,
                inStorePrice: offer.inStorePrice,
                stockStatus: offer.stockStatus,
              },
            ],
          })
        } else {
          existing.trackedProductCount += 1
          existing.lowestTrackedPrice = Math.min(existing.lowestTrackedPrice, offer.inStorePrice)
          if (existing.sampleProducts.length < 4) {
            existing.sampleProducts.push({
              slug: product.slug,
              name: product.name,
              inStorePrice: offer.inStorePrice,
              stockStatus: offer.stockStatus,
            })
          }
        }
      }
    }

    return Array.from(storeMap.values()).sort((a, b) => a.distanceKm - b.distanceKm)
  },
}
