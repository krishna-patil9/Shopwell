import { useState } from 'react'
import { ArrowRight, Building2, Clock, Navigation, Phone, Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LocationPill } from '@/components/common/LocationPill'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/StateFeedback'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useNearbyStores } from '@/hooks/useShopwellQueries'
import { useLocationStore } from '@/stores/locationStore'
import { formatINR } from '@/utils/format'

export function NearbyStoresPage() {
  const selectedLocation = useLocationStore((s) => s.selectedLocation)
  const [storeType, setStoreType] = useState<'all' | 'chain' | 'independent'>('all')

  const { data: stores = [], isLoading, isError, refetch } = useNearbyStores(
    selectedLocation.id,
    storeType,
  )

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={`Physical Stores in ${selectedLocation.city}`}
        description={
          <span>
            Retail chains and independent local shops near <LocationPill variant="inline" /> (
            {selectedLocation.locality}).
          </span>
        }
        actions={
          <div className="inline-flex rounded-full bg-neutral-100 p-1 text-xs">
            {(
              [
                { id: 'all', label: 'All Stores' },
                { id: 'chain', label: 'Retail Chains' },
                { id: 'independent', label: 'Independent Shops' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStoreType(opt.id)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition-colors cursor-pointer ${
                  storeType === opt.id
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-80 w-full rounded-3xl" />
          ))}
        </div>
      ) : stores.length === 0 ? (
        <EmptyState
          title="No nearby stores for this filter"
          description="Try switching between All Stores, Retail Chains, and Independent Shops or picking another city."
          actionLabel="Show all store types"
          onAction={() => setStoreType('all')}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <div
              key={store.storeId}
              className="surface-card surface-card-hover flex flex-col justify-between rounded-3xl p-6"
            >
              <div>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F5F5F7] text-neutral-700">
                    {store.storeType === 'chain' ? (
                      <Building2 className="h-4 w-4" />
                    ) : (
                      <Store className="h-4 w-4 text-sky-600" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold leading-snug text-neutral-950">
                      {store.storeName}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500">
                      <Navigation className="h-3 w-3 shrink-0 text-emerald-600" />
                      <span className="truncate">
                        {store.distanceKm} km · {store.locality}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  <Badge variant={store.storeType === 'independent' ? 'blue' : 'outline'}>
                    {store.storeType === 'independent'
                      ? 'Independent Local Shop'
                      : 'Retail Chain'}
                  </Badge>
                  <Badge variant="default">{store.trackedProductCount} tracked items</Badge>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-neutral-600">
                  <p>{store.address}</p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-neutral-400" />
                    {store.openHours}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-neutral-400" />
                    <span className="tabular-nums">{store.phone}</span>
                  </p>
                </div>

                <div className="mt-5 border-t border-neutral-100 pt-4">
                  <p className="mb-2.5 text-[11px] font-medium text-neutral-400">
                    In-store demo prices
                  </p>
                  <div className="space-y-2">
                    {store.sampleProducts.map((sample) => (
                      <Link
                        key={sample.slug}
                        to={`/products/${sample.slug}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-xs transition-colors hover:bg-neutral-100"
                      >
                        <span className="truncate font-medium text-neutral-800">{sample.name}</span>
                        <span className="tabular-nums shrink-0 font-semibold text-emerald-700">
                          {formatINR(sample.inStorePrice)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-1">
                <Button asChild variant="outline" size="sm" className="w-full rounded-full">
                  <Link to="/search?channel=nearby">
                    Browse all items in {selectedLocation.city}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
