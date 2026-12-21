import { CATEGORIES, MOCK_PRODUCTS } from '@/mocks/data'
import type {
  CategoryInfo,
  CopilotChatRequest,
  CopilotChatResponse,
  ExtensionMatchResponse,
  OrderIntent,
  OrderIntentCreateInput,
  PaginatedProductsResponse,
  Product,
  ProductImageAsset,
  ProductSummary,
  SearchParams,
  SearchSuggestion,
} from '@/types/domain'
import type { ShopwellApiClient } from './types'
import { calculateDiscountPercent, formatINR } from '@/utils/format'

const MOCK_LATENCY_MS = 120
const mockOrderIntents = new Map<string, OrderIntent>()

function delay(ms = MOCK_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function buildDemoGallery(product: Product): ProductImageAsset[] {
  const gallery: ProductImageAsset[] = [
    {
      id: `${product.id}-img-0`,
      imageUrl: product.imageUrl,
      altText: `${product.name} — Primary product view`,
      sourceType: product.imageUrl.startsWith('/products/') ? 'demo_studio' : 'placeholder',
      sourceProvider: 'ShopWell Demo Studio',
      isPrimary: true,
      displayOrder: 0,
    },
    {
      id: `${product.id}-img-1`,
      imageUrl: `/placeholders/${product.category}.svg`,
      altText: `${product.name} — Specification silhouette`,
      sourceType: 'placeholder',
      sourceProvider: 'ShopWell Category Vector',
      isPrimary: false,
      displayOrder: 1,
    },
  ]

  product.onlineOffers.slice(0, 3).forEach((offer, idx) => {
    gallery.push({
      id: `${product.id}-img-${idx + 2}`,
      imageUrl: product.imageUrl,
      altText: `${product.name} — ${offer.marketplaceName} listing`,
      marketplaceId: offer.marketplaceId,
      marketplaceName: offer.marketplaceName,
      sourceType: 'demo_studio',
      sourceProvider: `${offer.marketplaceName} (Demo Preview)`,
      isPrimary: false,
      displayOrder: idx + 2,
    })
  })

  return gallery
}

export function toProductSummary(product: Product): ProductSummary {
  const sorted = product.onlineOffers
    .slice()
    .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.totalPrice - b.totalPrice)

  const bestOffer = sorted[0]

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category,
    categoryLabel: product.categoryLabel,
    shortDescription: product.shortDescription,
    imageUrl: product.imageUrl,
    images: buildDemoGallery(product),
    mrp: product.mrp,
    rating: product.rating ?? null,
    reviewCount: product.reviewCount ?? null,
    lowestOnlinePrice: bestOffer ? bestOffer.totalPrice : product.mrp,
    bestMarketplaceId: bestOffer?.marketplaceId ?? 'unknown',
    bestMarketplaceName: bestOffer?.marketplaceName ?? 'N/A',
    onlineOfferCount: product.onlineOffers.length,
    savingsVsMrpPercent: calculateDiscountPercent(product.mrp, bestOffer?.totalPrice ?? product.mrp),
    verdict: product.intelligence.verdict,
    confidence: product.intelligence.confidence,
    expectedChangePercent: product.intelligence.metrics.expectedChangePercent,
    trendingDropPercent: product.trendingDropPercent,
    specs: product.specs,
  }
}

function scoreQueryMatch(product: Product, query: string): number {
  const cleaned = query.toLowerCase().trim()
  const stopWords = new Set(['dp', 'gp', 'product', 'www', 'com', 'in', 'https', 'http', 'demo', 'p'])
  const tokens = cleaned
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t))

  if (tokens.length === 0) return 1

  for (const offer of product.onlineOffers) {
    if (cleaned.includes('http') && offer.url.toLowerCase() === cleaned) {
      return 10
    }
  }

  const haystack =
    `${product.name} ${product.brand} ${product.slug} ${product.categoryLabel} ${product.shortDescription} ${product.specs.map((s) => `${s.label} ${s.value}`).join(' ')}`.toLowerCase()

  let matched = 0
  for (const token of tokens) {
    if (haystack.includes(token)) matched += 1
  }
  if (matched === 0) return 0
  const nameBoost = product.name.toLowerCase().includes(cleaned) ? 2 : 0
  return matched / tokens.length + nameBoost
}

