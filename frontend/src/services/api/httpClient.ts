import { paginatedProductsResponseSchema } from '@/schemas/apiSchemas'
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

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8000'

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  if (!response.ok) {
    throw new Error(`Shopwell API error (${response.status}): ${response.statusText}`)
  }
  return (await response.json()) as T
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      search.set(key, String(value))
    }
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

/**
 * Live FastAPI client ready for Phase 2 backend integration.
 * Activate by setting VITE_USE_MOCK_API=false in .env.
 */
export const httpClient: ShopwellApiClient = {
  getLocations: () => requestJson<LocationArea[]>('/api/v1/locations'),
  getCategories: () => requestJson<CategoryInfo[]>('/api/v1/categories'),
  getTrendingProducts: (cityId) =>
    requestJson<ProductSummary[]>(`/api/v1/products/trending${buildQuery({ city_id: cityId })}`),
  getFeaturedComparisons: (cityId) =>
    requestJson<ProductSummary[]>(`/api/v1/products/featured${buildQuery({ city_id: cityId })}`),
  async searchProducts(params: SearchParams): Promise<PaginatedProductsResponse> {
    const qs = buildQuery({
      q: params.q,
      category: params.category,
      brand: params.brand,
      min_price: params.minPrice,
      max_price: params.maxPrice,
      channel: params.channel,
      verdict: params.verdict,
      in_stock: params.inStockOnly,
      sort: params.sort,
      city_id: params.cityId,
      page: params.page,
      limit: params.limit,
    })
    const raw = await requestJson<unknown>(`/api/v1/products${qs}`)
    return paginatedProductsResponseSchema.parse(raw)
  },
  getProductBySlug: (slug, cityId) =>
    requestJson<Product | null>(`/api/v1/products/${encodeURIComponent(slug)}${buildQuery({ city_id: cityId })}`),
  async getProductsBySlugs(slugs, cityId) {
    const qs = buildQuery({ slugs: slugs.join(','), city_id: cityId })
    return requestJson<Product[]>(`/api/v1/products/compare${qs}`)
  },
  getNearbyStores: (cityId, storeType = 'all') =>
    requestJson<NearbyStoreDirectoryItem[]>(
      `/api/v1/stores/nearby${buildQuery({ city_id: cityId, store_type: storeType })}`,
    ),
}
