import { httpClient } from './httpClient'
import { mockClient } from './mockClient'
import type { ShopwellApiClient } from './types'

const useMock = (import.meta.env.VITE_USE_MOCK_API as string | undefined) !== 'false'

export const apiClient: ShopwellApiClient = useMock ? mockClient : httpClient
export const isDemoMode = useMock
export type { ShopwellApiClient }
