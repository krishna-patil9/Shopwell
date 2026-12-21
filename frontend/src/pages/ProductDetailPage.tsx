import { useState } from 'react'
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  GitCompareArrows,
  Sparkles,
  Star,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { SectionHeader } from '@/components/common/SectionHeader'
import { EmptyState, ErrorState } from '@/components/common/StateFeedback'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { OnlineComparisonTable } from '@/features/comparison/OnlineComparisonTable'
import { BuyWaitVerdictCard } from '@/features/intelligence/BuyWaitVerdictCard'
import { PriceHistoryChart } from '@/features/intelligence/PriceHistoryChart'
import { useProductDetail } from '@/hooks/useShopwellQueries'
import { cn } from '@/lib/utils'
import { useCompareStore } from '@/stores/compareStore'
import { useCopilotStore } from '@/stores/copilotStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { calculateDiscountPercent, formatINR } from '@/utils/format'

function TimingScoreGauge({ score, verdict }: { score: number; verdict: string }) {
  const clamped = Math.max(0, Math.min(100, score))
  const angleDeg = -90 + (clamped / 100) * 180
  const color = verdict === 'BUY_NOW' ? '#059669' : verdict === 'WAIT' ? '#d97706' : '#475569'

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 180 105" className="h-24 w-44">
        <path
          d="M 20 90 A 70 70 0 0 1 160 90"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 20 90 A 70 70 0 0 1 65 25"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="12"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        <path
          d="M 115 25 A 70 70 0 0 1 160 90"
          fill="none"
          stroke="#10b981"
          strokeWidth="12"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <g transform={`translate(90, 90) rotate(${angleDeg})`}>
          <line x1="0" y1="0" x2="0" y2="-56" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx="0" cy="0" r="5" fill={color} />
        </g>
      </svg>
      <div className="-mt-2 text-center">
        <span className="tabular-nums text-sm font-bold text-slate-900">
          Deal Score {clamped}/100
        </span>
      </div>
    </div>
  )
}

