import { ChevronDown, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLocationStore } from '@/stores/locationStore'

interface LocationPillProps {
  variant?: 'navbar' | 'inline' | 'detailed'
  className?: string
}

/**
 * Clean, understated location trigger shared across the app.
 */
export function LocationPill({ variant = 'navbar', className }: LocationPillProps) {
  const selectedLocation = useLocationStore((s) => s.selectedLocation)
  const setPickerOpen = useLocationStore((s) => s.setPickerOpen)

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        className={cn(
          'inline-flex items-center gap-1 font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 transition-colors hover:text-emerald-700 hover:decoration-emerald-400 cursor-pointer',
          className,
        )}
      >
        <span>{selectedLocation.city}</span>
        <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
      </button>
    )
  }

  if (variant === 'detailed') {
    return (
      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition-colors hover:border-neutral-300 hover:bg-neutral-50 cursor-pointer',
          className,
        )}
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        <span>
          {selectedLocation.city} · {selectedLocation.pincode}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPickerOpen(true)}
      aria-label="Change active city or PIN code"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-neutral-200/90 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50 cursor-pointer',
        className,
      )}
    >
      <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
      <span className="max-w-[130px] truncate sm:max-w-none">
        {selectedLocation.city}
      </span>
      <span className="hidden text-neutral-400 sm:inline">· {selectedLocation.pincode}</span>
      <ChevronDown className="h-3 w-3 shrink-0 text-neutral-400" />
    </button>
  )
}
