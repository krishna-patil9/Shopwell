import { useState } from 'react'
import { Bookmark, Link2, Search, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { useSearchSuggestions } from '@/hooks/useShopwellQueries'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { formatINR } from '@/utils/format'

function looksLikeProductUrl(val: string): boolean {
  const lower = val.toLowerCase()
  return (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    /(amazon\.in|flipkart\.com|myntra\.com|meesho\.com|croma\.com|reliancedigital\.in|tatacliq\.com)/.test(
      lower,
    )
  )
}

export function SmartSearchBar({
  initialQuery = '',
  showWatchlist = true,
  size = 'md',
}: {
  initialQuery?: string
  showWatchlist?: boolean
  size?: 'md' | 'lg'
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(initialQuery)
  const [focused, setFocused] = useState(false)

  const watchlistCount = useWatchlistStore((s) => s.items.length)
  const { data: suggestions = [] } = useSearchSuggestions(query)

  const isUrl = looksLikeProductUrl(query)
  const showDropdown = focused && query.trim().length >= 2 && (suggestions.length > 0 || isUrl)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    setFocused(false)
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
  }

  return (
    <div className="relative flex w-full items-center gap-3">
      <form onSubmit={handleSubmit} className="relative flex-1">
        <div
          className={`flex w-full items-center rounded-xl border bg-white transition-all ${
            focused
              ? 'border-teal-600 ring-3 ring-teal-600/12 shadow-sm'
              : 'border-slate-200 shadow-2xs hover:border-slate-300'
          } ${size === 'lg' ? 'h-12 px-4' : 'h-10.5 px-3.5'}`}
        >
          {isUrl ? (
            <Link2 className="h-4 w-4 shrink-0 text-teal-600" />
          ) : (
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
          )}

          <input
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 160)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, brands, or paste any Amazon, Flipkart, Myntra, or Meesho link"
            aria-label="Search products or paste product URL"
            className="w-full bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />

          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="mr-1.5 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          <div className="hidden items-center gap-1.5 border-l border-slate-200 pl-3 pr-2.5 text-[11px] font-medium text-slate-400 lg:flex">
            <span>Amazon</span>
            <span>·</span>
            <span>Flipkart</span>
            <span>·</span>
            <span>Myntra</span>
            <span>·</span>
            <span>Meesho</span>
          </div>

          <button
            type="submit"
            className="ml-1 shrink-0 rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700 cursor-pointer"
          >
            {isUrl ? 'Match Link' : 'Compare'}
          </button>
        </div>

        {/* Autocomplete / URL Detection Dropdown */}
        {showDropdown && (
          <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            {isUrl && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  setFocused(false)
                  navigate(`/search?q=${encodeURIComponent(query.trim())}`)
                }}
                className="flex w-full items-center justify-between gap-3 border-b border-slate-100 bg-teal-50/70 px-4 py-2.5 text-left text-xs text-teal-900 hover:bg-teal-50 cursor-pointer"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Link2 className="h-3.5 w-3.5 text-teal-600" />
                  Product URL detected — press Enter to compare prices across marketplaces
                </span>
                <span className="font-semibold text-teal-700">Match →</span>
              </button>
            )}

            {suggestions.map((item) => (
              <button
                key={item.slug ?? item.label}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  setFocused(false)
                  if (item.slug) {
                    navigate(`/products/${item.slug}`)
                  } else {
                    navigate(`/search?q=${encodeURIComponent(item.query)}`)
                  }
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ProductImage
                    src={item.imageUrl ?? undefined}
                    category="laptops"
                    alt={item.label}
                    className="h-11 w-11 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">{item.label}</div>
                    <div className="truncate text-xs text-slate-500">{item.subtitle}</div>
                  </div>
                </div>
                {item.lowestPrice != null && (
                  <span className="tabular-nums shrink-0 text-sm font-semibold text-emerald-700">
                    {formatINR(item.lowestPrice)}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </form>

      {showWatchlist && (
        <Link
          to="/watchlist"
          className="hidden h-10.5 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-teal-300 hover:bg-teal-50/40 hover:text-teal-800 sm:inline-flex"
        >
          <Bookmark className="h-4 w-4 text-teal-600" />
          <span>Watchlist</span>
          {watchlistCount > 0 && (
            <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] text-white">
              {watchlistCount}
            </span>
          )}
        </Link>
      )}
    </div>
  )
}
