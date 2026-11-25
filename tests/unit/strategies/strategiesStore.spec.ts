import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '~/composables/useApiClient'
import { resetUserStatePlugin, resetUserStores } from '~/composables/resetUserState'

vi.mock('~/features/strategies/api/strategiesApi', () => ({
  strategiesApi: {
    listCatalog: vi.fn(),
    listStrategies: vi.fn(),
    createStrategy: vi.fn(),
    getStrategy: vi.fn(),
    addVersion: vi.fn(),
  },
}))
vi.mock('~/features/strategies/api/backtesterApi', () => ({
  backtesterApi: {
    importCandlesCsv: vi.fn(),
    listCandleSymbols: vi.fn(),
    createRun: vi.fn(),
    listRuns: vi.fn(),
    getRun: vi.fn(),
    listRunTrades: vi.fn(),
  },
}))
vi.mock('~/features/strategies/api/executionApi', () => ({
  executionApi: {
    getCapabilities: vi.fn(),
    listDeployments: vi.fn(),
    createDeployment: vi.fn(),
    startPaper: vi.fn(),
    pauseDeployment: vi.fn(),
    stepDeployment: vi.fn(),
    reconcileDeployment: vi.fn(),
    promoteLive: vi.fn(),
    listEvents: vi.fn(),
  },
}))

import { strategiesApi } from '~/features/strategies/api/strategiesApi'
import { backtesterApi } from '~/features/strategies/api/backtesterApi'
import { executionApi } from '~/features/strategies/api/executionApi'
import { isPromotionEligible, useStrategiesStore } from '~/features/strategies/stores/strategies'

const sApi = strategiesApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const bApi = backtesterApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const eApi = executionApi as unknown as Record<string, ReturnType<typeof vi.fn>>

const page = <T>(items: T[]) => ({
  items,
  pagination: { page: 1, pageSize: 50, totalItems: items.length, totalPages: 1, hasNext: false, hasPrev: false },
})

beforeEach(() => {
  const pinia = createPinia()
  createApp({}).use(pinia)
  pinia.use(resetUserStatePlugin)
  setActivePinia(pinia)
  ;[sApi, bApi, eApi].forEach((group) => Object.values(group).forEach((fn) => fn.mockReset()))
})

describe('useStrategiesStore', () => {
  it('loads workspace data and resets completely on resetUserStores()', async () => {
    sApi.listCatalog.mockResolvedValue([{ key: 'ema_atr_trend', name: 'EMA', description: '', defaultParams: {}, paramSchema: {}, supportedTimeframes: ['M15'] }])
    sApi.listStrategies.mockResolvedValue(page([{ id: 's1', name: 'Trend', templateKey: 'ema_atr_trend', description: null, activeVersion: 1, createdAt: 'c', updatedAt: 'u' }]))
    bApi.listRuns.mockResolvedValue(page([]))
    bApi.listCandleSymbols.mockResolvedValue([])
    eApi.listDeployments.mockResolvedValue(page([]))
    eApi.getCapabilities.mockResolvedValue({ broker: 'mt5-hedging', hedgingMode: true, closeByTicketRequired: true, market: true, limit: true, stop: true, bracket: true, oco: false, trailing: false })

    const store = useStrategiesStore()
    await store.loadWorkspace()

    expect(store.catalog).toHaveLength(1)
    expect(store.strategies).toHaveLength(1)
    expect(store.capabilities?.closeByTicketRequired).toBe(true)

    resetUserStores()
    expect(store.catalog).toEqual([])
    expect(store.strategies).toEqual([])
    expect(store.capabilities).toBeNull()
    expect(store.errorCode).toBeNull()
  })

  it('captures ApiError.code when promoteLive rejects gate and checks eligibility', async () => {
    const dep = {
      id: 'd1', name: 'Bot', strategyId: 's1', strategyVersionId: 'v1', templateKey: 'ema_atr_trend',
      symbol: 'EURUSD', timeframe: 'M15', accountRef: '123@Demo', mode: 'paper' as const, status: 'paper_running',
      minPaperTrades: 10, paperTradesCount: 2, dailyRealizedLossUsd: 0, openPositions: [], pendingCommands: [],
      activeMandateId: null, hasUnresolvedMismatch: false, lastBarTime: null, lastError: null, createdAt: null, updatedAt: null,
    }
    expect(isPromotionEligible(dep)).toBe(false)
    expect(isPromotionEligible({ ...dep, paperTradesCount: 10 })).toBe(true)
    expect(isPromotionEligible({ ...dep, paperTradesCount: 10, hasUnresolvedMismatch: true })).toBe(false)

    eApi.promoteLive.mockRejectedValue(new ApiError('PROMOTION_GATE_REJECTED', 'Shortfall', 409))
    const store = useStrategiesStore()
    const ok = await store.promoteLive('d1', {
      expectedTradeMode: 'demo', maxDailyLossUsd: 100, maxPositionLots: 0.1,
      maxOpenPositions: 1, allowedSymbols: ['EURUSD'], expiresAt: '2026-04-01T00:00:00Z', consentPhrase: 'promote-live',
    })
    expect(ok).toBeNull()
    expect(store.errorCode).toBe('PROMOTION_GATE_REJECTED')
  })
})
