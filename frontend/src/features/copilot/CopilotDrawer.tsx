import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/components/common/ProductImage'
import { VerdictBadge } from '@/components/common/VerdictBadge'
import { Button } from '@/components/ui/button'
import {
  useCancelOrderIntent,
  useConfirmOrderIntent,
  useCopilotChat,
  useCreateOrderIntent,
} from '@/hooks/useShopwellQueries'
import { useCopilotStore } from '@/stores/copilotStore'
import { useWatchlistStore } from '@/stores/watchlistStore'
import type { CopilotConfirmationAction, OrderIntent } from '@/types/domain'
import { formatINR } from '@/utils/format'

const PRESET_PROMPTS = [
  'Find the best laptop under ₹90,000',
  'Which marketplace has the lowest price for Sony WH-1000XM5?',
  'Is MacBook Air M3 worth buying right now?',
  'Compare MacBook Air M3 and ASUS Zenbook 14',
]

export function CopilotDrawer() {
  const {
    isOpen,
    productSlug,
    pendingPrompt,
    messages,
    closeCopilot,
    clearPendingPrompt,
    addMessage,
    resetThread,
  } = useCopilotStore()
  const toggleWatchlist = useWatchlistStore((s) => s.toggleItem)
  const setTargetPrice = useWatchlistStore((s) => s.setTargetPrice)
  const isWatched = useWatchlistStore((s) => s.isWatched)

  const [input, setInput] = useState('')
  const [confirmedActions, setConfirmedActions] = useState<Record<string, string>>({})
  const [draftIntents, setDraftIntents] = useState<Record<string, OrderIntent>>({})
  const chatMutation = useCopilotChat()
  const createIntentMutation = useCreateOrderIntent()
  const confirmIntentMutation = useConfirmOrderIntent()
  const cancelIntentMutation = useCancelOrderIntent()

  async function sendPrompt(text: string) {
    const clean = text.trim()
    if (!clean || chatMutation.isPending) return

    addMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      content: clean,
    })
    setInput('')

    try {
      const response = await chatMutation.mutateAsync({
        message: clean,
        productSlug,
        history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      })

      addMessage({
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        response,
      })
    } catch {
      addMessage({
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: 'Unable to process your Copilot query right now. Please try again.',
      })
    }
  }

  useEffect(() => {
    if (!isOpen || !pendingPrompt) return
    const next = pendingPrompt
    const timer = window.setTimeout(() => {
      clearPendingPrompt()
      void sendPrompt(next)
    }, 0)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, pendingPrompt])

  async function handleConfirmAction(msgId: string, action: CopilotConfirmationAction) {
    if (action.type === 'watchlist_alert') {
      if (!isWatched(action.productSlug)) {
        toggleWatchlist(action.productSlug, action.suggestedTargetPrice ?? 0)
      }
      if (action.suggestedTargetPrice) {
        setTargetPrice(action.productSlug, action.suggestedTargetPrice)
      }
      setConfirmedActions((prev) => ({
        ...prev,
        [msgId]: `Saved target alert ${action.suggestedTargetPrice ? formatINR(action.suggestedTargetPrice) : ''} to Watchlist.`,
      }))
      return
    }

    try {
      const intent = await createIntentMutation.mutateAsync({
        productSlug: action.productSlug,
        offerId: action.offerId ?? undefined,
      })
      setDraftIntents((prev) => ({ ...prev, [msgId]: intent }))
    } catch {
      setConfirmedActions((prev) => ({
        ...prev,
        [msgId]: `Prepared preview for ${action.merchantName ?? 'merchant'} (${action.merchantUrl ?? ''}).`,
      }))
    }
  }

  async function handleApproveIntent(msgId: string, intentId: string) {
    const updated = await confirmIntentMutation.mutateAsync(intentId)
    setDraftIntents((prev) => ({ ...prev, [msgId]: updated }))
  }

  async function handleCancelIntent(msgId: string, intentId: string) {
    const updated = await cancelIntentMutation.mutateAsync(intentId)
    setDraftIntents((prev) => ({ ...prev, [msgId]: updated }))
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="ShopWell AI Shopping Copilot"
        className="flex h-full w-full max-w-[460px] flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-slate-950">
                ShopWell AI Copilot
              </h2>
              <p className="text-[11px] text-slate-500">
                Online marketplace comparison &amp; buy-timing assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={resetThread}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={closeCopilot}
              aria-label="Close AI Copilot"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Thread */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-800 shadow-2xs'
                }`}
              >
                {msg.response?.activitySteps && msg.response.activitySteps.length > 0 && (
                  <div className="mb-2.5 space-y-1 border-b border-slate-100 pb-2">
                    {msg.response.activitySteps.map((step) => (
                      <div
                        key={step}
                        className="flex items-center gap-1.5 text-[11px] font-medium text-teal-700"
                      >
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                )}

                <p className="whitespace-pre-line">{msg.content}</p>

                {msg.response?.products && msg.response.products.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {msg.response.products.slice(0, 3).map((prod) => (
                      <Link
                        key={prod.slug}
                        to={`/products/${prod.slug}`}
                        onClick={closeCopilot}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 transition-colors hover:border-teal-300 hover:bg-teal-50/30"
                      >
                        <ProductImage
                          src={prod.imageUrl}
                          category={prod.category}
                          alt={prod.name}
                          className="h-14 w-14 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-slate-950">
                            {prod.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs">
                            <span className="tabular-nums font-bold text-emerald-700">
                              {formatINR(prod.lowestOnlinePrice)}
                            </span>
                            <span className="truncate text-[11px] text-slate-500">
                              {prod.bestMarketplaceName}
                            </span>
                          </div>
                          <div className="mt-1">
                            <VerdictBadge verdict={prod.verdict} compact />
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}

                {msg.response?.comparisonRows && msg.response.comparisonRows.length > 1 && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 text-xs">
                    <div className="bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">
                      Marketplace Comparison vs. 90-Day Average
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                      {msg.response.comparisonRows.map((row) => (
                        <div
                          key={row.slug}
                          className="flex items-center justify-between gap-2 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-slate-900">{row.name}</div>
                            <div className="text-[11px] text-slate-500">{row.bestMarketplace}</div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="tabular-nums font-semibold text-slate-900">
                              {formatINR(row.lowestPrice)}
                            </div>
                            <div className="tabular-nums text-[10px] text-slate-400">
                              Avg {formatINR(row.avg90d)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {msg.response?.confirmationAction && (
                  <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-teal-950">
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                      <span>Human-in-the-Loop Confirmation</span>
                    </div>
                    <p className="mt-0.5 text-teal-800">
                      {msg.response.confirmationAction.description}
                    </p>
                    {confirmedActions[msg.id] ? (
                      <div className="mt-2 flex items-center gap-1.5 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{confirmedActions[msg.id]}</span>
                      </div>
                    ) : draftIntents[msg.id] ? (
                      <div className="mt-2.5 space-y-2 rounded-lg border border-teal-200 bg-white p-2.5">
                        <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                          <span>{draftIntents[msg.id].marketplaceName}</span>
                          <span className="tabular-nums text-emerald-700">
                            {formatINR(draftIntents[msg.id].quotedPrice)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {draftIntents[msg.id].agentRationale}
                        </p>
                        {draftIntents[msg.id].status === 'pending_confirmation' ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              disabled={confirmIntentMutation.isPending}
                              onClick={() =>
                                void handleApproveIntent(msg.id, draftIntents[msg.id].id)
                              }
                            >
                              Approve Checkout Handoff
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={cancelIntentMutation.isPending}
                              onClick={() =>
                                void handleCancelIntent(msg.id, draftIntents[msg.id].id)
                              }
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : draftIntents[msg.id].status === 'confirmed_handoff' ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Handoff Confirmed
                            </span>
                            <a
                              href={draftIntents[msg.id].merchantUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-teal-700 underline-offset-2 hover:underline"
                            >
                              Open {draftIntents[msg.id].marketplaceName}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        ) : (
                          <span className="inline-block text-[11px] font-medium text-slate-500">
                            Purchase draft cancelled.
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="mt-2.5 flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="bg-teal-600 hover:bg-teal-700"
                          disabled={createIntentMutation.isPending}
                          onClick={() =>
                            void handleConfirmAction(msg.id, msg.response!.confirmationAction!)
                          }
                        >
                          {msg.response.confirmationAction.type === 'watchlist_alert' ? (
                            <Bell className="h-3.5 w-3.5" />
                          ) : (
                            <ExternalLink className="h-3.5 w-3.5" />
                          )}
                          {msg.response.confirmationAction.label}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
              <span>Comparing online marketplaces &amp; price history...</span>
            </div>
          )}
        </div>

        {/* Presets + Composer */}
        <div className="border-t border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PRESET_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void sendPrompt(p)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void sendPrompt(input)
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about budgets, comparisons, or buy timing..."
              className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            <Button
              type="submit"
              size="icon"
              className="bg-teal-600 hover:bg-teal-700"
              disabled={!input.trim() || chatMutation.isPending}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
