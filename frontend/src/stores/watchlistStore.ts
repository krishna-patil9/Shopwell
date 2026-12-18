import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface WatchlistEntry {
  slug: string
  addedAt: string
  savedPrice: number
  targetPrice?: number
}

interface WatchlistState {
  items: WatchlistEntry[]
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
      toggleItem: (slug, currentPrice) => {
        const exists = get().items.some((item) => item.slug === slug)
        if (exists) {
          set({ items: get().items.filter((item) => item.slug !== slug) })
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
        }
      },
      removeItem: (slug) => set({ items: get().items.filter((item) => item.slug !== slug) }),
      setTargetPrice: (slug, targetPrice) =>
        set({
          items: get().items.map((item) => (item.slug === slug ? { ...item, targetPrice } : item)),
        }),
      isWatched: (slug) => get().items.some((item) => item.slug === slug),
      getEntry: (slug) => get().items.find((item) => item.slug === slug),
    }),
    {
      name: 'shopwell-watchlist-v1',
    },
  ),
)