export function ProductDetailPage() {
  const navigate = useNavigate()
  const { slug } = useParams<{ slug: string }>()
  const { data: product, isLoading, isError, refetch } = useProductDetail(slug)

  const watchEntry = useWatchlistStore((s) => s.items.find((i) => i.slug === slug))
  const toggleWatchlist = useWatchlistStore((s) => s.toggleItem)
  const setTargetPrice = useWatchlistStore((s) => s.setTargetPrice)

  const isCompared = useCompareStore((s) => (slug ? s.slugs.includes(slug) : false))
  const toggleCompare = useCompareStore((s) => s.toggleSlug)
  const openCopilot = useCopilotStore((s) => s.openCopilot)

  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [alertModalOpen, setAlertModalOpen] = useState(false)
  const [targetInput, setTargetInput] = useState('')

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-[460px] w-full rounded-3xl" />
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState onRetry={() => refetch()} />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Product not found"
          description="We could not locate this product in the current catalog."
          actionLabel="Browse products"
          onAction={() => navigate('/search')}
        />
      </div>
    )
  }

  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : [
          {
            id: `${product.id}-primary`,
            imageUrl: product.imageUrl,
            altText: product.name,
            sourceType: 'demo_studio',
            sourceProvider: 'ShopWell Demo Studio',
            isPrimary: true,
            displayOrder: 0,
          },
        ]

  const activeImage = galleryImages[selectedImageIdx] ?? galleryImages[0]
  const inStockOnline = product.onlineOffers.filter((o) => o.inStock)
  const bestOffer = inStockOnline[0] ?? product.onlineOffers[0] ?? null
  const lowestOnlinePrice = bestOffer ? bestOffer.totalPrice : product.mrp
  const savingsPct = calculateDiscountPercent(product.mrp, lowestOnlinePrice)

  const avg90 = product.intelligence.metrics.avg90d
  const vsAvgPct = avg90 > 0 ? Math.round(((lowestOnlinePrice - avg90) / avg90) * 1000) / 10 : 0
  const gaugeScore = Math.round(product.intelligence.confidence * 100)

  function openTargetModal() {
    if (!watchEntry) {
      toggleWatchlist(product!.slug, lowestOnlinePrice)
    }
    setTargetInput(
      String(watchEntry?.targetPrice ?? Math.round((lowestOnlinePrice * 0.94) / 100) * 100),
    )
    setAlertModalOpen(true)
  }

  function saveTargetAlert(e: React.FormEvent) {
    e.preventDefault()
    const num = Number(targetInput)
    if (product && Number.isFinite(num) && num > 0) {
      setTargetPrice(product.slug, Math.round(num))
    }
    setAlertModalOpen(false)
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Back + Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <Link to="/" className="hover:text-slate-950">
          Home
        </Link>
        <span>/</span>
        <Link to={`/search?category=${product.category}`} className="hover:text-slate-950">
          {product.categoryLabel}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-slate-900">{product.name}</span>
      </div>

      {/* 3-Column Product Showcase (Gallery + Marketplace Comparison + Price Intelligence) */}
      <section className="shopwell-card grid gap-6 rounded-3xl p-6 lg:grid-cols-[360px_1fr_340px]">
        {/* Column 1: Gallery + Thumbnails */}
        <div>
          <ProductImage
            src={activeImage.imageUrl}
            category={product.category}
            alt={activeImage.altText}
            className="aspect-square w-full rounded-2xl border border-slate-100"
          />

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {galleryImages.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedImageIdx(idx)}
                className={cn(
                  'relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#F3F5F8] transition-all cursor-pointer',
                  selectedImageIdx === idx
                    ? 'border-teal-600 shadow-xs'
                    : 'border-transparent hover:border-slate-300',
                )}
                title={img.marketplaceName ?? img.sourceProvider}
              >
                <img
                  src={img.imageUrl}
                  alt={img.altText}
                  className="h-full w-full object-contain p-1"
                />
                {img.marketplaceName && (
                  <span className="absolute inset-x-0 bottom-0 truncate bg-slate-950/75 px-1 py-0.5 text-[9px] font-medium text-white">
                    {img.marketplaceName}
                  </span>
                )}
              </button>
            ))}
          </div>

          <p className="mt-2 text-[11px] text-slate-400">
            Asset source: {activeImage.sourceProvider}
          </p>
        </div>

        {/* Column 2: Product Information & Marketplace Comparison */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{product.brand}</Badge>
              <Badge variant="outline">{product.categoryLabel}</Badge>
              <Badge variant="default" className="text-[11px]">
                Demo Marketplace Data
              </Badge>
            </div>

            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-slate-950">
              {product.name}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">{product.shortDescription}</p>

            {/* Verified Rating (strictly only when non-null) */}
            {product.rating != null && product.reviewCount != null && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="font-semibold text-slate-900">{product.rating.toFixed(1)}</span>
                <span className="text-slate-500">({product.reviewCount} verified reviews)</span>
              </div>
            )}

            {/* Price & Best Marketplace */}
            <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
              <span className="tabular-nums text-3xl font-bold tracking-tight text-slate-950">
                {formatINR(lowestOnlinePrice)}
              </span>
              {product.mrp > lowestOnlinePrice && (
                <span className="tabular-nums text-sm text-slate-400 line-through">
                  {formatINR(product.mrp)}
                </span>
              )}
              {savingsPct > 0 && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {savingsPct}% OFF
                </span>
              )}
            </div>

            {bestOffer && (
              <p className="mt-1 text-xs text-slate-600">
                Cheapest listing on{' '}
                <strong className="font-semibold text-emerald-700">
                  {bestOffer.marketplaceName}
                </strong>{' '}
                · {bestOffer.deliveryEstimate}
              </p>
            )}

            {/* Action Row */}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                variant={watchEntry ? 'default' : 'outline'}
                size="sm"
                className="rounded-xl"
                onClick={() => toggleWatchlist(product.slug, lowestOnlinePrice)}
              >
                <Bookmark className={`h-3.5 w-3.5 ${watchEntry ? 'fill-current' : ''}`} />
                {watchEntry ? 'Saved' : 'Save to Watchlist'}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={openTargetModal}
              >
                <Bell className="h-3.5 w-3.5 text-teal-600" />
                {watchEntry?.targetPrice
                  ? `Alert: ${formatINR(watchEntry.targetPrice)}`
                  : 'Price Alert'}
              </Button>

              <Button
                type="button"
                variant={isCompared ? 'secondary' : 'outline'}
                size="sm"
                className="rounded-xl"
                onClick={() => toggleCompare(product.slug)}
              >
                {isCompared ? <Check className="h-3.5 w-3.5" /> : <GitCompareArrows className="h-3.5 w-3.5" />}
                {isCompared ? 'Comparing' : 'Compare'}
              </Button>

              <Button
                type="button"
                size="sm"
                className="rounded-xl bg-teal-600 hover:bg-teal-700"
                onClick={() =>
                  openCopilot({
                    productSlug: product.slug,
                    prompt: `Is ${product.name} worth buying right now and which marketplace has the lowest price?`,
                  })
                }
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask AI Copilot
              </Button>
            </div>

            {/* Compact Marketplace Comparison List */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Compare {product.onlineOffers.length} Online Marketplaces
                </h2>
                <a href="#all-offers" className="text-xs font-medium text-teal-700 hover:underline">
                  Full breakdown ↓
                </a>
              </div>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-slate-50/40">
                {product.onlineOffers.map((offer, idx) => {
                  const isCheapest = idx === 0 && offer.inStock
                  return (
                    <div
                      key={offer.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                        isCheapest ? 'bg-emerald-50/50' : ''
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-700">
                          {offer.marketplaceName.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                            <span className="truncate">{offer.marketplaceName}</span>
                            {isCheapest && (
                              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                Cheapest
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">{offer.deliveryEstimate}</div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="tabular-nums text-sm font-bold text-slate-950">
                          {formatINR(offer.totalPrice)}
                        </span>
                        <a
                          href="#all-offers"
                          className="text-slate-400 hover:text-teal-700"
                          title="Inspect offer details"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Key Specs */}
            <dl className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 text-xs">
              {product.specs.map((spec) => (
                <div key={spec.label} className="rounded-xl bg-slate-50 px-3 py-2">
                  <dt className="text-[11px] text-slate-400">{spec.label}</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Column 3: Price Insights & Timing Gauge */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Deal Scanner
              </span>
              <VerdictBadge verdict={product.intelligence.verdict} compact />
            </div>

            <div className="mt-3">
              <TimingScoreGauge score={gaugeScore} verdict={product.intelligence.verdict} />
            </div>

            <div
              className={cn(
                'mt-4 rounded-xl border p-3 text-xs',
                product.intelligence.verdict === 'BUY_NOW'
                  ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                  : product.intelligence.verdict === 'WAIT'
                    ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                    : 'border-slate-200 bg-white text-slate-800',
              )}
            >
              <div className="font-semibold">{product.intelligence.headline}</div>
              <p className="mt-1 opacity-85">{product.intelligence.summary}</p>
            </div>

            {/* Price Movement Breakdown */}
            <div className="mt-4 space-y-2.5 border-t border-slate-200/80 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Current lowest online</span>
                <span className="tabular-nums font-semibold text-slate-950">
                  {formatINR(lowestOnlinePrice)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">90-day average</span>
                <span className="tabular-nums font-medium text-slate-800">{formatINR(avg90)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Lowest recorded (1Y)</span>
                <span className="tabular-nums font-semibold text-emerald-700">
                  {formatINR(product.intelligence.metrics.allTimeLow)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">vs. 90-day average</span>
                <span
                  className={cn(
                    'tabular-nums font-semibold',
                    vsAvgPct <= 0 ? 'text-emerald-700' : 'text-amber-700',
                  )}
                >
                  {vsAvgPct > 0 ? `+${vsAvgPct}%` : `${vsAvgPct}%`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">30-day forecast low</span>
                <span className="tabular-nums font-medium text-slate-800">
                  {formatINR(product.intelligence.metrics.predicted30dLow)}
                </span>
              </div>
            </div>

            <ul className="mt-4 space-y-1.5 border-t border-slate-200/80 pt-3.5 text-[11px] text-slate-600">
              {product.intelligence.rationale.slice(0, 3).map((r) => (
                <li key={r} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 border-t border-slate-200/80 pt-4">
            <Button
              type="button"
              className="w-full rounded-xl bg-teal-600 hover:bg-teal-700"
              onClick={openTargetModal}
            >
              <Bell className="h-3.5 w-3.5" />
              Set Price Drop Alert
            </Button>
          </div>
        </aside>
      </section>

      {/* Full Marketplace Table */}
      <section id="all-offers" className="mt-10">
        <SectionHeader
          title="All Marketplace Listings"
          description="Transparent seller notes, delivery estimates, and landed prices across Indian marketplaces"
        />
        <OnlineComparisonTable
          productSlug={product.slug}
          productName={product.name}
          offers={product.onlineOffers}
        />
      </section>

      {/* Price History Chart & Intelligence Summary */}
      <section className="mt-10">
        <SectionHeader
          title="Price History & 30-Day Trend"
          description="Track whether today's price is genuinely low compared to historical averages"
        />

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <PriceHistoryChart intelligence={product.intelligence} />
          <BuyWaitVerdictCard intelligence={product.intelligence} />
        </div>
      </section>

      {/* Target Price Alert Modal */}
      <Dialog open={alertModalOpen} onOpenChange={setAlertModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Price Alert</DialogTitle>
            <DialogDescription>
              Save <strong>{product.name}</strong> to your Watchlist with a desired target price.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveTargetAlert} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="target-price-input"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Target Price (INR) — Current lowest is {formatINR(lowestOnlinePrice)}
              </label>
              <Input
                id="target-price-input"
                type="number"
                min={100}
                step={100}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAlertModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-teal-600 hover:bg-teal-700">
                Save Alert
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
