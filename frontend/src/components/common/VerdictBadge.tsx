import { cn } from '@/lib/utils'
import type { VerdictType } from '@/types/domain'

interface VerdictBadgeProps {
  verdict: VerdictType
  confidence?: number
  compact?: boolean
  className?: string
}

/**
 * Restrained, Linear-inspired signal indicator (dot + crisp label).
 * Communicates Buy Now / Wait / Fair Price cleanly without heavy pill noise.
 */
export function VerdictBadge({
  verdict,
  confidence,
  compact = false,
  className,
}: VerdictBadgeProps) {
  const pct = confidence !== undefined ? `${Math.round(confidence * 100)}%` : null

  const config =
    verdict === 'BUY_NOW'
      ? {
          label: 'Buy Now',
          dot: 'bg-emerald-500',
          pill: 'bg-emerald-50/90 text-emerald-800 ring-emerald-600/15',
        }
      : verdict === 'WAIT'
        ? {
            label: 'Wait',
            dot: 'bg-amber-500',
            pill: 'bg-amber-50/90 text-amber-800 ring-amber-600/15',
          }
        : {
            label: 'Fair Price',
            dot: 'bg-neutral-400',
            pill: 'bg-neutral-100 text-neutral-700 ring-neutral-500/15',
          }

  if (compact) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700',
          className,
        )}
      >
        <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} />
        <span>{config.label}</span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
        config.pill,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} />
      <span>{config.label}</span>
      {pct && <span className="opacity-65">· {pct}</span>}
    </span>
  )
}
