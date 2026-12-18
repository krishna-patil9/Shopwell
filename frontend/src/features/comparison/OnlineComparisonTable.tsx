import { useState } from 'react'
import { CheckCircle2, Clock, ExternalLink, Globe, PackageX, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { OnlineOffer } from '@/types/domain'
import { calculateDiscountPercent, formatFreshnessLabel, formatINR } from '@/utils/format'

interface OnlineComparisonTableProps {
  productName: string
  offers: OnlineOffer[]
}

export function OnlineComparisonTable({ productName, offers }: OnlineComparisonTableProps) {
  const [selectedOffer, setSelectedOffer] = useState<OnlineOffer | null>(null)

  const sortedOffers = offers.slice().sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1
    return a.totalPrice - b.totalPrice
  })

  const lowestInStockId = sortedOffers.find((o) => o.inStock)?.id

  return (
    <div className="surface-card overflow-hidden rounded-3xl">
      <div className="flex flex-col gap-2 border-b border-neutral-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Globe className="h-4 w-4 text-neutral-500" />
          <div>
            <h3 className="text-sm font-semibold text-neutral-950">
              Online Marketplaces &amp; Retail Portals
            </h3>
            <p className="text-xs text-neutral-500">
              Ranked neutrally by lowest in-stock total landed price
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-neutral-400">{offers.length} sources</span>
      </div>

      <div className="divide-y divide-neutral-100">
        {sortedOffers.map((offer) => {
          const isLowest = offer.id === lowestInStockId
          const discount = calculateDiscountPercent(offer.originalMrp, offer.totalPrice)
          return (
            <div
              key={offer.id}
              className={`flex flex-col gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                isLowest ? 'bg-emerald-50/35' : 'hover:bg-neutral-50/60'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-neutral-950">
                    {offer.marketplaceName}
                  </span>
                  <span className="text-xs text-neutral-400">
                    {offer.marketplaceType === 'retail_chain_online'
                      ? 'Retail Portal'
                      : 'Marketplace'}
                  </span>
                  {isLowest && <Badge variant="emerald">Lowest Online</Badge>}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-neutral-500">
                  <span>{offer.sellerNote}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    {offer.inStock ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="font-medium text-emerald-700">
                          {offer.deliveryEstimate}
                        </span>
                      </>
                    ) : (
                      <>
                        <PackageX className="h-3.5 w-3.5 text-rose-500" />
                        <span className="font-medium text-rose-600">{offer.deliveryEstimate}</span>
                      </>
                    )}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-neutral-400">
                    <Clock className="h-3 w-3" />
                    {formatFreshnessLabel(offer.lastUpdatedAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:min-w-[250px] sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className="tabular-nums text-lg font-semibold text-neutral-950">
                    {formatINR(offer.totalPrice)}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {offer.shippingCost > 0
                      ? `+ ${formatINR(offer.shippingCost)} shipping`
                      : 'Free delivery'}
                    {discount > 0 ? ` · ${discount}% off` : ''}
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={isLowest ? 'default' : 'outline'}
                  disabled={!offer.inStock}
                  onClick={() => setSelectedOffer(offer)}
                  className="min-w-[104px] rounded-full"
                >
                  <span>{offer.inStock ? 'View Offer' : 'Unavailable'}</span>
                  {offer.inStock && <ExternalLink className="h-3 w-3" />}
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      <Dialog open={Boolean(selectedOffer)} onOpenChange={(open) => !open && setSelectedOffer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedOffer?.marketplaceName} — Offer Preview</DialogTitle>
            <DialogDescription>
              Demonstration outbound retailer summary for <strong>{productName}</strong>.
            </DialogDescription>
          </DialogHeader>

          {selectedOffer && (
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5 rounded-2xl bg-neutral-50 p-4 text-sm ring-1 ring-black/[0.06]">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Item price</span>
                  <span className="tabular-nums font-medium">{formatINR(selectedOffer.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Shipping</span>
                  <span className="tabular-nums font-medium">
                    {selectedOffer.shippingCost > 0 ? formatINR(selectedOffer.shippingCost) : 'Free'}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-neutral-200 pt-2 font-semibold text-neutral-950">
                  <span>Total landed price</span>
                  <span className="tabular-nums">{formatINR(selectedOffer.totalPrice)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-emerald-50/70 p-3 text-xs text-emerald-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p>
                  When connected to the FastAPI backend, this opens the verified{' '}
                  <strong>{selectedOffer.marketplaceName}</strong> listing directly.
                </p>
              </div>

              <div className="flex justify-end">
                <Button type="button" className="rounded-full" onClick={() => setSelectedOffer(null)}>
                  Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