export const mockClient: ShopwellApiClient = {
  async getCategories(): Promise<CategoryInfo[]> {
    await delay(40)
    return CATEGORIES
  },

  async getTrendingProducts(): Promise<ProductSummary[]> {
    await delay()
    return MOCK_PRODUCTS.filter((p) => (p.trendingDropPercent ?? 0) > 0)
      .sort((a, b) => (b.trendingDropPercent ?? 0) - (a.trendingDropPercent ?? 0))
      .slice(0, 4)
      .map(toProductSummary)
  },

  async getFeaturedComparisons(): Promise<ProductSummary[]> {
    await delay()
    return MOCK_PRODUCTS.filter((p) => p.featuredComparison).map(toProductSummary)
  },

  async searchProducts(params: SearchParams): Promise<PaginatedProductsResponse> {
    await delay()
    const page = params.page ?? 1
    const limit = params.limit ?? 24

    const matchedWithScores = MOCK_PRODUCTS.map((product) => ({
      product,
      summary: toProductSummary(product),
      relevance: params.q ? scoreQueryMatch(product, params.q) : 1,
    })).filter(({ relevance, product, summary }) => {
      if (params.q && relevance === 0) return false
      if (params.category && params.category !== 'all' && product.category !== params.category) return false
      if (
        params.brand &&
        params.brand !== 'all' &&
        product.brand.toLowerCase() !== params.brand.toLowerCase()
      ) {
        return false
      }
      if (
        params.marketplace &&
        params.marketplace !== 'all' &&
        !product.onlineOffers.some(
          (o) => o.marketplaceId.toLowerCase() === params.marketplace?.toLowerCase(),
        )
      ) {
        return false
      }
      if (params.verdict && params.verdict !== 'ALL' && summary.verdict !== params.verdict) return false
      if (params.minPrice !== undefined && summary.lowestOnlinePrice < params.minPrice) return false
      if (params.maxPrice !== undefined && summary.lowestOnlinePrice > params.maxPrice) return false
      if (params.inStockOnly && !product.onlineOffers.some((o) => o.inStock)) return false
      return true
    })

    const scopedProducts = MOCK_PRODUCTS.filter(
      (p) => !params.category || params.category === 'all' || p.category === params.category,
    )

    const availableBrands = Array.from(new Set(scopedProducts.map((p) => p.brand))).sort()
    const availableMarketplaces = Array.from(
      new Set(scopedProducts.flatMap((p) => p.onlineOffers.map((o) => o.marketplaceName))),
    ).sort()

    const sort = params.sort ?? 'relevance'
    matchedWithScores.sort((a, b) => {
      switch (sort) {
        case 'price_asc':
          return a.summary.lowestOnlinePrice - b.summary.lowestOnlinePrice
        case 'price_desc':
          return b.summary.lowestOnlinePrice - a.summary.lowestOnlinePrice
        case 'biggest_drop':
          return b.summary.savingsVsMrpPercent - a.summary.savingsVsMrpPercent
        case 'confidence_desc':
          return b.summary.confidence - a.summary.confidence
        case 'relevance':
        default:
          if (b.relevance !== a.relevance) return b.relevance - a.relevance
          return a.summary.lowestOnlinePrice - b.summary.lowestOnlinePrice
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
      availableMarketplaces,
    }
  },

  async getSearchSuggestions(q: string): Promise<SearchSuggestion[]> {
    await delay(50)
    if (!q.trim()) return []
    const matched = MOCK_PRODUCTS.map((p) => ({ p, s: scoreQueryMatch(p, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)

    return matched.map(({ p }) => {
      const summary = toProductSummary(p)
      return {
        type: 'product',
        label: summary.name,
        subtitle: `${summary.brand} · ${summary.categoryLabel} · Lowest on ${summary.bestMarketplaceName}`,
        slug: summary.slug,
        query: summary.name,
        imageUrl: summary.imageUrl,
        lowestPrice: summary.lowestOnlinePrice,
      }
    })
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    await delay()
    const found = MOCK_PRODUCTS.find((p) => p.slug === slug)
    if (!found) return null

    return {
      ...found,
      images: buildDemoGallery(found),
      rating: null,
      reviewCount: null,
      onlineOffers: found.onlineOffers
        .slice()
        .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.totalPrice - b.totalPrice),
    }
  },

  async getProductsBySlugs(slugs: string[]): Promise<Product[]> {
    await delay(80)
    const results: Product[] = []
    for (const slug of slugs) {
      const found = await this.getProductBySlug(slug)
      if (found) results.push(found)
    }
    return results
  },

  async chatWithCopilot(req: CopilotChatRequest): Promise<CopilotChatResponse> {
    await delay(220)
    const msg = req.message.trim()
    const lower = msg.toLowerCase().replaceAll(',', '')

    // Parse simple budget like "under 90000" or "under 60k"
    let budget: number | undefined
    const kMatch = lower.match(/(?:under|below|max|budget)\s*₹?\s*(\d+)\s*k\b/)
    const numMatch = lower.match(/(?:under|below|max|budget)\s*₹?\s*(\d{4,7})\b/)
    if (kMatch) budget = Number(kMatch[1]) * 1000
    else if (numMatch) budget = Number(numMatch[1])

    let category: string | undefined
    if (/(laptop|macbook|thinkpad|zenbook|loq)/.test(lower)) category = 'laptops'
    else if (/(phone|iphone|galaxy|oneplus|5g)/.test(lower)) category = 'smartphones'
    else if (/(headphone|earbud|sony|nothing|anc)/.test(lower)) category = 'audio'
    else if (/(monitor|4k|display)/.test(lower)) category = 'monitors'
    else if (/(watch|garmin|smartwatch)/.test(lower)) category = 'wearables'
    else if (/(shoe|shoes|asics|nimbus|running)/.test(lower)) category = 'footwear'

    const res = await this.searchProducts({
      q: req.productSlug
        ? req.productSlug.replaceAll('-', ' ')
        : category && budget
          ? undefined
          : msg,
      category,
      maxPrice: budget,
      sort: budget || /cheapest|lowest/.test(lower) ? 'price_asc' : 'relevance',
      limit: 3,
    })

    const top = res.items[0]
    let reply =
      'I could not find an exact match in the current demo catalog. Try asking about laptops, smartphones, Sony headphones, 4K monitors, or ASICS running shoes.'

    if (budget && res.items.length === 0) {
      const closest = await this.searchProducts({ category, sort: 'price_asc', limit: 2 })
      if (closest.items[0]) {
        const c = closest.items[0]
        reply = `No tracked ${category ?? 'products'} in the demo catalog are currently under ${formatINR(budget)}. The closest match is ${c.name} at ${formatINR(c.lowestOnlinePrice)} on ${c.bestMarketplaceName}.`
        res.items = closest.items
      }
    } else if (top) {
      const detail = await this.getProductBySlug(top.slug)
      const avg90 = detail?.intelligence.metrics.avg90d ?? top.lowestOnlinePrice
      const low1y = detail?.intelligence.metrics.allTimeLow ?? top.lowestOnlinePrice
      const verdictLabel =
        top.verdict === 'BUY_NOW'
          ? 'Buy Now'
          : top.verdict === 'WAIT'
            ? 'Wait'
            : 'Fair Market Price'
      reply = `${top.name} is lowest on ${top.bestMarketplaceName} at ${formatINR(top.lowestOnlinePrice)} (${top.savingsVsMrpPercent}% off MRP ${formatINR(top.mrp)}). Compared with its 90-day average of ${formatINR(avg90)} and 1-year low of ${formatINR(low1y)}, ShopWell signals ${verdictLabel} (${Math.round(top.confidence * 100)}% confidence).`
    }

    const activeTop = res.items[0]
    const topDetail = activeTop ? await this.getProductBySlug(activeTop.slug) : null
    const wantsOrderPrep = /\b(buy|order|purchase|checkout)\b/.test(lower)

    return {
      reply,
      activitySteps: [
        'Matched query against online marketplace catalog',
        'Compared offers across Amazon, Flipkart, Myntra, Meesho & Croma',
        'Evaluated 90-day average & 1-year lowest online price',
      ],
      products: res.items,
      comparisonRows: await Promise.all(
        res.items.map(async (p) => {
          const d = await this.getProductBySlug(p.slug)
          return {
            slug: p.slug,
            name: p.name,
            bestMarketplace: p.bestMarketplaceName,
            lowestPrice: p.lowestOnlinePrice,
            avg90d: d?.intelligence.metrics.avg90d ?? p.lowestOnlinePrice,
            verdict: p.verdict,
          }
        }),
      ),
      confirmationAction: topDetail
        ? topDetail.intelligence.verdict === 'WAIT' && !wantsOrderPrep
          ? {
              type: 'watchlist_alert',
              label: `Confirm Watchlist Alert at ${formatINR(Math.round((topDetail.intelligence.metrics.predicted30dLow * 0.98) / 100) * 100)}`,
              description: `Save ${topDetail.name} to your Watchlist before purchasing.`,
              productSlug: topDetail.slug,
              suggestedTargetPrice:
                Math.round((topDetail.intelligence.metrics.predicted30dLow * 0.98) / 100) * 100,
            }
          : {
              type: wantsOrderPrep ? 'order_intent' : 'merchant_handoff',
              label: wantsOrderPrep
                ? `Prepare Order Handoff · ${topDetail.onlineOffers[0].marketplaceName} (${formatINR(topDetail.onlineOffers[0].totalPrice)})`
                : `Review ${topDetail.onlineOffers[0].marketplaceName} Offer (${formatINR(topDetail.onlineOffers[0].totalPrice)})`,
              description:
                'Prepare a Human-in-the-Loop purchase summary before opening merchant checkout. Nothing is submitted without your approval.',
              productSlug: topDetail.slug,
              offerId: topDetail.onlineOffers[0].id,
              merchantUrl: topDetail.onlineOffers[0].url,
              merchantName: topDetail.onlineOffers[0].marketplaceName,
            }
        : null,
    }
  },

  async matchExtensionUrl(url: string, pageTitle?: string): Promise<ExtensionMatchResponse> {
    await delay(140)
    const lower = url.toLowerCase()
    const detectedMarketplace = lower.includes('flipkart')
      ? 'Flipkart'
      : lower.includes('amazon')
        ? 'Amazon.in'
        : lower.includes('myntra')
          ? 'Myntra'
          : lower.includes('meesho')
            ? 'Meesho'
            : lower.includes('croma')
              ? 'Croma'
              : null

    const res = await this.searchProducts({ q: `${url} ${pageTitle ?? ''}`, limit: 1 })
    const summary = res.items[0] ?? null
    const product = summary ? await this.getProductBySlug(summary.slug) : null

    return {
      matched: Boolean(summary),
      detectedMarketplace,
      product,
      summary,
      message: summary
        ? `Matched ${summary.name} across ${summary.onlineOfferCount} online marketplaces.`
        : 'No exact match found in the demo catalog for this URL.',
    }
  },

  async getWatchlist() {
    return []
  },

  async saveWatchlistItem(): Promise<void> {
    return
  },

  async removeWatchlistItem(): Promise<void> {
    return
  },

  async createOrderIntent(input: OrderIntentCreateInput): Promise<OrderIntent> {
    await delay(100)
    const product = MOCK_PRODUCTS.find((p) => p.slug === input.productSlug)
    if (!product || product.onlineOffers.length === 0) {
      throw new Error('Product or offer not found')
    }
    const sorted = product.onlineOffers
      .slice()
      .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.totalPrice - b.totalPrice)
    const offer =
      (input.offerId ? sorted.find((o) => o.id === input.offerId) : undefined) ?? sorted[0]
    const intent: OrderIntent = {
      id: `oi-demo-${Date.now()}`,
      clientId: input.clientId ?? 'default-local',
      productSlug: product.slug,
      productName: product.name,
      offerId: offer.id,
      marketplaceId: offer.marketplaceId,
      marketplaceName: offer.marketplaceName,
      quotedPrice: offer.totalPrice,
      quantity: input.quantity ?? 1,
      status: 'pending_confirmation',
      agentRationale:
        input.agentRationale ??
        `Selected ${offer.marketplaceName} at ${formatINR(offer.totalPrice)} (${offer.deliveryEstimate}). Awaiting explicit user confirmation.`,
      merchantUrl: offer.url,
      confirmedAt: null,
      createdAt: new Date().toISOString(),
    }
    mockOrderIntents.set(intent.id, intent)
    return intent
  },

  async confirmOrderIntent(intentId: string): Promise<OrderIntent> {
    await delay(80)
    const existing = mockOrderIntents.get(intentId)
    if (!existing) throw new Error('Order intent not found')
    const updated: OrderIntent = {
      ...existing,
      status: 'confirmed_handoff',
      confirmedAt: new Date().toISOString(),
    }
    mockOrderIntents.set(intentId, updated)
    return updated
  },

  async cancelOrderIntent(intentId: string): Promise<OrderIntent> {
    await delay(80)
    const existing = mockOrderIntents.get(intentId)
    if (!existing) throw new Error('Order intent not found')
    const updated: OrderIntent = {
      ...existing,
      status: 'cancelled',
    }
    mockOrderIntents.set(intentId, updated)
    return updated
  },
}
