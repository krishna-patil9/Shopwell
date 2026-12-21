import {
  ArrowRight,
  Compass,
  Footprints,
  Headphones,
  Laptop,
  LineChart,
  Monitor,
  Puzzle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Watch,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { SectionHeader } from '@/components/common/SectionHeader'
import { ErrorState } from '@/components/common/StateFeedback'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/features/products/ProductCard'
import {
  useCategories,
  useFeaturedComparisons,
  useProductDetail,
  useTrendingProducts,
} from '@/hooks/useShopwellQueries'
import { useCopilotStore } from '@/stores/copilotStore'
import type { CategorySlug } from '@/types/domain'
import { formatINR } from '@/utils/format'

const CATEGORY_ICONS: Record<CategorySlug, React.ComponentType<{ className?: string }>> = {
  laptops: Laptop,
  smartphones: Smartphone,
  audio: Headphones,
  monitors: Monitor,
  wearables: Watch,
  footwear: Footprints,
}

const MARKETPLACE_PARTNERS = [
  'Amazon.in',
  'Flipkart',
  'Myntra',
  'Meesho',
  'Croma',
  'Reliance Digital',
  'Tata CLiQ',
  'Vijay Sales',
]

const QUICK_SEARCHES = ['MacBook Air M3', 'iPhone 16', 'Sony WH-1000XM5', 'RTX 4060', 'ASICS Nimbus']

const AI_STARTER_PROMPTS = [
  'Find the best laptop under ₹90,000',
  'Which marketplace has the lowest price for Sony WH-1000XM5?',
  'Is MacBook Air M3 worth buying right now?',
  'Compare MacBook Air M3 and ASUS Zenbook 14',
]

export function HomePage() {
  const openCopilot = useCopilotStore((s) => s.openCopilot)

  const { data: categories = [], isLoading: categoriesLoading } = useCategories()
  const {
    data: trending = [],
    isLoading: trendingLoading,
    isError: trendingError,
    refetch: refetchTrending,
  } = useTrendingProducts()
  const { data: featured = [], isLoading: featuredLoading } = useFeaturedComparisons()
  const { data: spotlight } = useProductDetail('apple-macbook-air-13-m3-16gb-512gb')

  return (
    <div>
      {/* Shopping-First Hero: Left Value Prop + Right Live Marketplace Comparison Spotlight */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-xs font-semibold text-teal-800">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                <span>Neutral Online Marketplace Price Intelligence</span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-[44px] sm:leading-[1.1]">
                Compare online prices &amp; spot genuine deals in seconds.
              </h1>

              <p className="mt-3.5 max-w-xl text-base leading-relaxed text-slate-600">
                ShopWell tracks identical products across India’s leading marketplaces, uncovers
                1-year price history, and pairs you with an AI Shopping Copilot before checkout.
              </p>

              {/* Quick Searches */}
              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-slate-400">Popular:</span>
                {QUICK_SEARCHES.map((q) => (
                  <Link
                    key={q}
                    to={`/search?q=${encodeURIComponent(q)}`}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                  >
                    {q}
                  </Link>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="rounded-xl bg-teal-600 px-6 hover:bg-teal-700">
                  <Link to="/search">
                    Browse All Products
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>

                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="rounded-xl border-slate-200"
                  onClick={() => openCopilot({ prompt: 'Find the best laptop under ₹90,000' })}
                >
                  <Sparkles className="h-4 w-4 text-teal-600" />
                  Ask AI Copilot
                </Button>
              </div>

              {/* Supported Marketplaces Strip */}
              <div className="mt-7 border-t border-slate-100 pt-5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Supported Online Marketplaces
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MARKETPLACE_PARTNERS.map((name) => (
                    <span
                      key={name}
                      className="rounded-lg bg-slate-100/80 px-2.5 py-1 text-xs font-medium text-slate-600"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Live Product Comparison Spotlight Card */}
            <div className="shopwell-card rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Live Price Comparison Example
                </span>
                {spotlight && (
                  <VerdictBadge
                    verdict={spotlight.intelligence.verdict}
                    confidence={spotlight.intelligence.confidence}
                  />
                )}
              </div>

              {spotlight ? (
                <div>
                  <Link
                    to={`/products/${spotlight.slug}`}
                    className="group flex flex-col gap-4 sm:flex-row sm:items-center"
                  >
                    <ProductImage
                      src={spotlight.imageUrl}
                      category={spotlight.category}
                      alt={spotlight.name}
                      className="h-36 w-full shrink-0 rounded-2xl sm:w-44"
                      imgClassName="group-hover:scale-105"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-500">
                        {spotlight.brand} · {spotlight.categoryLabel}
                      </div>
                      <h2 className="mt-1 text-base font-bold leading-snug text-slate-950 group-hover:text-teal-700">
                        {spotlight.name}
                      </h2>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="tabular-nums text-2xl font-bold text-emerald-700">
                          {formatINR(spotlight.onlineOffers[0]?.totalPrice ?? spotlight.mrp)}
                        </span>
                        <span className="tabular-nums text-xs text-slate-400 line-through">
                          {formatINR(spotlight.mrp)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        1Y Low: {formatINR(spotlight.intelligence.metrics.allTimeLow)} · 90D Avg:{' '}
                        {formatINR(spotlight.intelligence.metrics.avg90d)}
                      </p>
                    </div>
                  </Link>

                  <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/70 text-xs">
                    {spotlight.onlineOffers.slice(0, 4).map((offer, idx) => (
                      <div
                        key={offer.id}
                        className={`flex items-center justify-between px-3.5 py-2.5 ${
                          idx === 0 ? 'bg-emerald-50/60' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {offer.marketplaceName}
                          </span>
                          {idx === 0 && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                              Cheapest
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-400 hidden sm:inline">
                            {offer.deliveryEstimate}
                          </span>
                          <span className="tabular-nums font-bold text-slate-950">
                            {formatINR(offer.totalPrice)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <Link
                      to={`/products/${spotlight.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                    >
                      Inspect full gallery &amp; price history
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <Skeleton className="h-72 w-full rounded-2xl" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8">
        <SectionHeader
          title="Popular Categories"
          description="Explore tracked products across Indian online marketplaces"
          action={
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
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
                    className="shopwell-card shopwell-card-interactive group rounded-2xl p-4"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3F5F8] text-slate-700 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="text-sm font-semibold text-slate-950">{cat.name}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {cat.productCount} {cat.productCount === 1 ? 'model' : 'models'}
                    </div>
                  </Link>
                )
              })}
        </div>
      </section>

      {/* Trending Products & Biggest Drops */}
      <section className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Trending Price Drops"
          description="Top verified discounts below MRP across Amazon, Flipkart, Myntra & Meesho"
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
              <Skeleton key={i} className="h-[410px] w-full rounded-2xl" />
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

      {/* Featured Multi-Marketplace Comparisons */}
      <section className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8">
        <SectionHeader
          title="Featured Marketplace Comparisons"
          description="Popular products with notable price spreads across competing marketplaces"
          action={
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link to="/compare">Compare side by side</Link>
            </Button>
          }
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[410px] w-full rounded-2xl" />
              ))
            : featured.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      {/* AI Shopping Copilot + Price Tracking + Browser Extension Band */}
      <section className="mx-auto max-w-[1320px] px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* AI Shopping Copilot Showcase */}
          <div className="rounded-3xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-indigo-50/40 p-6 shadow-2xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              AI Shopping Copilot
            </div>
            <h2 className="mt-3 font-display text-xl font-bold text-slate-950">
              Ask before you buy—get data-backed answers
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Find the best option under a budget, compare two products head-to-head, or verify if
              today’s price beats its 90-day average.
            </p>

            <div className="mt-4 space-y-2">
              {AI_STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => openCopilot({ prompt })}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-teal-400 hover:text-teal-900 cursor-pointer"
                >
                  <span className="truncate">{prompt}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                </button>
              ))}
            </div>
          </div>

          {/* Price History & Chrome Extension Companion */}
          <div className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                <LineChart className="h-3.5 w-3.5 text-emerald-600" />
                Price History &amp; Browser Extension
              </div>
              <h2 className="mt-3 font-display text-xl font-bold text-slate-950">
                Shop with ShopWell directly on marketplace pages
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Verify whether a festive discount is genuine using 1-year price charts, set target
                price alerts in your Watchlist, or use the Chrome extension while browsing Amazon,
                Flipkart, Myntra, and Meesho.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                to="/watchlist"
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
              >
                <div className="text-xs font-semibold text-slate-900">Watchlist &amp; Alerts</div>
                <div className="mt-1 text-xs text-slate-500">
                  Track target thresholds and monitor price drops over time.
                </div>
              </Link>

              <Link
                to="/extension"
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Puzzle className="h-3.5 w-3.5 text-teal-600" />
                  Chrome Extension MV3
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Test live marketplace URL detection and popup preview.
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
