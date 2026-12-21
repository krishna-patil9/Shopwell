import { CheckCircle2, Info } from 'lucide-react'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import type { PriceIntelligence } from '@/types/domain'
import { formatINR } from '@/utils/format'

export function BuyWaitVerdictCard({ intelligence }: { intelligence: PriceIntelligence }) {
  const confidencePct = Math.round(intelligence.confidence * 100)
  const { metrics } = intelligence

  return (
    <div className="shopwell-card rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-neutral-400">Timing Signal</span>
          <h3 className="mt-1 font-display text-lg font-semibold text-neutral-950">
            {intelligence.headline}
          </h3>
        </div>
        <VerdictBadge verdict={intelligence.verdict} confidence={intelligence.confidence} />
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-neutral-500">{intelligence.summary}</p>

      {/* Confidence Bar */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-neutral-500">Signal Confidence</span>
          <span className="tabular-nums font-semibold text-neutral-900">{confidencePct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
          <div
            className={`h-full rounded-full transition-all ${
              intelligence.verdict === 'BUY_NOW'
                ? 'bg-emerald-500'
                : intelligence.verdict === 'WAIT'
                  ? 'bg-amber-500'
                  : 'bg-neutral-500'
            }`}
            style={{ width: `${confidencePct}%` }}
          />
        </div>
      </div>

      {/* Benchmark Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl bg-neutral-50 p-3">
          <span className="block text-[11px] text-neutral-500">90-Day Avg</span>
          <span className="tabular-nums text-sm font-semibold text-neutral-950">
            {formatINR(metrics.avg90d)}
          </span>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-3">
          <span className="block text-[11px] text-neutral-500">1-Year Low</span>
          <span className="tabular-nums text-sm font-semibold text-emerald-700">
            {formatINR(metrics.allTimeLow)}
          </span>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-3">
          <span className="block text-[11px] text-neutral-500">1-Year High</span>
          <span className="tabular-nums text-sm font-semibold text-neutral-950">
            {formatINR(metrics.allTimeHigh)}
          </span>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-3">
          <span className="block text-[11px] text-neutral-500">30D Forecast Low</span>
          <span className="tabular-nums text-sm font-semibold text-amber-700">
            {formatINR(metrics.predicted30dLow)}
          </span>
        </div>
      </div>

      {/* Rationale */}
      <div className="mt-5 border-t border-neutral-100 pt-4">
        <h4 className="mb-2.5 text-xs font-semibold text-neutral-900">Key factors</h4>
        <ul className="space-y-2">
          {intelligence.rationale.map((reason) => (
            <li key={reason} className="flex items-start gap-2 text-xs leading-relaxed text-neutral-600">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-2xl bg-neutral-50 p-3 text-[11px] text-neutral-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" />
        <span>
          Forecasts are probabilistic estimates based on demonstration historical trends and are not
          guaranteed future retailer prices.
        </span>
      </div>
    </div>
  )
}
