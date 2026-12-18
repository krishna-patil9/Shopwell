import type {
  CategoryInfo,
  LocationArea,
  NearbyStoreDirectoryItem,
  PaginatedProductsResponse,
  Product,
  ProductSummary,
  SearchParams,
} from '@/types/domain'

export interface ShopwellApiClient {
  getLocations(): Promise<LocationArea[]>
  getCategories(): Promise<CategoryInfo[]>
  getTrendingProducts(cityId: string): Promise<ProductSummary[]>
  getFeaturedComparisons(cityId: string): Promise<ProductSummary[]>
  searchProducts(params: SearchParams): Promise<PaginatedProductsResponse>
  getProductBySlug(slug: string, cityId: string): Promise<Product | null>
  getProductsBySlugs(slugs: string[], cityId: string): Promise<Product[]>
  getNearbyStores(cityId: string, storeType?: 'all' | 'chain' | 'independent'): Promise<NearbyStoreDirectoryItem[]>
}
