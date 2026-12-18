import { Info, ShieldCheck } from 'lucide-react'
import { isDemoMode } from '@/services/api'

export function DemoNoticeBanner() {
  if (!isDemoMode) return null

  return (
    <div className="border-b border-slate-200/80 bg-slate-50 text-[11px] text-slate-600">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1.5 truncate">
          <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">
            <strong className="font-medium text-slate-800">Demo Data Mode:</strong> Marketplace
            prices, store stock, and forecasts are structured demonstration data.
          </span>
        </div>
        <div className="hidden shrink-0 items-center gap-1 text-slate-500 md:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Neutral rankings · Sorted strictly by price &amp; distance</span>
        </div>
      </div>
    </div>
  )
}
