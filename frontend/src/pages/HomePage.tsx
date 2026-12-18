import { useState } from 'react'
import {
  ArrowRight,
  Compass,
  Footprints,
  Headphones,
  Laptop,
  LineChart,
  Monitor,
  Scale,
  Search,
  Smartphone,
  Store,
  Watch,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { LocationPill } from '@/components/common/LocationPill'
import { SectionHeader } from '@/components/common/SectionHeader'
import { ErrorState } from '@/components/common/StateFeedback'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/features/products/ProductCard'
import {
  useCategories,
  useFeaturedComparisons,
  useTrendingProducts,
} from '@/hooks/useShopwellQueries'
import { useLocationStore } from '@/stores/locationStore'
import type { CategorySlug } from '@/types/domain'

const CATEGORY_ICONS: Record<CategorySlug, React.ComponentType<{ className?: string }>> = {
  laptops: Laptop,
  smartphones: Smartphone,
  audio: Headphones,
  monitors: Monitor,
  wearables: Watch,
  footwear: Footprints,
}

const QUICK_QUERIES = ['MacBook Air M3', 'iPhone 16', 'Sony WH-1000XM5', 'RTX 4060', 'ASICS Nimbus']

export function HomePage() {
  const navigate = useNavigate()
  const [heroQuery, setHeroQuery] = useState('')
  const selectedLocation = useLocationStore((s) => s.selectedLocation)

  const { data: categories = [], isLoading: categoriesLoading } = useCategories()
  const {
    data: trending = [],
    isLoading: trendingLoading,
    isError: trendingError,
    refetch: refetchTrending,
  } = useTrendingProducts(selectedLocation.id)
  const { data: featured = [], isLoading: featuredLoading } = useFeaturedComparisons(
    selectedLocation.id,
  )

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = heroQuery.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
  }

  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-black/[0.06] bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.06),transparent_65%)]"
        />

        <div className="relative mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-3.5 py-1 text-xs font-medium text-neutral-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Neutral Price Intelligence for India
            </span>

            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-neutral-950 sm:text-[54px] sm:leading-[1.06]">
              Know the real price—online and down the street.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-500 sm:text-lg">
              Compare live offers across Amazon, Flipkart, Myntra, Meesho, retail chains, and local
              shops in <LocationPill variant="inline" />, backed by 1-year price history and Buy or
              Wait forecasts.
            </p>

            <form onSubmit={handleHeroSearch} className="mx-auto mt-9 max-w-2xl">
              <div className="flex flex-col gap-2 rounded-full bg-white p-1.5 shadow-[0_8px_30px_-8px_rgba(9,9,11,0.12)] ring-1 ring-black/[0.08] sm:flex-row sm:items-center">
                <div className="relative flex flex-1 items-center pl-4">
                  <Search className="h-4 w-4 shrink-0 text-neutral-400" />
                  <input
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search any laptop, phone, headphones, or footwear..."
                    aria-label="Search products"
                    className="h-11 w-full bg-transparent px-3 text-[15px] text-neutral-950 placeholder:text-neutral-400 focus:outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="h-11 rounded-full bg-neutral-950 px-7 hover:bg-neutral-800">
                  Compare Prices
                </Button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-500">
              <span>Try:</span>
              {QUICK_QUERIES.map((q) => (
                <Link
                  key={q}
                  to={`/search?q=${encodeURIComponent(q)}`}
                  className="rounded-full bg-neutral-100/90 px-3 py-1 font-medium text-neutral-700 transition-colors hover:bg-neutral-200/80 hover:text-neutral-950"
                >
                  {q}
                </Link>
              ))}
            </div>
          </div>

          {/* Minimal 3-Column Capability Strip */}
          <div className="mt-16 grid gap-8 border-t border-neutral-200/70 pt-10 md:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <Scale className="h-4 w-4 text-emerald-600" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-neutral-950">Unbiased Rankings</h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                  Every marketplace and retail portal is ranked strictly by total landed price—never
                  sponsored placements.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <Store className="h-4 w-4 text-emerald-600" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-neutral-950">
                  Chains &amp; Local Shops in {selectedLocation.city}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                  Spot when nearby retail chains or independent local shops beat online pricing for
                  same-day pickup.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <LineChart className="h-4 w-4 text-emerald-600" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-neutral-950">
                  History &amp; 30-Day Forecasts
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                  Verify discounts against 1-year price curves and transparent Buy Now vs. Wait
                  signals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6 lg:px-8">
        <SectionHeader
          title="Explore Categories"
          description="Curated omnichannel tracking across core consumer tech and lifestyle"
          action={
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-950"
            >
              Browse all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {categoriesLoading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
              ))
            : categories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.slug] ?? Compass
                return (
                  <Link
                    key={cat.slug}
                    to={`/search?category=${cat.slug}`}
                    className="surface-card surface-card-hover group rounded-2xl p-4"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F5F7] text-neutral-700 transition-colors group-hover:bg-neutral-950 group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="text-sm font-semibold text-neutral-950">{cat.name}</div>
                    <div className="mt-0.5 text-xs text-neutral-500">
                      {cat.productCount} {cat.productCount === 1 ? 'model' : 'models'}
                    </div>
                  </Link>
                )
              })}
        </div>
      </section>

      {/* Notable Price Drops */}
      <section className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Notable Price Drops"
          description={`Models currently well below MRP across online and ${selectedLocation.city} channels`}
          action={
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link to="/search?sort=biggest_drop">View all drops</Link>
            </Button>
          }
        />

        {trendingError ? (
          <ErrorState onRetry={() => refetchTrending()} />
        ) : trendingLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[420px] w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trending.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Featured Comparisons */}
      <section className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6 lg:px-8">
        <SectionHeader
          title="Featured Omnichannel Comparisons"
          description={`Popular products with active online vs. ${selectedLocation.city} store spreads`}
          action={
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link to="/stores">Explore {selectedLocation.city} shops</Link>
            </Button>
          }
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-[420px] w-full rounded-3xl" />
              ))
            : featured.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>
    </div>
  )
}
