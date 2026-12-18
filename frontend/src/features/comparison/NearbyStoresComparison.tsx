import { useState } from 'react'
import { Building2, Clock, MapPin, Navigation, Phone, Store } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useLocationStore } from '@/stores/locationStore'
import type { PhysicalStoreOffer } from '@/types/domain'
import { formatFreshnessLabel, formatINR } from '@/utils/format'

interface NearbyStoresComparisonProps {
  productName: string
  offers: PhysicalStoreOffer[]
  lowestOnlinePrice: number | null
}

export function NearbyStoresComparison({
  productName,
  offers,
  lowestOnlinePrice,
}: NearbyStoresComparisonProps) {
  const selectedLocation = useLocationStore((s) => s.selectedLocation)

  const [storeFilter, setStoreFilter] = useState<'all' | 'chain' | 'independent'>('all')
  const [sortBy, setSortBy] = useState<'price' | 'distance'>('price')
  const [activeStore, setActiveStore] = useState<PhysicalStoreOffer | null>(null)

  const filtered = offers
    .filter((o) => storeFilter === 'all' || o.storeType === storeFilter)
    .slice()
    .sort((a, b) =>
      sortBy === 'price'
        ? a.inStorePrice - b.inStorePrice || a.distanceKm - b.distanceKm
        : a.distanceKm - b.distanceKm || a.inStorePrice - b.inStorePrice,
    )

  const lowestNearbyId = offers.slice().sort((a, b) => a.inStorePrice - b.inStorePrice)[0]?.id

  return (
    <div className="surface-card overflow-hidden rounded-3xl">
      <div className="flex flex-col gap-3 border-b border-neutral-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Store className="h-4 w-4 text-emerald-600" />
          <div>
            <h3 className="text-sm font-semibold text-neutral-950">
              Nearby Stores in {selectedLocation.city}
            </h3>
            <p className="text-xs text-neutral-500">
              Branded retail chains and independent local shops near {selectedLocation.locality}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-neutral-100 p-0.5 text-xs">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'chain', label: 'Chains' },
                { id: 'independent', label: 'Local Shops' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStoreFilter(tab.id)}
                className={`rounded-full px-3 py-1 font-medium transition-colors cursor-pointer ${
                  storeFilter === tab.id
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'price' | 'distance')}
            aria-label="Sort nearby stores"
            className="h-8 rounded-full border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-neutral-400 focus:outline-none cursor-pointer"
          >
            <option value="price">Lowest Price</option>
            <option value="distance">Nearest First</option>
          </select>
        </div>
      </div>

      <div className="divide-y divide-neutral-100">
        {filtered.map((store) => {
          const isLowest = store.id === lowestNearbyId
          const onlineDelta =
            lowestOnlinePrice !== null ? store.inStorePrice - lowestOnlinePrice : null

          return (
            <div
              key={store.id}
              className={`flex flex-col gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                isLowest ? 'bg-emerald-50/35' : 'hover:bg-neutral-50/60'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950">
                    {store.storeType === 'chain' ? (
                      <Building2 className="h-4 w-4 text-neutral-400" />
                    ) : (
                      <Store className="h-4 w-4 text-sky-600" />
                    )}
                    {store.storeName}
                  </span>
                  <Badge variant={store.storeType === 'independent' ? 'blue' : 'outline'}>
                    {store.storeType === 'independent' ? 'Independent Shop' : 'Retail Chain'}
                  </Badge>
                  {isLowest && <Badge variant="emerald">Lowest Nearby</Badge>}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1 font-medium text-neutral-700">
                    <Navigation className="h-3 w-3 text-emerald-600" />
                    {store.distanceKm} km · {store.locality}
                  </span>
                  <span>·</span>
                  <span>
                    {store.stockStatus === 'in_stock' ? (
                      <span className="font-medium text-emerald-700">In stock for pickup</span>
                    ) : store.stockStatus === 'limited' ? (
                      <span className="font-medium text-amber-700">Limited stock</span>
                    ) : (
                      <span className="font-medium text-neutral-600">Call to confirm</span>
                    )}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-neutral-400">
                    <Clock className="h-3 w-3" />
                    {formatFreshnessLabel(store.lastVerifiedAt)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {store.highlights.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:min-w-[250px] sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className="tabular-nums text-lg font-semibold text-neutral-950">
                    {formatINR(store.inStorePrice)}
                  </div>
                  {onlineDelta !== null && (
                    <div
                      className={`text-xs font-medium ${
                        onlineDelta < 0
                          ? 'text-emerald-700'
                          : onlineDelta === 0
                            ? 'text-neutral-600'
                            : 'text-neutral-500'
                      }`}
                    >
                      {onlineDelta < 0
                        ? `${formatINR(Math.abs(onlineDelta))} less than online`
                        : onlineDelta === 0
                          ? 'Matches best online'
                          : `+${formatINR(onlineDelta)} vs online`}
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={isLowest ? 'default' : 'outline'}
                  onClick={() => setActiveStore(store)}
                  className="min-w-[104px] rounded-full"
                >
                  Store Info
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      <Dialog open={Boolean(activeStore)} onOpenChange={(open) => !open && setActiveStore(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeStore?.storeName}</DialogTitle>
            <DialogDescription>
              Demonstration physical store contact &amp; pickup details for {productName}.
            </DialogDescription>
          </DialogHeader>

          {activeStore && (
            <div className="mt-4 space-y-3 text-sm">
              <div className="space-y-2 rounded-2xl bg-neutral-50 p-4 ring-1 ring-black/[0.06]">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <div className="font-medium text-neutral-950">{activeStore.address}</div>
                    <div className="text-xs text-neutral-500">
                      PIN {activeStore.pincode} · ~{activeStore.distanceKm} km away
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-neutral-700">
                  <Clock className="h-4 w-4 text-neutral-400" />
                  <span>{activeStore.openHours}</span>
                </div>
                <div className="flex items-center gap-2 text-neutral-700">
                  <Phone className="h-4 w-4 text-neutral-400" />
                  <span className="tabular-nums font-medium">{activeStore.phone}</span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-emerald-50/70 px-4 py-3 ring-1 ring-emerald-600/15">
                <span className="text-xs font-medium text-emerald-900">
                  In-Store Demo Price
                </span>
                <span className="tabular-nums text-lg font-semibold text-emerald-900">
                  {formatINR(activeStore.inStorePrice)}
                </span>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="button" className="rounded-full" onClick={() => setActiveStore(null)}>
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
