import { useState } from 'react'
import { ExternalLink, Globe, Link2, Puzzle, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { ProductImage } from '@/components/common/ProductImage'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { apiClient } from '@/services/api'
import { useCopilotStore } from '@/stores/copilotStore'
import type { ExtensionMatchResponse } from '@/types/domain'
import { formatINR } from '@/utils/format'

const SAMPLE_URLS = [
  {
    label: 'Amazon.in — MacBook Air M3',
    url: 'https://www.amazon.in/dp/B0DEMO_MBA_M3',
    title: 'Apple MacBook Air 13 M3 16GB 512GB',
  },
  {
    label: 'Flipkart — Sony WH-1000XM5',
    url: 'https://www.flipkart.com/p/demo-sony-xm5',
    title: 'Sony WH-1000XM5 Wireless ANC Headphones',
  },
  {
    label: 'Myntra — ASICS GEL-Nimbus 26',
    url: 'https://www.myntra.com/p/demo-asics-nimbus-26',
    title: 'ASICS GEL-Nimbus 26 Running Shoes',
  },
]

export function ExtensionPage() {
  const openCopilot = useCopilotStore((s) => s.openCopilot)

  const [testUrl, setTestUrl] = useState(SAMPLE_URLS[0].url)
  const [testTitle, setTestTitle] = useState(SAMPLE_URLS[0].title)
  const [loading, setLoading] = useState(false)
  const [matchResult, setMatchResult] = useState<ExtensionMatchResponse | null>(null)

  async function runExtensionMatch(url: string, title: string) {
    setLoading(true)
    try {
      const res = await apiClient.matchExtensionUrl(url, title)
      setMatchResult(res)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Puzzle className="h-3.5 w-3.5 text-teal-600" />
            Chrome Extension · Manifest V3 Companion
          </span>
        }
        title="ShopWell Browser Extension Preview"
        description="Preview how ShopWell detects product pages on Amazon, Flipkart, Myntra, and Meesho to surface cross-marketplace offers, historical prices, and AI Copilot insights."
      />

      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
        {/* Interactive Simulator */}
        <div className="space-y-6">
          <div className="shopwell-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Simulate Marketplace Tab Lookup
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Choose a sample marketplace product URL or enter one below to preview the extension
              popup experience.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {SAMPLE_URLS.map((sample) => (
                <button
                  key={sample.url}
                  type="button"
                  onClick={() => {
                    setTestUrl(sample.url)
                    setTestTitle(sample.title)
                    void runExtensionMatch(sample.url, sample.title)
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void runExtensionMatch(testUrl, testTitle)
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Active Tab URL
                </label>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={testUrl}
                    onChange={(e) => setTestUrl(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Page Title Hint
                </label>
                <Input value={testTitle} onChange={(e) => setTestTitle(e.target.value)} />
              </div>
              <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700">
                {loading ? 'Matching...' : 'Preview Extension Popup'}
              </Button>
            </form>
          </div>

          <div className="shopwell-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Safe Purchase Handoff Design
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              ShopWell identifies the active product, compares prices across online marketplaces,
              evaluates historical pricing, and confirms user intent before handing off to the
              merchant’s checkout page. Automated payments, credential access, and anti-bot bypasses
              are never used.
            </p>
          </div>
        </div>

        {/* Extension Popup Mockup */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[380px] overflow-hidden rounded-3xl border border-slate-300 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-teal-400" />
                <span className="font-display text-sm font-bold">ShopWell Extension</span>
              </div>
              <span className="text-[11px] text-slate-300">
                {matchResult?.detectedMarketplace ?? 'Supported Site'}
              </span>
            </div>

            <div className="p-4">
              {!matchResult ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Click <strong>Preview Extension Popup</strong> on the left to inspect how
                  ShopWell matches the active marketplace tab.
                </div>
              ) : !matchResult.matched || !matchResult.summary || !matchResult.product ? (
                <div className="py-8 text-center text-xs text-slate-600">{matchResult.message}</div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <ProductImage
                      src={matchResult.summary.imageUrl}
                      category={matchResult.summary.category}
                      alt={matchResult.summary.name}
                      className="h-16 w-16 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0">
                      <div className="line-clamp-2 text-xs font-semibold text-slate-950">
                        {matchResult.summary.name}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="tabular-nums text-lg font-bold text-emerald-700">
                          {formatINR(matchResult.summary.lowestOnlinePrice)}
                        </span>
                        <VerdictBadge verdict={matchResult.summary.verdict} compact />
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
                    {matchResult.product.onlineOffers.slice(0, 3).map((o) => (
                      <div key={o.id} className="flex items-center justify-between px-3 py-2">
                        <span className="flex items-center gap-1.5 font-medium text-slate-800">
                          <Globe className="h-3 w-3 text-slate-400" />
                          {o.marketplaceName}
                        </span>
                        <span className="tabular-nums font-semibold text-slate-950">
                          {formatINR(o.totalPrice)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-start gap-2 rounded-xl bg-teal-50/70 p-2.5 text-[11px] text-teal-900">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span>
                      User confirmation required before opening any merchant checkout link.
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Button asChild size="sm" className="flex-1 rounded-xl bg-teal-600 hover:bg-teal-700">
                      <Link to={`/products/${matchResult.summary.slug}`}>
                        Full Analysis
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() =>
                        openCopilot({
                          productSlug: matchResult.summary!.slug,
                          prompt: `Should I buy ${matchResult.summary!.name} right now?`,
                        })
                      }
                    >
                      <Sparkles className="h-3 w-3 text-teal-600" />
                      Copilot
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
