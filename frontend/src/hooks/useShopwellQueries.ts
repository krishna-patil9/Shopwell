import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/api'
import type { SearchParams } from '@/types/domain'

export function useDebounce<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: () => apiClient.getLocations(),
    staleTime: Infinity,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => apiClient.getCategories(),
    staleTime: 1000 * 60 * 10,
  })
}

export function useTrendingProducts(cityId: string) {
  return useQuery({
    queryKey: ['products', 'trending', cityId],
    queryFn: () => apiClient.getTrendingProducts(cityId),
  })
}

export function useFeaturedComparisons(cityId: string) {
  return useQuery({
    queryKey: ['products', 'featured', cityId],
    queryFn: () => apiClient.getFeaturedComparisons(cityId),
  })
}

export function useProductSearch(params: SearchParams) {
  return useQuery({
    queryKey: ['products', 'search', params],
    queryFn: () => apiClient.searchProducts(params),
    placeholderData: (prev) => prev,
  })
}

export function useProductDetail(slug: string | undefined, cityId: string) {
  return useQuery({
    queryKey: ['product', slug, cityId],
    queryFn: () => apiClient.getProductBySlug(slug!, cityId),
    enabled: Boolean(slug),
  })
}

export function useProductsBySlugs(slugs: string[], cityId: string) {
  return useQuery({
    queryKey: ['products', 'batch', slugs, cityId],
    queryFn: () => apiClient.getProductsBySlugs(slugs, cityId),
    enabled: slugs.length > 0,
  })
}

export function useNearbyStores(cityId: string, storeType: 'all' | 'chain' | 'independent' = 'all') {
  return useQuery({
    queryKey: ['stores', 'nearby', cityId, storeType],
    queryFn: () => apiClient.getNearbyStores(cityId, storeType),
  })
}
