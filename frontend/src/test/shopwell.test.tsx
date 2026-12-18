import { describe, expect, it } from 'vitest'
import { mockClient } from '@/services/api/mockClient'
import { useCompareStore } from '@/stores/compareStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { calculateDiscountPercent, formatINR } from '@/utils/format'

describe('Shopwell utilities', () => {
  it('formats Indian Rupee amounts with Indian grouping', () => {
    expect(formatINR(114900)).toBe('₹1,14,900')
    expect(formatINR(5999)).toBe('₹5,999')
  })

  it('computes discount percentage safely', () => {
    expect(calculateDiscountPercent(100000, 80000)).toBe(20)
    expect(calculateDiscountPercent(100000, 105000)).toBe(0)
  })
})

describe('Shopwell mockClient neutral comparison & location behavior', () => {
  it('returns online offers sorted neutrally by total landed price ascending', async () => {
    const product = await mockClient.getProductBySlug('apple-macbook-air-13-m3-16gb-512gb', 'blr')
    expect(product).not.toBeNull()
    const prices = product!.onlineOffers.map((o) => o.totalPrice)
    const sorted = prices.slice().sort((a, b) => a - b)
    expect(prices).toEqual(sorted)
  })

  it('filters physical store offers by selected city', async () => {
    const blrProduct = await mockClient.getProductBySlug('apple-macbook-air-13-m3-16gb-512gb', 'blr')
    const delProduct = await mockClient.getProductBySlug('apple-macbook-air-13-m3-16gb-512gb', 'del')
    expect(blrProduct!.physicalOffers.every((o) => o.cityId === 'blr')).toBe(true)
    expect(delProduct!.physicalOffers.every((o) => o.cityId === 'del')).toBe(true)
  })

  it('searches across products and respects category + price sorting', async () => {
    const res = await mockClient.searchProducts({
      category: 'laptops',
      sort: 'price_asc',
      cityId: 'blr',
    })
    expect(res.total).toBe(4)
    const prices = res.items.map((i) => i.overallLowestPrice)
    expect(prices).toEqual(prices.slice().sort((a, b) => a - b))
  })
})

describe('Watchlist & Compare stores', () => {
  it('toggles watchlist items and saves target prices', () => {
    const store = useWatchlistStore.getState()
    const slug = 'oneplus-13r-5g-12gb-256gb'
    store.toggleItem(slug, 39400)
    expect(useWatchlistStore.getState().isWatched(slug)).toBe(true)
    store.setTargetPrice(slug, 37000)
    expect(useWatchlistStore.getState().getEntry(slug)?.targetPrice).toBe(37000)
    store.removeItem(slug)
    expect(useWatchlistStore.getState().isWatched(slug)).toBe(false)
  })

  it('enforces max 3 products in compare tray', () => {
    const store = useCompareStore.getState()
    store.clear()
    expect(store.toggleSlug('a').added).toBe(true)
    expect(store.toggleSlug('b').added).toBe(true)
    expect(store.toggleSlug('c').added).toBe(true)
    expect(store.toggleSlug('d')).toEqual({ added: false, limitReached: true })
    store.clear()
  })
})
