import { useMemo, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/StateFeedback'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/features/products/ProductCard'
import { useCategories, useProductSearch } from '@/hooks/useShopwellQueries'
import { cn } from '@/lib/utils'
import type { SortOption, VerdictType } from '@/types/domain'
import { formatINR } from '@/utils/format'

const PRICE_CEILINGS = [
  { label: 'Any', value: '' },
  { label: '≤ ₹15k', value: '15000' },
  { label: '≤ ₹45k', value: '45000' },
  { label: '≤ ₹80k', value: '80000' },
  { label: '≤ ₹1.25L', value: '125000' },
]

const MARKETPLACE_FILTERS = [
  { id: 'all', label: 'All Marketplaces' },
  { id: 'amazon', label: 'Amazon.in' },
  { id: 'flipkart', label: 'Flipkart' },
  { id: 'myntra', label: 'Myntra' },
  { id: 'meesho', label: 'Meesho Mall' },
  { id: 'croma', label: 'Croma' },
  { id: 'reliance', label: 'Reliance Digital' },
  { id: 'tatacliq', label: 'Tata CLiQ' },
]

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const { data: categories = [] } = useCategories()

  const q = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? 'all'
  const brand = searchParams.get('brand') ?? 'all'
  const marketplace = searchParams.get('marketplace') ?? 'all'
  const verdict = (searchParams.get('verdict') as VerdictType | 'ALL') ?? 'ALL'
  const maxPriceParam = searchParams.get('maxPrice') ?? ''
  const inStockOnly = searchParams.get('inStock') === 'true'
  const sort = (searchParams.get('sort') as SortOption) ?? 'relevance'

  const queryParams = useMemo(
    () => ({
      q: q || undefined,
      category,
      brand,
      marketplace,
      verdict,
      maxPrice: maxPriceParam ? Number(maxPriceParam) : undefined,
      inStockOnly,
      sort,
      page: 1,
      limit: 24,
    }),
    [q, category, brand, marketplace, verdict, maxPriceParam, inStockOnly, sort],
  )

  const { data, isLoading, isError, refetch } = useProductSearch(queryParams)

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all' || value === 'ALL') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setSearchParams(next, { replace: true })
  }

  function clearAllFilters() {
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilters = Boolean(
    q ||
      category !== 'all' ||
      brand !== 'all' ||
      marketplace !== 'all' ||
      verdict !== 'ALL' ||
      maxPriceParam ||
      inStockOnly,
  )

  const filterRail = (
    <div className="space-y-6">
      {/* Marketplace Filter */}
      <div>
        <h3 className="mb-2.5 text-xs font-semibold text-slate-900">Online Marketplace</h3>
        <div className="flex flex-wrap gap-1.5">
          {MARKETPLACE_FILTERS.map((mp) => (
            <button
              key={mp.id}
              type="button"
              onClick={() => updateParam('marketplace', mp.id)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                marketplace === mp.id
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
              )}
            >
              {mp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Budget Pills */}
      <div className="border-t border-slate-200/80 pt-5">
        <h3 className="mb-2.5 text-xs font-semibold text-slate-900">Maximum Price</h3>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_CEILINGS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateParam('maxPrice', opt.value || null)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                maxPriceParam === opt.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Deal Timing Signal */}
      <div className="border-t border-slate-200/80 pt-5">
        <h3 className="mb-2.5 text-xs font-semibold text-slate-900">Deal Timing Signal</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { label: 'All', value: 'ALL' },
              { label: 'Buy Now', value: 'BUY_NOW' },
              { label: 'Wait', value: 'WAIT' },
              { label: 'Fair Price', value: 'NEUTRAL' },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => updateParam('verdict', item.value)}
              className={cn(
                'rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                verdict === item.value
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brand Chips */}
      {data?.availableBrands && data.availableBrands.length > 0 && (
        <div className="border-t border-slate-200/80 pt-5">
          <h3 className="mb-2.5 text-xs font-semibold text-slate-900">Brand</h3>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => updateParam('brand', 'all')}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                brand === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
              )}
            >
              All
            </button>
            {data.availableBrands.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => updateParam('brand', b)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                  brand.toLowerCase() === b.toLowerCase()
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
                )}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stock Switch */}
      <div className="border-t border-slate-200/80 pt-5">
        <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700 cursor-pointer">
          <span>In-stock online only</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
            className="h-4 w-4 rounded border-slate-300 accent-teal-600"
          />
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 cursor-pointer"
        >
          Reset all filters
        </button>
      )}
    </div>
  )

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={q ? `Results for “${q}”` : 'Compare Online Marketplace Prices'}
        description="Search by product name, brand, category, or pasted marketplace URL across Amazon, Flipkart, Myntra, Meesho, and Croma."
      />

      {/* Horizontal Category Pills */}
      <div className="mb-7 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => updateParam('category', null)}
          className={cn(
            'shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-all cursor-pointer',
            category === 'all'
              ? 'bg-slate-950 text-white shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
          )}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => updateParam('category', cat.slug)}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-all cursor-pointer',
              category === cat.slug
                ? 'bg-slate-950 text-white shadow-xs'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-950',
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Left Filter Rail */}
        <aside className="hidden lg:block">{filterRail}</aside>

        {/* Product Results Grid */}
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full lg:hidden"
                onClick={() => setMobileFiltersOpen((v) => !v)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
              </Button>

              <span className="text-xs font-medium text-slate-500">
                {isLoading ? 'Loading products...' : `${data?.total ?? 0} tracked products`}
              </span>

              {q && (
                <button
                  type="button"
                  onClick={() => updateParam('q', null)}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  “{q}”
                  <X className="h-3 w-3" />
                </button>
              )}

              {maxPriceParam && (
                <button
                  type="button"
                  onClick={() => updateParam('maxPrice', null)}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  ≤ {formatINR(Number(maxPriceParam))}
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-slate-500">
                Sort
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="h-8.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 shadow-2xs focus:border-teal-600 focus:outline-none cursor-pointer"
              >
                <option value="relevance">Best Match</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="biggest_drop">Biggest Savings</option>
                <option value="confidence_desc">Highest Deal Confidence</option>
              </select>
            </div>
          </div>

          {mobileFiltersOpen && (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 lg:hidden">
              {filterRail}
            </div>
          )}

          {isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-[410px] w-full rounded-2xl" />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your search keywords, switching marketplace filters, or resetting your budget ceiling."
              actionLabel="Reset all filters"
              onAction={clearAllFilters}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
