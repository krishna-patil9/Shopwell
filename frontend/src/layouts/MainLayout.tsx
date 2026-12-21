import { useState } from 'react'
import {
  Bookmark,
  ChevronDown,
  GitCompareArrows,
  Menu,
  Puzzle,
  Sparkles,
  TrendingUp,
  User,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { SmartSearchBar } from '@/components/common/SmartSearchBar'
import { Button } from '@/components/ui/button'
import { CopilotDrawer } from '@/features/copilot/CopilotDrawer'
import { useCategories } from '@/hooks/useShopwellQueries'
import { cn } from '@/lib/utils'
import { useCompareStore } from '@/stores/compareStore'
import { useCopilotStore } from '@/stores/copilotStore'
import { useWatchlistStore } from '@/stores/watchlistStore'

export function MainLayout() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const isSearchPage = location.pathname === '/search'
  const urlQuery = searchParams.get('q') ?? ''

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const { data: categories = [] } = useCategories()
  const watchlistCount = useWatchlistStore((s) => s.items.length)
  const compareSlugs = useCompareStore((s) => s.slugs)
  const clearCompare = useCompareStore((s) => s.clear)
  const openCopilot = useCopilotStore((s) => s.openCopilot)

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
      isActive
        ? 'bg-teal-50 text-teal-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
    )

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      {/* Slim Top Utility Bar */}
      <div className="bg-slate-950 text-[11px] text-slate-300">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 truncate">
            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
            <span className="truncate">
              Compare prices across Amazon, Flipkart, Myntra &amp; Meesho · Paste any product URL
              below
            </span>
          </div>
          <div className="hidden shrink-0 items-center gap-3 text-slate-400 sm:flex">
            <span>INR ₹</span>
            <span>·</span>
            <span>India Marketplaces</span>
          </div>
        </div>
      </div>

      {/* Two-Tier Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          {/* Row 1: Logo + Primary Nav + Copilot + Watchlist + Profile */}
          <div className="flex h-15 items-center justify-between gap-4">
            <div className="flex items-center gap-7">
              <Link to="/" className="flex shrink-0 items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <span className="font-display text-lg font-bold tracking-tight text-slate-950">
                  ShopWell
                </span>
              </Link>

              <nav className="hidden items-center gap-1 lg:flex">
                <NavLink to="/" end className={navLinkClass}>
                  Home
                </NavLink>
                <NavLink to="/search" className={navLinkClass}>
                  Compare Prices
                </NavLink>

                {/* Categories Dropdown */}
                <div
                  className="relative"
                  onMouseLeave={() => setCategoriesOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setCategoriesOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 cursor-pointer"
                  >
                    <span>Categories</span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>

                  {categoriesOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                      {categories.map((cat) => (
                        <Link
                          key={cat.slug}
                          to={`/search?category=${cat.slug}`}
                          onClick={() => setCategoriesOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors hover:bg-slate-50"
                        >
                          <span className="font-medium text-slate-900">{cat.name}</span>
                          <span className="text-slate-400">{cat.productCount}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <NavLink to="/compare" className={navLinkClass}>
                  Price History
                </NavLink>
                <NavLink to="/extension" className={navLinkClass}>
                  Extension
                </NavLink>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openCopilot()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-teal-700 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Copilot</span>
              </button>

              <Link
                to="/watchlist"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:hidden"
              >
                <Bookmark className="h-3.5 w-3.5 text-teal-600" />
                <span>{watchlistCount}</span>
              </Link>

              {/* Profile / Utility Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-label="Account menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
                >
                  <User className="h-3.5 w-3.5" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <div className="text-xs font-semibold text-slate-900">ShopWell Demo</div>
                      <div className="text-[11px] text-slate-500">
                        Online Price Intelligence
                      </div>
                    </div>
                    <div className="mt-1 space-y-0.5 text-xs">
                      <Link
                        to="/watchlist"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50"
                      >
                        <span>Watchlist &amp; Alerts</span>
                        <span className="font-semibold text-emerald-700">{watchlistCount}</span>
                      </Link>
                      <Link
                        to="/compare"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50"
                      >
                        Compare Models ({compareSlugs.length})
                      </Link>
                      <Link
                        to="/extension"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50"
                      >
                        Chrome Extension
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Row 2: Prominent Search & URL Bar */}
          <div className="border-t border-slate-100 py-2.5">
            <div className="mx-auto max-w-4xl">
              <SmartSearchBar
                key={isSearchPage ? `header-search:${urlQuery}` : 'header-search'}
                initialQuery={isSearchPage ? urlQuery : ''}
              />
            </div>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              <NavLink to="/" end onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
                Home
              </NavLink>
              <NavLink
                to="/search"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Compare Prices
              </NavLink>
              <NavLink
                to="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Price History &amp; Compare
              </NavLink>
              <NavLink
                to="/watchlist"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <Bookmark className="h-4 w-4" />
                Watchlist ({watchlistCount})
              </NavLink>
              <NavLink
                to="/extension"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <Puzzle className="h-4 w-4" />
                Chrome Extension
              </NavLink>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {compareSlugs.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-full border border-slate-700 bg-slate-900/95 px-5 py-2.5 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <GitCompareArrows className="h-4 w-4 text-teal-400" />
              <span>
                <strong>{compareSlugs.length}</strong> of 3 selected to compare
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Clear
              </button>
              <Button asChild size="sm" className="rounded-full bg-teal-600 px-4 hover:bg-teal-700">
                <Link to="/compare">Compare</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-base font-bold text-slate-950">ShopWell</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-500">
              India-focused online marketplace price comparison, price history tracking, and AI
              Shopping Copilot across Amazon, Flipkart, Myntra, Meesho, and Croma.
            </p>
          </div>

          <div className="text-xs text-slate-600">
            <h4 className="mb-3 font-semibold text-slate-950">Explore</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/search" className="hover:text-teal-700">
                  Compare Marketplace Prices
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-teal-700">
                  Side-by-Side Comparison
                </Link>
              </li>
              <li>
                <Link to="/watchlist" className="hover:text-teal-700">
                  Watchlist &amp; Price Alerts
                </Link>
              </li>
              <li>
                <Link to="/extension" className="hover:text-teal-700">
                  Chrome Extension Companion
                </Link>
              </li>
            </ul>
          </div>

          <div className="text-xs text-slate-500">
            <h4 className="mb-3 font-semibold text-slate-950">Demo Prototype Notice</h4>
            <p className="leading-relaxed">
              This UI prototype uses structured demonstration marketplace listings, studio product
              assets, and historical series. Live marketplace feeds and authorized image APIs are
              connected in the backend integration phase.
            </p>
          </div>
        </div>
      </footer>

      <CopilotDrawer />
    </div>
  )
}
