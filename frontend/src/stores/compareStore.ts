import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const MAX_COMPARE_ITEMS = 3

interface CompareState {
  slugs: string[]
  toggleSlug: (slug: string) => { added: boolean; limitReached: boolean }
  removeSlug: (slug: string) => void
  clear: () => void
  isSelected: (slug: string) => boolean
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      slugs: [],
      toggleSlug: (slug) => {
        const current = get().slugs
        if (current.includes(slug)) {
          set({ slugs: current.filter((s) => s !== slug) })
          return { added: false, limitReached: false }
        }
        if (current.length >= MAX_COMPARE_ITEMS) {
          return { added: false, limitReached: true }
        }
        set({ slugs: [...current, slug] })
        return { added: true, limitReached: false }
      },
      removeSlug: (slug) => set({ slugs: get().slugs.filter((s) => s !== slug) }),
      clear: () => set({ slugs: [] }),
      isSelected: (slug) => get().slugs.includes(slug),
    }),
    {
      name: 'shopwell-compare-v1',
    },
  ),
)
