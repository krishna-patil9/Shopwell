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
  avgOnlinePrice?: number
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
  const [showAverage, setShowAverage] = useState(true)
  const [showForecast, setShowForecast] = useState(true)

  const chartData = useMemo<ChartDatum[]>(() => {
    const days = RANGE_DAYS[range]
    const sliceCount = Math.max(8, Math.ceil(days / 3) + 1)
    const slicedHistory = intelligence.history.slice(-sliceCount)

    const points: ChartDatum[] = slicedHistory.map((h) => ({
      date: h.date,
      label: formatShortDate(h.date),
      minOnlinePrice: h.minOnlinePrice,
      avgOnlinePrice: h.avgOnlinePrice,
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
    <div className="shopwell-card rounded-2xl p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-950">
            Online Price History &amp; 30-Day Forecast
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Solid line tracks lowest marketplace price; dashed line indicates projected 30-day range.
          </p>
        </div>

        <div className="inline-flex self-start rounded-full bg-slate-100 p-0.5 text-xs">
          {(['30d', '90d', '6m', '1y'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3 py-1 font-medium uppercase transition-colors cursor-pointer ${
                range === r ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
          Lowest Online Price
        </span>

        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showAverage}
            onChange={(e) => setShowAverage(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 accent-slate-600"
          />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
          Marketplace Average
        </label>

        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showForecast}
            onChange={(e) => setShowForecast(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 accent-amber-600"
          />
          <span className="h-0.5 w-3.5 border-t-2 border-dashed border-amber-600" />
          30-Day Forecast
        </label>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748b' }}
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
                  <div className="rounded-xl border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-md">
                    <div className="mb-1.5 font-semibold text-slate-950">
                      {datum.date}{' '}
                      <span className="ml-1 font-normal text-slate-400">
                        ({datum.isForecast ? 'Forecast' : 'Historical'})
                      </span>
                    </div>
                    {datum.minOnlinePrice !== undefined && (
                      <div className="flex items-center justify-between gap-4 text-teal-700">
                        <span>Lowest Online:</span>
                        <span className="tabular-nums font-semibold">
                          {formatINR(datum.minOnlinePrice)}
                        </span>
                      </div>
                    )}
                    {showAverage && datum.avgOnlinePrice !== undefined && (
                      <div className="flex items-center justify-between gap-4 text-slate-600">
                        <span>Market Average:</span>
                        <span className="tabular-nums font-semibold">
                          {formatINR(datum.avgOnlinePrice)}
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
                          <div className="mt-1 border-t border-slate-100 pt-1 text-[11px] text-slate-500">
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
              stroke="#059669"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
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
              stroke="#0d9488"
              strokeWidth={2.4}
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls
            />

            {showAverage && (
              <Line
                type="monotone"
                dataKey="avgOnlinePrice"
                stroke="#94a3b8"
                strokeWidth={1.6}
                strokeDasharray="3 3"
                dot={false}
                activeDot={{ r: 3 }}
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
