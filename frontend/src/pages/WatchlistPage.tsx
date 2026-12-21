import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { ProductImage } from '@/components/common/ProductImage'
import { EmptyState } from '@/components/common/StateFeedback'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useProductsBySlugs } from '@/hooks/useShopwellQueries'
import { toProductSummary } from '@/services/api/mockClient'
import { useWatchlistStore } from '@/stores/watchlistStore'
import { formatINR, formatShortDate } from '@/utils/format'

export function WatchlistPage() {
  const navigate = useNavigate()
  const items = useWatchlistStore((s) => s.items)
  const hydrateFromApi = useWatchlistStore((s) => s.hydrateFromApi)
  const removeItem = useWatchlistStore((s) => s.removeItem)
  const setTargetPrice = useWatchlistStore((s) => s.setTargetPrice)

  useEffect(() => {
    void hydrateFromApi()
  }, [hydrateFromApi])

  const [editingSlug, setEditingSlug] = useState<string | null>(null)
  const [targetDraft, setTargetDraft] = useState('')

  const slugs = items.map((i) => i.slug)
  const { data: products = [], isLoading } = useProductsBySlugs(slugs)

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Watchlist & Price Alerts"
        description="Track your saved products across online marketplaces and configure desired target price thresholds."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link to="/search">Add Products</Link>
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          title="Your watchlist is empty"
          description="Save laptops, phones, audio gear, or everyday essentials to monitor price drops and Buy/Wait verdicts."
          actionLabel="Discover products"
          onAction={() => navigate('/search')}
        />
      ) : isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: items.length }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((entry) => {
            const product = products.find((p) => p.slug === entry.slug)
            if (!product) return null
            const summary = toProductSummary(product)
            const delta = summary.lowestOnlinePrice - entry.savedPrice
            const targetMet =
              entry.targetPrice !== undefined && summary.lowestOnlinePrice <= entry.targetPrice

            return (
              <div
                key={entry.slug}
                className="shopwell-card flex flex-col gap-5 rounded-2xl p-5 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-start gap-4">
                  <Link to={`/products/${summary.slug}`} className="shrink-0">
                    <ProductImage
                      src={summary.imageUrl}
                      category={summary.category}
                      alt={summary.name}
                      className="h-24 w-28 rounded-xl"
                    />
                  </Link>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {summary.brand} · {summary.categoryLabel}
                      </span>
                      <VerdictBadge verdict={summary.verdict} compact />
                      {targetMet && (
                        <Badge variant="emerald">
                          <CheckCircle2 className="h-3 w-3" />
                          Target Reached
                        </Badge>
                      )}
                    </div>

                    <Link to={`/products/${summary.slug}`}>
                      <h2 className="mt-1 text-base font-semibold text-slate-950 hover:text-teal-700">
                        {summary.name}
                      </h2>
                    </Link>

                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        Saved {formatShortDate(entry.addedAt)} at {formatINR(entry.savedPrice)}
                      </span>
                      <span>Lowest on: {summary.bestMarketplaceName}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {editingSlug === entry.slug ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            const val = Number(targetDraft)
                            setTargetPrice(entry.slug, val > 0 ? Math.round(val) : undefined)
                            setEditingSlug(null)
                          }}
                          className="flex items-center gap-2"
                        >
                          <Input
                            type="number"
                            min={100}
                            step={100}
                            value={targetDraft}
                            onChange={(e) => setTargetDraft(e.target.value)}
                            className="h-8 w-36 rounded-full text-xs"
                            placeholder="Target ₹"
                          />
                          <Button type="submit" size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700">
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="rounded-full"
                            onClick={() => setEditingSlug(null)}
                          >
                            Cancel
                          </Button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlug(entry.slug)
                            setTargetDraft(
                              String(
                                entry.targetPrice ??
                                  Math.round((summary.lowestOnlinePrice * 0.94) / 100) * 100,
                              ),
                            )
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/80 cursor-pointer"
                        >
                          <Bell className="h-3.5 w-3.5 text-teal-600" />
                          {entry.targetPrice
                            ? `Alert Target: ${formatINR(entry.targetPrice)}`
                            : 'Set Price Alert'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 md:border-t-0 md:pt-0">
                  <div className="text-left md:text-right">
                    <div className="text-xs text-slate-500">Lowest online now</div>
                    <div className="tabular-nums text-2xl font-bold text-slate-950">
                      {formatINR(summary.lowestOnlinePrice)}
                    </div>
                    {delta !== 0 ? (
                      <div
                        className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium ${
                          delta < 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {delta < 0 ? (
                          <>
                            <TrendingDown className="h-3.5 w-3.5" />
                            Down {formatINR(Math.abs(delta))}
                          </>
                        ) : (
                          <>
                            <TrendingUp className="h-3.5 w-3.5" />
                            Up {formatINR(delta)}
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">Unchanged</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button asChild size="sm" variant="outline" className="rounded-full">
                      <Link to={`/products/${summary.slug}`}>Inspect</Link>
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${summary.name} from watchlist`}
                      onClick={() => removeItem(entry.slug)}
                      className="rounded-full text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
