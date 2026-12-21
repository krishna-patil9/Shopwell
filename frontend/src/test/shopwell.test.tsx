import { describe, expect, it } from 'vitest'
import { mockClient } from '@/services/api/mockClient'
import { useCompareStore } from '@/stores/compareStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { calculateDiscountPercent, formatINR } from '@/utils/format'

describe('ShopWell utilities', () => {
  it('formats Indian Rupee amounts with Indian grouping', () => {
    expect(formatINR(114900)).toBe('₹1,14,900')
    expect(formatINR(5999)).toBe('₹5,999')
  })

  it('computes discount percentage safely', () => {
    expect(calculateDiscountPercent(100000, 80000)).toBe(20)
    expect(calculateDiscountPercent(100000, 105000)).toBe(0)
  })
})

describe('ShopWell online-only mockClient', () => {
  it('returns online offers sorted neutrally by in-stock status and total price', async () => {
    const product = await mockClient.getProductBySlug('apple-macbook-air-13-m3-16gb-512gb')
    expect(product).not.toBeNull()
    expect(product!.images?.length).toBeGreaterThanOrEqual(2)
    const prices = product!.onlineOffers.filter((o) => o.inStock).map((o) => o.totalPrice)
    expect(prices).toEqual(prices.slice().sort((a, b) => a - b))
  })

  it('filters by category, marketplace, and price sorting', async () => {
    const res = await mockClient.searchProducts({
      category: 'laptops',
      marketplace: 'amazon',
      sort: 'price_asc',
    })
    expect(res.total).toBe(4)
    const prices = res.items.map((i) => i.lowestOnlinePrice)
    expect(prices).toEqual(prices.slice().sort((a, b) => a - b))
  })

  it('matches product URLs via extension lookup and answers Copilot budget queries', async () => {
    const ext = await mockClient.matchExtensionUrl('https://www.flipkart.com/p/demo-sony-xm5')
    expect(ext.matched).toBe(true)
    expect(ext.detectedMarketplace).toBe('Flipkart')
    expect(ext.summary?.slug).toBe('sony-wh-1000xm5-wireless-anc-headphones')

    const chat = await mockClient.chatWithCopilot({ message: 'Find the best laptop under ₹90,000' })
    expect(chat.products.length).toBeGreaterThan(0)
    expect(chat.products[0].lowestOnlinePrice).toBeLessThanOrEqual(90000)
  })

  it('supports HITL order-intent creation, explicit confirmation, and studio assets', async () => {
    const res = await mockClient.searchProducts({ limit: 24 })
    expect(res.items).toHaveLength(12)
    expect(res.items.every((p) => p.imageUrl.startsWith('/products/') && p.imageUrl.endsWith('.jpg'))).toBe(true)

    const draft = await mockClient.createOrderIntent({
      productSlug: 'sony-wh-1000xm5-wireless-anc-headphones',
      quantity: 1,
    })
    expect(draft.status).toBe('pending_confirmation')
    expect(draft.marketplaceName).toBe('Flipkart')

    const confirmed = await mockClient.confirmOrderIntent(draft.id)
    expect(confirmed.status).toBe('confirmed_handoff')
    expect(confirmed.confirmedAt).toBeTruthy()
  })
})

describe('Watchlist & Compare stores', () => {
  it('toggles watchlist items and saves target prices', () => {
    const store = useWatchlistStore.getState()
    const slug = 'oneplus-13r-5g-12gb-256gb'
    store.toggleItem(slug, 39999)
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
