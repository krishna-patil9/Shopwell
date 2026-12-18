import { ArrowUpRight, Bookmark, Check, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { cn } from '@/lib/utils'
import { useCompareStore } from '@/stores/compareStore'
import { useLocationStore } from '@/stores/locationStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import type { ProductSummary } from '@/types/domain'
import { formatINR } from '@/utils/format'

interface ProductCardProps {
  product: ProductSummary
}

export function ProductCard({ product }: ProductCardProps) {
  const selectedCity = useLocationStore((s) => s.selectedLocation.city)
  const isWatched = useWatchlistStore((s) => s.items.some((i) => i.slug === product.slug))
  const toggleWatchlist = useWatchlistStore((s) => s.toggleItem)
  const isCompared = useCompareStore((s) => s.slugs.includes(product.slug))
  const toggleCompare = useCompareStore((s) => s.toggleSlug)

  const primarySpec = product.specs[0]?.value

  return (
    <article className="surface-card surface-card-hover group flex h-full flex-col justify-between rounded-3xl p-4">
      <div>
        {/* Studio Image Pedestal */}
        <div className="relative mb-4">
          <Link to={`/products/${product.slug}`} className="block">
            <ProductImage
              src={product.imageUrl}
              category={product.category}
              alt={product.name}
              className="h-52 w-full rounded-2xl"
              imgClassName="group-hover:scale-[1.03]"
            />
          </Link>

          {product.savingsVsMrpPercent > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs ring-1 ring-black/[0.06] backdrop-blur-md">
              Save {product.savingsVsMrpPercent}%
            </span>
          )}

          <button
            type="button"
            onClick={() => toggleWatchlist(product.slug, product.overallLowestPrice)}
            aria-label={
              isWatched
                ? `Remove ${product.name} from watchlist`
                : `Save ${product.name} to watchlist`
            }
            className={cn(
              'absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-2xs backdrop-blur-md transition-all cursor-pointer',
              isWatched
                ? 'bg-neutral-950 text-white'
                : 'bg-white/90 text-neutral-600 ring-1 ring-black/[0.06] hover:bg-white hover:text-neutral-950',
            )}
          >
            <Bookmark className={cn('h-3.5 w-3.5', isWatched && 'fill-current')} />
          </button>
        </div>

        {/* Metadata & Title */}
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-neutral-500">
            {product.brand} · {product.categoryLabel}
          </span>
          <VerdictBadge verdict={product.verdict} compact />
        </div>

        <Link to={`/products/${product.slug}`} className="block">
          <h3 className="line-clamp-2 min-h-[2.65rem] text-[15px] font-semibold leading-snug tracking-tight text-neutral-950 transition-colors group-hover:text-emerald-700">
            {product.name}
          </h3>
        </Link>

        {primarySpec && (
          <p className="mt-1 truncate text-xs text-neutral-500">{primarySpec}</p>
        )}

        {/* Prominent Hero Price & Best Option */}
        <div className="mt-4">
          <div className="flex items-baseline gap-2">
            <span className="tabular-nums text-[22px] font-semibold tracking-tight text-neutral-950">
              {formatINR(product.overallLowestPrice)}
            </span>
            {product.mrp > product.overallLowestPrice && (
              <span className="tabular-nums text-xs text-neutral-400 line-through">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>

          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-neutral-600">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            <span className="truncate">
              Best {product.bestChannel === 'nearby' ? `in ${selectedCity}` : 'online'}:{' '}
              <strong className="font-medium text-neutral-900">{product.bestSourceName}</strong>
            </span>
          </p>
        </div>

        {/* Clean Online vs Nearby Comparison Strip */}
        <div className="mt-3.5 grid grid-cols-2 divide-x divide-neutral-200/80 rounded-2xl bg-neutral-50/90 px-3 py-2.5">
          <div className="min-w-0 pr-2.5">
            <span className="block text-[11px] text-neutral-500">
              Online ({product.onlineOfferCount})
            </span>
            <span
              className={cn(
                'tabular-nums text-sm font-semibold',
                product.bestChannel === 'online' ? 'text-emerald-700' : 'text-neutral-900',
              )}
            >
              {product.lowestOnlinePrice !== null ? formatINR(product.lowestOnlinePrice) : '—'}
            </span>
          </div>

          <div className="min-w-0 pl-3">
            <span className="block truncate text-[11px] text-neutral-500">
              {selectedCity} ({product.nearbyStoreCount})
            </span>
            <span
              className={cn(
                'tabular-nums text-sm font-semibold',
                product.bestChannel === 'nearby' ? 'text-emerald-700' : 'text-neutral-900',
              )}
            >
              {product.lowestNearbyPrice !== null ? formatINR(product.lowestNearbyPrice) : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Quiet Footer Action */}
      <div className="mt-3.5 flex items-center justify-between border-t border-neutral-100 pt-3">
        <Link
          to={`/products/${product.slug}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 transition-colors hover:text-neutral-950"
        >
          <span>Compare offers</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        <button
          type="button"
          onClick={() => toggleCompare(product.slug)}
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
            isCompared
              ? 'bg-neutral-950 text-white'
              : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/80 hover:text-neutral-950',
          )}
        >
          {isCompared ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          <span>{isCompared ? 'Comparing' : 'Compare'}</span>
        </button>
      </div>
    </article>
  )
}
