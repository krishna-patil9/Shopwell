import { useState } from 'react'
import { Check, MapPin, Navigation } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useLocations } from '@/hooks/useShopwellQueries'
import { cn } from '@/lib/utils'
import { useLocationStore } from '@/stores/locationStore'

const PINCODE_PREFIX_CITY: Record<string, string> = {
  '56': 'blr',
  '40': 'bom',
  '11': 'del',
  '12': 'del',
  '20': 'del',
  '50': 'hyd',
  '41': 'pnq',
  '60': 'maa',
}

export function LocationPickerModal() {
  const { selectedLocation, pickerOpen, setLocation, setPickerOpen } = useLocationStore()
  const { data: locations = [] } = useLocations()
  const [pincodeInput, setPincodeInput] = useState('')
  const [pincodeFeedback, setPincodeFeedback] = useState<string | null>(null)

  function handlePincodeSubmit(e: React.FormEvent) {
    e.preventDefault()
    const clean = pincodeInput.trim()
    if (!/^\d{6}$/.test(clean)) {
      setPincodeFeedback('Enter a valid 6-digit Indian PIN code (e.g., 560034, 400007, 110019).')
      return
    }
    const prefix = clean.slice(0, 2)
    const matchedCityId = PINCODE_PREFIX_CITY[prefix]
    const matched = locations.find((l) => l.id === matchedCityId) ?? locations[0]
    if (matched) {
      setLocation({
        ...matched,
        pincode: clean,
        locality: clean === matched.pincode ? matched.locality : `${matched.city} Metro Area`,
      })
      setPincodeInput('')
      setPincodeFeedback(null)
    }
  }

  return (
    <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600" />
            Select City or PIN Code
          </DialogTitle>
          <DialogDescription>
            Nearby retail chains and independent local shops update across every page based on your
            selected location. Store availability uses demonstration data.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handlePincodeSubmit} className="mt-4 flex gap-2">
          <Input
            value={pincodeInput}
            onChange={(e) => {
              setPincodeInput(e.target.value)
              setPincodeFeedback(null)
            }}
            placeholder="Enter 6-digit PIN code (e.g. 560034, 400007, 110019)"
            maxLength={6}
            inputMode="numeric"
            aria-label="Indian PIN code"
          />
          <Button type="submit" variant="default" className="shrink-0">
            Apply PIN
          </Button>
        </form>
        {pincodeFeedback && <p className="mt-1.5 text-xs text-rose-600">{pincodeFeedback}</p>}

        <div className="mt-5">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Navigation className="h-3.5 w-3.5" />
            Indian Tech &amp; Retail Hubs
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {locations.map((loc) => {
              const isActive =
                selectedLocation.id === loc.id && selectedLocation.pincode === loc.pincode
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setLocation(loc)
                    setPincodeFeedback(null)
                  }}
                  className={cn(
                    'flex items-center justify-between rounded-xl border p-3 text-left transition-all cursor-pointer',
                    isActive
                      ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {loc.city}{' '}
                      <span className="font-normal text-slate-500">· {loc.pincode}</span>
                    </div>
                    <div className="text-xs text-slate-500">{loc.locality}</div>
                  </div>
                  {isActive && <Check className="h-4 w-4 shrink-0 text-emerald-600" />}
                </button>
              )
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
