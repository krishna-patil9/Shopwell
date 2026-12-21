import { create } from 'zustand'
import type { CopilotChatResponse } from '@/types/domain'

export interface CopilotThreadMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  response?: CopilotChatResponse
}

interface CopilotState {
  isOpen: boolean
  productSlug?: string
  pendingPrompt?: string
  messages: CopilotThreadMessage[]
  openCopilot: (opts?: { prompt?: string; productSlug?: string }) => void
  closeCopilot: () => void
  clearPendingPrompt: () => void
  addMessage: (msg: CopilotThreadMessage) => void
  resetThread: () => void
}

const INITIAL_MESSAGE: CopilotThreadMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  content:
    'Ask me to find products within a budget, compare two models, check which marketplace has the lowest price, or verify if today’s price is below its 90-day average.',
}

export const useCopilotStore = create<CopilotState>()((set) => ({
  isOpen: false,
  productSlug: undefined,
  pendingPrompt: undefined,
  messages: [INITIAL_MESSAGE],
  openCopilot: (opts) =>
    set({
      isOpen: true,
      productSlug: opts?.productSlug,
      pendingPrompt: opts?.prompt,
    }),
  closeCopilot: () => set({ isOpen: false }),
  clearPendingPrompt: () => set({ pendingPrompt: undefined }),
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  resetThread: () => set({ messages: [INITIAL_MESSAGE], productSlug: undefined }),
}))
