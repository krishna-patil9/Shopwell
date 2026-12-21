import {
  categoryInfoSchema,
  orderIntentSchema,
  paginatedProductsResponseSchema,
  productSchema,
  productSummarySchema,
} from '@/schemas/apiSchemas'
import type {
  CategoryInfo,
  CopilotChatRequest,
  CopilotChatResponse,
  ExtensionMatchResponse,
  OrderIntent,
  OrderIntentCreateInput,
  PaginatedProductsResponse,
  Product,
  ProductSummary,
  SearchParams,
  SearchSuggestion,
} from '@/types/domain'
import type { WatchlistEntry } from '@/stores/watchlistStore'
import { z } from 'zod'
import type { ShopwellApiClient } from './types'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })
  if (!response.ok) {
    throw new Error(`ShopWell API error (${response.status}): ${response.statusText}`)
  }
  return (await response.json()) as T
}

export const httpClient: ShopwellApiClient = {
  async getCategories(): Promise<CategoryInfo[]> {
    return z.array(categoryInfoSchema).parse(await requestJson('/api/v1/categories'))
  },

  async getTrendingProducts(): Promise<ProductSummary[]> {
    return z.array(productSummarySchema).parse(await requestJson('/api/v1/products/trending'))
  },

  async getFeaturedComparisons(): Promise<ProductSummary[]> {
    return z.array(productSummarySchema).parse(await requestJson('/api/v1/products/featured'))
  },

  async searchProducts(params: SearchParams): Promise<PaginatedProductsResponse> {
    const query = new URLSearchParams()
    if (params.q) query.set('q', params.q)
    if (params.category && params.category !== 'all') query.set('category', params.category)
    if (params.brand && params.brand !== 'all') query.set('brand', params.brand)
    if (params.marketplace && params.marketplace !== 'all') {
      query.set('marketplace', params.marketplace)
    }
    if (params.minPrice !== undefined) query.set('min_price', String(params.minPrice))
    if (params.maxPrice !== undefined) query.set('max_price', String(params.maxPrice))
    if (params.verdict && params.verdict !== 'ALL') query.set('verdict', params.verdict)
    if (params.inStockOnly) query.set('in_stock', 'true')
    if (params.sort) query.set('sort', params.sort)
    if (params.page) query.set('page', String(params.page))
    if (params.limit) query.set('limit', String(params.limit))

    const raw = await requestJson(`/api/v1/products?${query.toString()}`)
    return paginatedProductsResponseSchema.parse(raw)
  },

  getSearchSuggestions: (q) =>
    requestJson<SearchSuggestion[]>(`/api/v1/products/suggestions?q=${encodeURIComponent(q)}`),

  async getProductBySlug(slug: string): Promise<Product | null> {
    const response = await fetch(`${BASE_URL}/api/v1/products/${encodeURIComponent(slug)}`)
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`ShopWell API error (${response.status})`)
    return productSchema.parse(await response.json())
  },

  async getProductsBySlugs(slugs: string[]): Promise<Product[]> {
    if (slugs.length === 0) return []
    const raw = await requestJson(`/api/v1/products/compare?slugs=${encodeURIComponent(slugs.join(','))}`)
    return z.array(productSchema).parse(raw)
  },

  chatWithCopilot: (req: CopilotChatRequest) =>
    requestJson<CopilotChatResponse>('/api/v1/copilot/chat', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  matchExtensionUrl: (url: string, pageTitle?: string) =>
    requestJson<ExtensionMatchResponse>('/api/v1/extension/match', {
      method: 'POST',
      body: JSON.stringify({ url, pageTitle }),
    }),

  getWatchlist: () => requestJson<WatchlistEntry[]>('/api/v1/watchlist'),

  async saveWatchlistItem(slug: string, savedPrice: number, targetPrice?: number): Promise<void> {
    await requestJson('/api/v1/watchlist', {
      method: 'POST',
      body: JSON.stringify({ slug, savedPrice, targetPrice }),
    })
  },

  async removeWatchlistItem(slug: string): Promise<void> {
    await requestJson(`/api/v1/watchlist/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    })
  },

  async createOrderIntent(input: OrderIntentCreateInput): Promise<OrderIntent> {
    const raw = await requestJson('/api/v1/order-intents', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return orderIntentSchema.parse(raw)
  },

  async confirmOrderIntent(intentId: string): Promise<OrderIntent> {
    const raw = await requestJson(`/api/v1/order-intents/${encodeURIComponent(intentId)}/confirm`, {
      method: 'POST',
    })
    return orderIntentSchema.parse(raw)
  },

  async cancelOrderIntent(intentId: string): Promise<OrderIntent> {
    const raw = await requestJson(`/api/v1/order-intents/${encodeURIComponent(intentId)}/cancel`, {
      method: 'POST',
    })
    return orderIntentSchema.parse(raw)
  },
}
