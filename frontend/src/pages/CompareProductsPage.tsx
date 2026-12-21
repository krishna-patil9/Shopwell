import { X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { ProductImage } from '@/components/common/ProductImage'
import { EmptyState } from '@/components/common/StateFeedback'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useProductsBySlugs } from '@/hooks/useShopwellQueries'
import { toProductSummary } from '@/services/api/mockClient'
import { useCompareStore } from '@/stores/compareStore'
import { formatINR } from '@/utils/format'

export function CompareProductsPage() {
  const navigate = useNavigate()
  const slugs = useCompareStore((s) => s.slugs)
  const removeSlug = useCompareStore((s) => s.removeSlug)
  const clear = useCompareStore((s) => s.clear)

  const { data: products = [], isLoading } = useProductsBySlugs(slugs)
  const summaries = products.map((p) => ({
    raw: p,
    summary: toProductSummary(p),
  }))

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Side-by-Side Comparison & Price History"
        description="Compare up to 3 product models across lowest marketplace price, historical lows, and specifications."
        actions={
          slugs.length > 0 ? (
            <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={clear}>
              Clear All
            </Button>
          ) : undefined
        }
      />

      {slugs.length === 0 ? (
        <EmptyState
          title="No products selected to compare"
          description="Use the Compare button on any product card to place up to 3 models side by side."
          actionLabel="Browse products"
          onAction={() => navigate('/search')}
        />
      ) : isLoading ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : (
        <div className="shopwell-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="w-48 p-5 text-xs font-medium text-slate-400">Attribute</th>
                {summaries.map(({ summary }) => (
                  <th key={summary.slug} className="p-5 align-top">
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Remove ${summary.name} from compare`}
                        onClick={() => removeSlug(summary.slug)}
                        className="absolute right-0 top-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <Link to={`/products/${summary.slug}`} className="block pr-6">
                        <ProductImage
                          src={summary.imageUrl}
                          category={summary.category}
                          alt={summary.name}
                          className="mb-3 h-36 w-full rounded-xl"
                        />
                        <div className="text-xs font-medium text-slate-500">{summary.brand}</div>
                        <div className="mt-0.5 text-sm font-semibold text-slate-950 hover:text-teal-700">
                          {summary.name}
                        </div>
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-5 font-medium text-slate-500">Lowest Online Price</td>
                {summaries.map(({ summary }) => (
                  <td
                    key={summary.slug}
                    className="p-5 tabular-nums text-lg font-bold text-slate-950"
                  >
                    {formatINR(summary.lowestOnlinePrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-slate-500">Cheapest Marketplace</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5 font-medium text-slate-800">
                    {summary.bestMarketplaceName} ({summary.onlineOfferCount} offers)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-slate-500">Savings vs MRP</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5 font-semibold text-emerald-700">
                    {summary.savingsVsMrpPercent}% off ({formatINR(summary.mrp)})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-slate-500">Deal Signal</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5">
                    <VerdictBadge verdict={summary.verdict} confidence={summary.confidence} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-slate-500">90-Day Average</td>
                {summaries.map(({ raw }) => (
                  <td key={raw.slug} className="p-5 tabular-nums text-slate-700">
                    {formatINR(raw.intelligence.metrics.avg90d)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-slate-500">Lowest Recorded (1Y)</td>
                {summaries.map(({ raw }) => (
                  <td key={raw.slug} className="p-5 tabular-nums font-semibold text-emerald-700">
                    {formatINR(raw.intelligence.metrics.allTimeLow)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 align-top font-medium text-slate-500">Specifications</td>
                {summaries.map(({ raw }) => (
                  <td key={raw.slug} className="p-5 align-top">
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {raw.specs.map((spec) => (
                        <li key={spec.label}>
                          <span className="font-medium text-slate-800">{spec.label}:</span>{' '}
                          {spec.value}
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
