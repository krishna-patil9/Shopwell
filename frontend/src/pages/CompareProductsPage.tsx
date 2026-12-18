import { X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { LocationPill } from '@/components/common/LocationPill'
import { PageHeader } from '@/components/common/PageHeader'
import { ProductImage } from '@/components/common/ProductImage'
import { EmptyState } from '@/components/common/StateFeedback'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useProductsBySlugs } from '@/hooks/useShopwellQueries'
import { toProductSummary } from '@/services/api/mockClient'
import { useCompareStore } from '@/stores/compareStore'
import { useLocationStore } from '@/stores/locationStore'
import { formatINR } from '@/utils/format'

export function CompareProductsPage() {
  const navigate = useNavigate()
  const selectedLocation = useLocationStore((s) => s.selectedLocation)
  const slugs = useCompareStore((s) => s.slugs)
  const removeSlug = useCompareStore((s) => s.removeSlug)
  const clear = useCompareStore((s) => s.clear)

  const { data: products = [], isLoading } = useProductsBySlugs(slugs, selectedLocation.id)
  const summaries = products.map((p) => ({
    raw: p,
    summary: toProductSummary(p, selectedLocation.id),
  }))

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Compare Models"
        description={
          <span>
            Side-by-side prices, specs, and Buy/Wait intelligence for{' '}
            <LocationPill variant="inline" /> (up to 3 models).
          </span>
        }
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
        <Skeleton className="h-96 w-full rounded-3xl" />
      ) : (
        <div className="surface-card overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100">
                <th className="w-48 p-5 text-xs font-medium text-neutral-400">
                  Attribute
                </th>
                {summaries.map(({ summary }) => (
                  <th key={summary.slug} className="p-5 align-top">
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Remove ${summary.name} from compare`}
                        onClick={() => removeSlug(summary.slug)}
                        className="absolute right-0 top-0 rounded-full p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <Link to={`/products/${summary.slug}`} className="block pr-6">
                        <ProductImage
                          src={summary.imageUrl}
                          category={summary.category}
                          alt={summary.name}
                          className="mb-3 h-36 w-full rounded-2xl"
                        />
                        <div className="text-xs font-medium text-neutral-500">{summary.brand}</div>
                        <div className="mt-0.5 text-sm font-semibold text-neutral-950 hover:text-emerald-700">
                          {summary.name}
                        </div>
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100">
              <tr>
                <td className="p-5 font-medium text-neutral-500">Lowest Overall</td>
                {summaries.map(({ summary }) => (
                  <td
                    key={summary.slug}
                    className="p-5 tabular-nums text-lg font-semibold text-neutral-950"
                  >
                    {formatINR(summary.overallLowestPrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">Best Online</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5 tabular-nums font-medium text-neutral-800">
                    {summary.lowestOnlinePrice !== null
                      ? formatINR(summary.lowestOnlinePrice)
                      : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">
                  Best in {selectedLocation.city}
                </td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5 tabular-nums font-medium text-neutral-800">
                    {summary.lowestNearbyPrice !== null
                      ? formatINR(summary.lowestNearbyPrice)
                      : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">Best Source</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5 text-neutral-700">
                    {summary.bestSourceName}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">Savings vs MRP</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5 font-semibold text-emerald-700">
                    {summary.savingsVsMrpPercent}% off ({formatINR(summary.mrp)})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">Price Signal</td>
                {summaries.map(({ summary }) => (
                  <td key={summary.slug} className="p-5">
                    <VerdictBadge verdict={summary.verdict} confidence={summary.confidence} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">90-Day Average</td>
                {summaries.map(({ raw }) => (
                  <td key={raw.slug} className="p-5 tabular-nums text-neutral-700">
                    {formatINR(raw.intelligence.metrics.avg90d)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-neutral-500">1-Year Low</td>
                {summaries.map(({ raw }) => (
                  <td key={raw.slug} className="p-5 tabular-nums font-medium text-emerald-700">
                    {formatINR(raw.intelligence.metrics.allTimeLow)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 align-top font-medium text-neutral-500">Specifications</td>
                {summaries.map(({ raw }) => (
                  <td key={raw.slug} className="p-5 align-top">
                    <ul className="space-y-1.5 text-xs text-neutral-600">
                      {raw.specs.map((spec) => (
                        <li key={spec.label}>
                          <span className="font-medium text-neutral-800">{spec.label}:</span>{' '}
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
