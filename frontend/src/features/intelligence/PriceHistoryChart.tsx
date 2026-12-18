import { useMemo, useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PriceIntelligence, TimeRange } from '@/types/domain'
import { formatINR, formatShortDate } from '@/utils/format'

interface PriceHistoryChartProps {
  intelligence: PriceIntelligence
}

interface ChartDatum {
  date: string
  label: string
  minOnlinePrice?: number
  minOfflinePrice?: number
  predictedPrice?: number
  forecastBand?: [number, number]
  isForecast: boolean
}

const RANGE_DAYS: Record<TimeRange, number> = {
  '30d': 30,
  '90d': 90,
  '6m': 180,
  '1y': 365,
}

export function PriceHistoryChart({ intelligence }: PriceHistoryChartProps) {
  const [range, setRange] = useState<TimeRange>('90d')
  const [showOffline, setShowOffline] = useState(true)
  const [showForecast, setShowForecast] = useState(true)

  const chartData = useMemo<ChartDatum[]>(() => {
    const days = RANGE_DAYS[range]
    const sliceCount = Math.max(8, Math.ceil(days / 3) + 1)
    const slicedHistory = intelligence.history.slice(-sliceCount)

    const points: ChartDatum[] = slicedHistory.map((h) => ({
      date: h.date,
      label: formatShortDate(h.date),
      minOnlinePrice: h.minOnlinePrice,
      minOfflinePrice: h.minOfflinePrice,
      isForecast: false,
    }))

    if (showForecast && points.length > 0) {
      const lastHist = slicedHistory[slicedHistory.length - 1]
      points[points.length - 1] = {
        ...points[points.length - 1],
        predictedPrice: lastHist.minOnlinePrice,
        forecastBand: [lastHist.minOnlinePrice, lastHist.minOnlinePrice],
      }

      for (const f of intelligence.forecast) {
        points.push({
          date: f.date,
          label: formatShortDate(f.date),
          predictedPrice: f.predictedPrice,
          forecastBand: [f.lowerBound, f.upperBound],
          isForecast: true,
        })
      }
    }

    return points
  }, [intelligence.history, intelligence.forecast, range, showForecast])

  return (
    <div className="surface-card rounded-3xl p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold text-neutral-950">
            Historical Price &amp; 30-Day Forecast
          </h3>
          <p className="mt-0.5 text-xs text-neutral-500">
            Solid lines show observed lows; dashed curve shows projected 30-day range.
          </p>
        </div>

        <div className="inline-flex self-start rounded-full bg-neutral-100 p-0.5 text-xs">
          {(['30d', '90d', '6m', '1y'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3 py-1 font-medium uppercase transition-colors cursor-pointer ${
                range === r ? 'bg-neutral-950 text-white' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          Lowest Online
        </span>

        <label className="inline-flex items-center gap-1.5 font-medium text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showOffline}
            onChange={(e) => setShowOffline(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-neutral-300 accent-sky-600"
          />
          <span className="h-2 w-2 rounded-full bg-sky-600" />
          Lowest Nearby
        </label>

        <label className="inline-flex items-center gap-1.5 font-medium text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showForecast}
            onChange={(e) => setShowForecast(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-neutral-300 accent-amber-600"
          />
          <span className="h-0.5 w-3.5 border-t-2 border-dashed border-amber-600" />
          30-Day Forecast
        </label>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#737373' }}
              tickLine={false}
              axisLine={{ stroke: '#e5e5e5' }}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#737373' }}
              tickLine={false}
              axisLine={false}
              width={64}
              domain={['auto', 'auto']}
              tickFormatter={(val: number) => `₹${Math.round(val / 1000)}k`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null
                const datum = payload[0].payload as ChartDatum
                return (
                  <div className="rounded-2xl bg-white/95 p-3 text-xs shadow-xl ring-1 ring-black/[0.08] backdrop-blur-md">
                    <div className="mb-1.5 font-semibold text-neutral-950">
                      {datum.date}{' '}
                      <span className="ml-1 font-normal text-neutral-400">
                        ({datum.isForecast ? 'Forecast' : 'Observed'})
                      </span>
                    </div>
                    {datum.minOnlinePrice !== undefined && (
                      <div className="flex items-center justify-between gap-4 text-emerald-700">
                        <span>Lowest Online:</span>
                        <span className="tabular-nums font-semibold">
                          {formatINR(datum.minOnlinePrice)}
                        </span>
                      </div>
                    )}
                    {showOffline && datum.minOfflinePrice !== undefined && (
                      <div className="flex items-center justify-between gap-4 text-sky-700">
                        <span>Lowest Nearby:</span>
                        <span className="tabular-nums font-semibold">
                          {formatINR(datum.minOfflinePrice)}
                        </span>
                      </div>
                    )}
                    {showForecast && datum.predictedPrice !== undefined && (
                      <>
                        <div className="flex items-center justify-between gap-4 text-amber-700">
                          <span>Predicted:</span>
                          <span className="tabular-nums font-semibold">
                            {formatINR(datum.predictedPrice)}
                          </span>
                        </div>
                        {datum.forecastBand && datum.isForecast && (
                          <div className="mt-1 border-t border-neutral-100 pt-1 text-[11px] text-neutral-500">
                            Range: {formatINR(datum.forecastBand[0])} –{' '}
                            {formatINR(datum.forecastBand[1])}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )
              }}
            />

            <ReferenceLine
              y={intelligence.metrics.allTimeLow}
              stroke="#10b981"
              strokeDasharray="4 4"
              strokeOpacity={0.6}
              label={{
                value: `1Y Low ${formatINR(intelligence.metrics.allTimeLow)}`,
                position: 'insideBottomLeft',
                fill: '#047857',
                fontSize: 10,
              }}
            />

            {showForecast && (
              <Area
                type="monotone"
                dataKey="forecastBand"
                stroke="none"
                fill="#fef3c7"
                fillOpacity={0.75}
                connectNulls
              />
            )}

            <Line
              type="monotone"
              dataKey="minOnlinePrice"
              stroke="#059669"
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls
            />

            {showOffline && (
              <Line
                type="monotone"
                dataKey="minOfflinePrice"
                stroke="#0284c7"
                strokeWidth={1.8}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls
              />
            )}

            {showForecast && (
              <Line
                type="monotone"
                dataKey="predictedPrice"
                stroke="#d97706"
                strokeWidth={2.2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
