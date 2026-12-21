import { ArrowUpRight, Bookmark, Check, Plus, Sparkles, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { cn } from '@/lib/utils'
import { useCompareStore } from '@/stores/compareStore'
import { useCopilotStore } from '@/stores/copilotStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import type { ProductSummary } from '@/types/domain'
import { formatINR } from '@/utils/format'

interface ProductCardProps {
  product: ProductSummary
}

export function ProductCard({ product }: ProductCardProps) {
  const isWatched = useWatchlistStore((s) => s.items.some((i) => i.slug === product.slug))
  const toggleWatchlist = useWatchlistStore((s) => s.toggleItem)
  const isCompared = useCompareStore((s) => s.slugs.includes(product.slug))
  const toggleCompare = useCompareStore((s) => s.toggleSlug)
  const openCopilot = useCopilotStore((s) => s.openCopilot)

  const primarySpec = product.specs[0]?.value
  const otherMarketplacesCount = Math.max(0, product.onlineOfferCount - 1)

  return (
    <article className="shopwell-card shopwell-card-interactive group flex h-full flex-col justify-between rounded-2xl p-4">
      <div>
        {/* Prominent 4:3 Product Image Area */}
        <div className="relative mb-3.5">
          <Link to={`/products/${product.slug}`} className="block">
            <ProductImage
              src={product.imageUrl}
              category={product.category}
              alt={product.name}
              className="aspect-[4/3] w-full rounded-xl"
              imgClassName="group-hover:scale-[1.03]"
            />
          </Link>

          {product.savingsVsMrpPercent > 0 && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs ring-1 ring-black/[0.06]">
              {product.savingsVsMrpPercent}% OFF
            </span>
          )}

          <button
            type="button"
            onClick={() => toggleWatchlist(product.slug, product.lowestOnlinePrice)}
            aria-label={
              isWatched
                ? `Remove ${product.name} from watchlist`
                : `Save ${product.name} to watchlist`
            }
            className={cn(
              'absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-2xs transition-colors cursor-pointer',
              isWatched
                ? 'bg-teal-600 text-white'
                : 'bg-white/95 text-slate-500 ring-1 ring-black/[0.06] hover:text-teal-700',
            )}
          >
            <Bookmark className={cn('h-3.5 w-3.5', isWatched && 'fill-current')} />
          </button>
        </div>

        {/* Brand / Category & Timing Signal */}
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-slate-500">
            {product.brand} · {product.categoryLabel}
          </span>
          <VerdictBadge verdict={product.verdict} compact />
        </div>

        {/* Product Name */}
        <Link to={`/products/${product.slug}`} className="block">
          <h3 className="line-clamp-2 min-h-[2.65rem] text-[15px] font-semibold leading-snug text-slate-950 transition-colors group-hover:text-teal-700">
            {product.name}
          </h3>
        </Link>

        {primarySpec && <p className="mt-1 truncate text-xs text-slate-500">{primarySpec}</p>}

        {/* Verified Rating (rendered strictly when available) */}
        {product.rating != null && product.reviewCount != null && (
          <div className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-slate-900">{product.rating.toFixed(1)}</span>
            <span className="text-slate-400">({product.reviewCount})</span>
          </div>
        )}

        {/* Prominent Price & Best Online Marketplace */}
        <div className="mt-3.5 rounded-xl bg-slate-50/90 p-3 border border-slate-100">
          <div className="flex items-baseline justify-between gap-2">
            <span className="tabular-nums text-[22px] font-bold tracking-tight text-slate-950">
              {formatINR(product.lowestOnlinePrice)}
            </span>
            {product.mrp > product.lowestOnlinePrice && (
              <span className="tabular-nums text-xs text-slate-400 line-through">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">
                Lowest on{' '}
                <strong className="font-semibold text-slate-900">
                  {product.bestMarketplaceName}
                </strong>
              </span>
            </span>
            {otherMarketplacesCount > 0 && (
              <span className="shrink-0 text-[11px] font-medium text-slate-400">
                +{otherMarketplacesCount} sites
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <Link
          to={`/products/${product.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800"
        >
          <span>Compare offers</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              openCopilot({
                productSlug: product.slug,
                prompt: `Is ${product.name} worth buying right now?`,
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-800 transition-colors hover:bg-teal-100 cursor-pointer"
          >
            <Sparkles className="h-3 w-3" />
            <span>Ask AI</span>
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(product.slug)}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
              isCompared
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-950',
            )}
          >
            {isCompared ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
            <span>{isCompared ? 'Added' : 'Compare'}</span>
          </button>
        </div>
      </div>
    </article>
  )
}
