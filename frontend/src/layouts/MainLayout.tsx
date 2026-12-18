import { useState } from 'react'
import {
  Bookmark,
  GitCompareArrows,
  Menu,
  Search,
  Store,
  TrendingUp,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { LocationPickerModal } from '@/components/common/LocationPickerModal'
import { LocationPill } from '@/components/common/LocationPill'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useCompareStore } from '@/stores/compareStore'
import { useLocationStore } from '@/stores/locationStore'
import { useWatchlistStore } from '@/stores/watchlistStore'

function NavbarSearchForm({
  initialQuery,
  isSearchPage,
  onSubmitted,
  className,
}: {
  initialQuery: string
  isSearchPage: boolean
  onSubmitted?: () => void
  className?: string
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(initialQuery)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
    onSubmitted?.()
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <div className="relative flex w-full items-center rounded-full bg-neutral-100/90 px-3.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-neutral-300 focus-within:shadow-xs">
        <Search className="h-4 w-4 shrink-0 text-neutral-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search laptops, phones, audio..."
          aria-label="Search products"
          className="h-9.5 w-full bg-transparent px-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              if (isSearchPage) navigate('/search')
            }}
            className="mr-1 rounded-full p-1 text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </form>
  )
}

export function MainLayout() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const isHomePage = location.pathname === '/'
  const isSearchPage = location.pathname === '/search'
  const urlQuery = searchParams.get('q') ?? ''

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const selectedLocation = useLocationStore((s) => s.selectedLocation)
  const watchlistCount = useWatchlistStore((s) => s.items.length)
  const compareSlugs = useCompareStore((s) => s.slugs)
  const clearCompare = useCompareStore((s) => s.clear)

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors',
      isActive
        ? 'bg-neutral-950 text-white'
        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950',
    )

  return (
    <div className="flex min-h-screen flex-col bg-[#FBFBFC] text-neutral-950">
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-950 text-white">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </span>
              <span className="font-display text-[17px] font-bold tracking-tight text-neutral-950">
                Shopwell
              </span>
            </Link>

            <nav className="hidden items-center gap-1.5 lg:flex">
              <NavLink to="/search" className={navLinkClass}>
                Discover
              </NavLink>
              <NavLink to="/stores" className={navLinkClass}>
                Nearby Stores
              </NavLink>
              <NavLink to="/watchlist" className={navLinkClass}>
                Watchlist
                {watchlistCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-semibold leading-none text-white">
                    {watchlistCount}
                  </span>
                )}
              </NavLink>
            </nav>
          </div>

          {!isHomePage && (
            <NavbarSearchForm
              key={isSearchPage ? `search:${urlQuery}` : 'nav-search'}
              initialQuery={isSearchPage ? urlQuery : ''}
              isSearchPage={isSearchPage}
              className="hidden max-w-md flex-1 md:flex"
            />
          )}

          <div className="flex items-center gap-2.5">
            <LocationPill variant="navbar" />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-neutral-200/80 bg-white px-4 py-3.5 lg:hidden">
            {!isHomePage && (
              <NavbarSearchForm
                key={isSearchPage ? `m-search:${urlQuery}` : 'm-nav-search'}
                initialQuery={isSearchPage ? urlQuery : ''}
                isSearchPage={isSearchPage}
                onSubmitted={() => setMobileMenuOpen(false)}
                className="mb-3 md:hidden"
              />
            )}
            <div className="flex flex-col gap-1">
              <NavLink
                to="/search"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Discover
              </NavLink>
              <NavLink
                to="/stores"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <Store className="h-4 w-4" />
                Nearby Stores ({selectedLocation.city})
              </NavLink>
              <NavLink
                to="/watchlist"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <Bookmark className="h-4 w-4" />
                Watchlist ({watchlistCount})
              </NavLink>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {compareSlugs.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-full border border-white/15 bg-neutral-950/92 px-5 py-2.5 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <GitCompareArrows className="h-4 w-4 text-emerald-400" />
              <span>
                <strong>{compareSlugs.length}</strong> of 3 selected
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-neutral-400 hover:text-white cursor-pointer"
              >
                Clear
              </button>
              <Button asChild size="sm" className="rounded-full px-4">
                <Link to="/compare">Compare</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-20 border-t border-black/[0.06] bg-white">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-950 text-white">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              </span>
              <span className="font-display text-base font-bold text-neutral-950">Shopwell</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-neutral-500">
              Neutral omnichannel price comparison and price intelligence across Indian marketplaces,
              retail chains, and independent local stores.
            </p>
          </div>

          <div className="text-xs text-neutral-600">
            <h4 className="mb-3 font-semibold text-neutral-950">Explore</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/search?category=laptops" className="hover:text-neutral-950">
                  Laptops
                </Link>
              </li>
              <li>
                <Link to="/search?category=smartphones" className="hover:text-neutral-950">
                  Smartphones
                </Link>
              </li>
              <li>
                <Link to="/stores" className="hover:text-neutral-950">
                  Nearby Stores in {selectedLocation.city}
                </Link>
              </li>
              <li>
                <Link to="/watchlist" className="hover:text-neutral-950">
                  Watchlist
                </Link>
              </li>
            </ul>
          </div>

          <div className="text-xs text-neutral-500">
            <h4 className="mb-3 font-semibold text-neutral-950">Demonstration Dataset</h4>
            <p className="leading-relaxed">
              Prices, local store availability, and 30-day forecasts shown here use structured
              demonstration data. Offers are ranked strictly by price and distance—never sponsored
              placements.
            </p>
          </div>
        </div>
      </footer>

      <LocationPickerModal />
    </div>
  )
}
