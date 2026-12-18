import { useState } from 'react'
import {
  Bell,
  Bookmark,
  Check,
  ChevronRight,
  GitCompareArrows,
  Globe,
  MapPin,
  Store,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { SectionHeader } from '@/components/common/SectionHeader'
import { EmptyState, ErrorState } from '@/components/common/StateFeedback'
import { VerdictBadge } from '@/components/common/VerdictBadge'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { NearbyStoresComparison } from '@/features/comparison/NearbyStoresComparison'
import { OnlineComparisonTable } from '@/features/comparison/OnlineComparisonTable'
import { BuyWaitVerdictCard } from '@/features/intelligence/BuyWaitVerdictCard'
import { PriceHistoryChart } from '@/features/intelligence/PriceHistoryChart'
import { useProductDetail } from '@/hooks/useShopwellQueries'
import { cn } from '@/lib/utils'
import { useCompareStore } from '@/stores/compareStore'
import { useLocationStore } from '@/stores/locationStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { calculateDiscountPercent, formatINR } from '@/utils/format'

export function ProductDetailPage() {
  const navigate = useNavigate()
  const { slug } = useParams<{ slug: string }>()
  const selectedLocation = useLocationStore((s) => s.selectedLocation)

  const { data: product, isLoading, isError, refetch } = useProductDetail(slug, selectedLocation.id)

  const watchEntry = useWatchlistStore((s) => s.items.find((i) => i.slug === slug))
  const toggleWatchlist = useWatchlistStore((s) => s.toggleItem)
  const setTargetPrice = useWatchlistStore((s) => s.setTargetPrice)

  const isCompared = useCompareStore((s) => (slug ? s.slugs.includes(slug) : false))
  const toggleCompare = useCompareStore((s) => s.toggleSlug)

  const [alertModalOpen, setAlertModalOpen] = useState(false)
  const [targetInput, setTargetInput] = useState('')

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-96 w-full rounded-3xl" />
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
          description="We could not locate this product in the current demonstration catalog."
          actionLabel="Browse products"
          onAction={() => navigate('/search')}
        />
      </div>
    )
  }

  const inStockOnline = product.onlineOffers.filter((o) => o.inStock)
  const bestOnline = inStockOnline[0] ?? product.onlineOffers[0] ?? null
  const bestNearby = product.physicalOffers[0] ?? null

  const lowestOnlinePrice = bestOnline ? bestOnline.totalPrice : null
  const lowestNearbyPrice = bestNearby ? bestNearby.inStorePrice : null

  const overallLowest =
    lowestOnlinePrice !== null && lowestNearbyPrice !== null
      ? Math.min(lowestOnlinePrice, lowestNearbyPrice)
      : (lowestOnlinePrice ?? lowestNearbyPrice ?? product.mrp)

  const bestIsNearby =
    lowestNearbyPrice !== null &&
    (lowestOnlinePrice === null || lowestNearbyPrice < lowestOnlinePrice)

  const bestChannelLabel = bestIsNearby
    ? `${bestNearby!.storeName} (${selectedLocation.city})`
    : bestOnline
      ? bestOnline.marketplaceName
      : 'N/A'

  const savingsPct = calculateDiscountPercent(product.mrp, overallLowest)

  function openTargetModal() {
    if (!watchEntry) {
      toggleWatchlist(product!.slug, overallLowest)
    }
    setTargetInput(
      String(watchEntry?.targetPrice ?? Math.round((overallLowest * 0.94) / 100) * 100),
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
      {/* Minimal Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
        <Link to="/" className="hover:text-neutral-950">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={`/search?category=${product.category}`} className="hover:text-neutral-950">
          {product.categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-neutral-900">{product.name}</span>
      </nav>

      {/* Apple-inspired Product Showcase */}
      <section className="surface-card grid gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-[440px_1fr]">
        <ProductImage
          src={product.imageUrl}
          category={product.category}
          alt={product.name}
          className="h-72 w-full rounded-2xl sm:h-96 lg:h-full lg:min-h-[380px]"
        />

        <div className="flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500">
                {product.brand} · {product.categoryLabel}
              </span>
              <VerdictBadge
                verdict={product.intelligence.verdict}
                confidence={product.intelligence.confidence}
              />
            </div>

            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              {product.shortDescription}
            </p>

            {/* Clean Key Specs */}
            <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 border-y border-neutral-100 py-4 sm:grid-cols-2">
              {product.specs.map((spec) => (
                <div key={spec.label}>
                  <dt className="text-[11px] font-medium text-neutral-400">{spec.label}</dt>
                  <dd className="mt-0.5 text-xs font-medium text-neutral-900">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Clear Best Buying Option + Channel Breakdown */}
          <div className="mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-3xl font-semibold tracking-tight text-neutral-950">
                    {formatINR(overallLowest)}
                  </span>
                  {product.mrp > overallLowest && (
                    <span className="tabular-nums text-sm text-neutral-400 line-through">
                      {formatINR(product.mrp)}
                    </span>
                  )}
                  {savingsPct > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Save {savingsPct}%
                    </span>
                  )}
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Best buying option {bestIsNearby ? 'nearby' : 'online'}:{' '}
                  <strong className="font-semibold text-neutral-950">{bestChannelLabel}</strong>
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div
                className={cn(
                  'rounded-2xl p-4 ring-1 transition-colors',
                  !bestIsNearby
                    ? 'bg-emerald-50/40 ring-emerald-600/20'
                    : 'bg-neutral-50/80 ring-black/[0.06]',
                )}
              >
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Globe className="h-3.5 w-3.5" />
                    Online ({product.onlineOffers.length} sources)
                  </span>
                  {!bestIsNearby && (
                    <span className="font-semibold text-emerald-700">Best price</span>
                  )}
                </div>
                <div className="mt-1.5 tabular-nums text-xl font-semibold text-neutral-950">
                  {lowestOnlinePrice !== null ? formatINR(lowestOnlinePrice) : '—'}
                </div>
                <div className="mt-0.5 truncate text-xs text-neutral-500">
                  {bestOnline
                    ? `${bestOnline.marketplaceName} · ${bestOnline.deliveryEstimate}`
                    : 'No online offers'}
                </div>
              </div>

              <div
                className={cn(
                  'rounded-2xl p-4 ring-1 transition-colors',
                  bestIsNearby
                    ? 'bg-emerald-50/40 ring-emerald-600/20'
                    : 'bg-neutral-50/80 ring-black/[0.06]',
                )}
              >
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {selectedLocation.city} ({product.physicalOffers.length} stores)
                  </span>
                  {bestIsNearby && (
                    <span className="font-semibold text-emerald-700">Best price</span>
                  )}
                </div>
                <div className="mt-1.5 tabular-nums text-xl font-semibold text-neutral-950">
                  {lowestNearbyPrice !== null ? formatINR(lowestNearbyPrice) : '—'}
                </div>
                <div className="mt-0.5 truncate text-xs text-neutral-500">
                  {bestNearby
                    ? `${bestNearby.storeName} · ${bestNearby.distanceKm} km`
                    : 'No nearby stock'}
                </div>
              </div>
            </div>

            {/* Clean Action Row */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant={watchEntry ? 'default' : 'outline'}
                className={cn(
                  'rounded-full px-5',
                  watchEntry ? 'bg-neutral-950 hover:bg-neutral-800' : '',
                )}
                onClick={() => toggleWatchlist(product.slug, overallLowest)}
              >
                <Bookmark className={`h-4 w-4 ${watchEntry ? 'fill-current' : ''}`} />
                {watchEntry ? 'Saved to Watchlist' : 'Save to Watchlist'}
              </Button>

              <Button type="button" variant="outline" className="rounded-full" onClick={openTargetModal}>
                <Bell className="h-4 w-4 text-emerald-600" />
                {watchEntry?.targetPrice
                  ? `Alert: ${formatINR(watchEntry.targetPrice)}`
                  : 'Price Alert'}
              </Button>

              <Button
                type="button"
                variant={isCompared ? 'secondary' : 'outline'}
                className="rounded-full"
                onClick={() => toggleCompare(product.slug)}
              >
                {isCompared ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <GitCompareArrows className="h-4 w-4" />
                )}
                {isCompared ? 'Comparing' : 'Compare'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Omnichannel Comparison Tables */}
      <section className="mt-12">
        <SectionHeader
          title="Compare All Buying Options"
          description={`Online marketplaces compared alongside chains and independent shops in ${selectedLocation.city}`}
        />

        <Tabs defaultValue="all">
          <TabsList className="rounded-full bg-neutral-100 p-1">
            <TabsTrigger value="all" className="rounded-full px-4">
              All ({product.onlineOffers.length + product.physicalOffers.length})
            </TabsTrigger>
            <TabsTrigger value="online" className="rounded-full px-4">
              <Globe className="mr-1.5 h-3.5 w-3.5" />
              Online ({product.onlineOffers.length})
            </TabsTrigger>
            <TabsTrigger value="nearby" className="rounded-full px-4">
              <Store className="mr-1.5 h-3.5 w-3.5" />
              {selectedLocation.city} Stores ({product.physicalOffers.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-5 space-y-6">
            <OnlineComparisonTable productName={product.name} offers={product.onlineOffers} />
            <NearbyStoresComparison
              productName={product.name}
              offers={product.physicalOffers}
              lowestOnlinePrice={lowestOnlinePrice}
            />
          </TabsContent>

          <TabsContent value="online" className="mt-5">
            <OnlineComparisonTable productName={product.name} offers={product.onlineOffers} />
          </TabsContent>

          <TabsContent value="nearby" className="mt-5">
            <NearbyStoresComparison
              productName={product.name}
              offers={product.physicalOffers}
              lowestOnlinePrice={lowestOnlinePrice}
            />
          </TabsContent>
        </Tabs>
      </section>

      {/* Price Intelligence & Forecast */}
      <section className="mt-12">
        <SectionHeader
          title="Price History & 30-Day Forecast"
          description="Historical lows across online and local channels with Buy Now vs. Wait guidance"
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
          <BuyWaitVerdictCard intelligence={product.intelligence} />
          <PriceHistoryChart intelligence={product.intelligence} />
        </div>
      </section>

      {/* Target Price Alert Modal */}
      <Dialog open={alertModalOpen} onOpenChange={setAlertModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Target Price Alert</DialogTitle>
            <DialogDescription>
              Track <strong>{product.name}</strong> in your watchlist. Target thresholds save
              locally now and connect to notifications when the backend is added.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveTargetAlert} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="target-price-input"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Target Price (INR) — Current lowest is {formatINR(overallLowest)}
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
              <Button type="submit">Save Alert</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
