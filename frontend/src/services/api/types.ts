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

export interface ShopwellApiClient {
  getCategories(): Promise<CategoryInfo[]>
  getTrendingProducts(): Promise<ProductSummary[]>
  getFeaturedComparisons(): Promise<ProductSummary[]>
  searchProducts(params: SearchParams): Promise<PaginatedProductsResponse>
  getSearchSuggestions(q: string): Promise<SearchSuggestion[]>
  getProductBySlug(slug: string): Promise<Product | null>
  getProductsBySlugs(slugs: string[]): Promise<Product[]>
  chatWithCopilot(req: CopilotChatRequest): Promise<CopilotChatResponse>
  matchExtensionUrl(url: string, pageTitle?: string): Promise<ExtensionMatchResponse>
  getWatchlist(): Promise<WatchlistEntry[]>
  saveWatchlistItem(slug: string, savedPrice: number, targetPrice?: number): Promise<void>
  removeWatchlistItem(slug: string): Promise<void>
  createOrderIntent(input: OrderIntentCreateInput): Promise<OrderIntent>
  confirmOrderIntent(intentId: string): Promise<OrderIntent>
  cancelOrderIntent(intentId: string): Promise<OrderIntent>
}
