import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { apiClient } from '@/services/api'

export interface WatchlistEntry {
  slug: string
  addedAt: string
  savedPrice: number
  targetPrice?: number
}

interface WatchlistState {
  items: WatchlistEntry[]
  hydratedFromServer: boolean
  hydrateFromApi: () => Promise<void>
  toggleItem: (slug: string, currentPrice: number) => void
  removeItem: (slug: string) => void
  setTargetPrice: (slug: string, targetPrice?: number) => void
  isWatched: (slug: string) => boolean
  getEntry: (slug: string) => WatchlistEntry | undefined
}

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set, get) => ({
      items: [
        {
          slug: 'apple-macbook-air-13-m3-16gb-512gb',
          addedAt: '2026-12-01T10:00:00.000Z',
          savedPrice: 118900,
          targetPrice: 112000,
        },
        {
          slug: 'sony-wh-1000xm5-wireless-anc-headphones',
          addedAt: '2026-12-04T14:30:00.000Z',
          savedPrice: 26990,
          targetPrice: 24500,
        },
      ],
      hydratedFromServer: false,
      hydrateFromApi: async () => {
        if (import.meta.env.VITE_USE_MOCK_API !== 'false' || get().hydratedFromServer) return
        try {
          const remote = await apiClient.getWatchlist()
          if (remote.length > 0) {
            set({ items: remote, hydratedFromServer: true })
          } else {
            set({ hydratedFromServer: true })
          }
        } catch {
          // Keep persisted local entries if backend is temporarily unreachable
        }
      },
      toggleItem: (slug, currentPrice) => {
        const exists = get().items.some((item) => item.slug === slug)
        if (exists) {
          set({ items: get().items.filter((item) => item.slug !== slug) })
          void apiClient.removeWatchlistItem(slug).catch(() => undefined)
        } else {
          set({
            items: [
              {
                slug,
                addedAt: new Date().toISOString(),
                savedPrice: currentPrice,
              },
              ...get().items,
            ],
          })
          void apiClient.saveWatchlistItem(slug, currentPrice).catch(() => undefined)
        }
      },
      removeItem: (slug) => {
        set({ items: get().items.filter((item) => item.slug !== slug) })
        void apiClient.removeWatchlistItem(slug).catch(() => undefined)
      },
      setTargetPrice: (slug, targetPrice) => {
        const current = get().items.find((i) => i.slug === slug)
        set({
          items: get().items.map((item) => (item.slug === slug ? { ...item, targetPrice } : item)),
        })
        if (current) {
          void apiClient.saveWatchlistItem(slug, current.savedPrice, targetPrice).catch(() => undefined)
        }
      },
      isWatched: (slug) => get().items.some((item) => item.slug === slug),
      getEntry: (slug) => get().items.find((item) => item.slug === slug),
    }),
    {
      name: 'shopwell-watchlist-v1',
    },
  ),
)
