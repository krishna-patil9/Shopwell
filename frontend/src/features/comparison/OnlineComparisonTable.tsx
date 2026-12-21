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
import { useCreateOrderIntent, useConfirmOrderIntent } from '@/hooks/useShopwellQueries'
import type { OnlineOffer, OrderIntent } from '@/types/domain'
import { calculateDiscountPercent, formatFreshnessLabel, formatINR } from '@/utils/format'

interface OnlineComparisonTableProps {
  productSlug: string
  productName: string
  offers: OnlineOffer[]
}

export function OnlineComparisonTable({
  productSlug,
  productName,
  offers,
}: OnlineComparisonTableProps) {
  const [selectedOffer, setSelectedOffer] = useState<OnlineOffer | null>(null)
  const [activeIntent, setActiveIntent] = useState<OrderIntent | null>(null)
  const createIntentMutation = useCreateOrderIntent()
  const confirmIntentMutation = useConfirmOrderIntent()

  async function handlePrepareIntent(offer: OnlineOffer) {
    const draft = await createIntentMutation.mutateAsync({
      productSlug,
      offerId: offer.id,
      quantity: 1,
    })
    setActiveIntent(draft)
  }

  async function handleConfirmIntent() {
    if (!activeIntent) return
    const confirmed = await confirmIntentMutation.mutateAsync(activeIntent.id)
    setActiveIntent(confirmed)
  }

  function closeModal() {
    setSelectedOffer(null)
    setActiveIntent(null)
  }

  const sortedOffers = offers.slice().sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1
    return a.totalPrice - b.totalPrice
  })

  const lowestInStockId = sortedOffers.find((o) => o.inStock)?.id

  return (
    <div className="shopwell-card overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Globe className="h-4 w-4 text-teal-600" />
          <div>
            <h3 className="text-sm font-semibold text-slate-950">
              Online Marketplace Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Ranked neutrally by lowest in-stock total landed price (item + delivery)
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-slate-400">{offers.length} marketplaces</span>
      </div>

      <div className="divide-y divide-slate-100">
        {sortedOffers.map((offer) => {
          const isLowest = offer.id === lowestInStockId
          const discount = calculateDiscountPercent(offer.originalMrp, offer.totalPrice)
          return (
            <div
              key={offer.id}
              className={`flex flex-col gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                isLowest ? 'bg-emerald-50/40' : 'hover:bg-slate-50/60'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-700">
                    {offer.marketplaceName.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold text-slate-950">
                    {offer.marketplaceName}
                  </span>
                  {isLowest && <Badge variant="emerald">Cheapest Online</Badge>}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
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
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock className="h-3 w-3" />
                    Updated {formatFreshnessLabel(offer.lastUpdatedAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:min-w-[260px] sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className="tabular-nums text-lg font-bold text-slate-950">
                    {formatINR(offer.totalPrice)}
                  </div>
                  <div className="text-xs text-slate-500">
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
                  onClick={() => {
                    setActiveIntent(null)
                    setSelectedOffer(offer)
                  }}
                  className={`min-w-[112px] rounded-xl ${
                    isLowest ? 'bg-teal-600 hover:bg-teal-700' : ''
                  }`}
                >
                  <span>{offer.inStock ? 'View Offer' : 'Out of Stock'}</span>
                  {offer.inStock && <ExternalLink className="h-3 w-3" />}
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      <Dialog open={Boolean(selectedOffer)} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedOffer?.marketplaceName} — Purchase Handoff Preview</DialogTitle>
            <DialogDescription>
              Review pricing details for <strong>{productName}</strong> before proceeding.
            </DialogDescription>
          </DialogHeader>

          {selectedOffer && (
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Listing price</span>
                  <span className="tabular-nums font-medium">{formatINR(selectedOffer.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery fee</span>
                  <span className="tabular-nums font-medium">
                    {selectedOffer.shippingCost > 0 ? formatINR(selectedOffer.shippingCost) : 'Free'}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-950">
                  <span>Total landed price</span>
                  <span className="tabular-nums">{formatINR(selectedOffer.totalPrice)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-teal-50/70 p-3 text-xs text-teal-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <p>
                  Safe Human-in-the-Loop handoff: ShopWell never automates payments, stores card
                  details, or bypasses merchant checkout. Approve explicitly to unlock the merchant
                  checkout link.
                </p>
              </div>

              {activeIntent?.status === 'confirmed_handoff' ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Order handoff confirmed ({activeIntent.marketplaceName})
                  </span>
                  <a
                    href={activeIntent.merchantUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 underline-offset-2 hover:underline"
                  >
                    Continue to {activeIntent.marketplaceName}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ) : activeIntent?.status === 'pending_confirmation' ? (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700"
                    disabled={confirmIntentMutation.isPending}
                    onClick={() => void handleConfirmIntent()}
                  >
                    Confirm &amp; Unlock Checkout Link
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={closeModal}>
                    Close
                  </Button>
                  <Button
                    type="button"
                    className="rounded-xl bg-teal-600 hover:bg-teal-700"
                    disabled={createIntentMutation.isPending}
                    onClick={() => void handlePrepareIntent(selectedOffer)}
                  >
                    Prepare Verified Handoff
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
