const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/** Formats an amount in Indian Rupees with standard lakh/crore grouping (e.g., ₹1,14,900). */
export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount))
}

/** Calculates percentage savings relative to MRP or reference price. */
export function calculateDiscountPercent(referencePrice: number, currentPrice: number): number {
  if (referencePrice <= 0 || currentPrice >= referencePrice) return 0
  return Math.round(((referencePrice - currentPrice) / referencePrice) * 100)
}

/** Formats ISO date strings into concise Indian display dates (e.g., 14 Nov). */
export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate)
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

/** Returns a human-readable freshness label for demonstration timestamps. */
export function formatFreshnessLabel(isoTimestamp: string): string {
  const diffMs = Date.now() - new Date(isoTimestamp).getTime()
  const mins = Math.max(1, Math.round(diffMs / 60000))
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return `${days}d ago`
}
