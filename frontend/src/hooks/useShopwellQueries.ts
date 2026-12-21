import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/api'
import type { CopilotChatRequest, OrderIntentCreateInput, SearchParams } from '@/types/domain'

export function useDebounce<T>(value: T, delayMs = 220): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => apiClient.getCategories(),
    staleTime: 1000 * 60 * 10,
  })
}

export function useTrendingProducts() {
  return useQuery({
    queryKey: ['products', 'trending'],
    queryFn: () => apiClient.getTrendingProducts(),
  })
}

export function useFeaturedComparisons() {
  return useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => apiClient.getFeaturedComparisons(),
  })
}

export function useProductSearch(params: SearchParams) {
  return useQuery({
    queryKey: ['products', 'search', params],
    queryFn: () => apiClient.searchProducts(params),
    placeholderData: (prev) => prev,
  })
}

export function useSearchSuggestions(query: string) {
  const debounced = useDebounce(query.trim(), 160)
  return useQuery({
    queryKey: ['products', 'suggestions', debounced],
    queryFn: () => apiClient.getSearchSuggestions(debounced),
    enabled: debounced.length >= 2,
  })
}

export function useProductDetail(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => apiClient.getProductBySlug(slug!),
    enabled: Boolean(slug),
  })
}

export function useProductsBySlugs(slugs: string[]) {
  return useQuery({
    queryKey: ['products', 'batch', slugs],
    queryFn: () => apiClient.getProductsBySlugs(slugs),
    enabled: slugs.length > 0,
  })
}

export function useCopilotChat() {
  return useMutation({
    mutationFn: (req: CopilotChatRequest) => apiClient.chatWithCopilot(req),
  })
}

export function useCreateOrderIntent() {
  return useMutation({
    mutationFn: (input: OrderIntentCreateInput) => apiClient.createOrderIntent(input),
  })
}

export function useConfirmOrderIntent() {
  return useMutation({
    mutationFn: (intentId: string) => apiClient.confirmOrderIntent(intentId),
  })
}

export function useCancelOrderIntent() {
  return useMutation({
    mutationFn: (intentId: string) => apiClient.cancelOrderIntent(intentId),
  })
}
