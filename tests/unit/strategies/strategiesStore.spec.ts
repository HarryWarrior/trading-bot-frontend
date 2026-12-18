import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
    syncCandles: vi.fn(),
    getCandleSyncStatus: vi.fn(),
    createRun: vi.fn(),
    listRuns: vi.fn(),
    getRun: vi.fn(),
    setRunFavorite: vi.fn(),
    listRunTrades: vi.fn(),
    getRunBenchmarks: vi.fn(),
    getRunCostSensitivity: vi.fn(),
    getTradeChartContext: vi.fn(),
  },
}))
vi.mock('~/features/strategies/api/executionApi', () => ({
  executionApi: {
    getCapabilities: vi.fn(),
    listDeployments: vi.fn(),
    createDeployment: vi.fn(),
    fromBacktest: vi.fn(),
    getPreflight: vi.fn(),
    syncPreflightCandles: vi.fn(),
    startBrokerDemo: vi.fn(),
    flattenDeployment: vi.fn(),
    getParityDrift: vi.fn(),
    startPaper: vi.fn(),
    pauseDeployment: vi.fn(),
    stepDeployment: vi.fn(),
    reconcileDeployment: vi.fn(),
    promoteLive: vi.fn(),
    listEvents: vi.fn(),
  },
}))
vi.mock('~/features/mt5-connection', () => ({
  bridgeApi: {
    listAccounts: vi.fn(),
    listAccountSymbols: vi.fn(),
  },
}))
vi.mock('~/features/strategies/api/strategyBuilderApi', () => ({
  strategyBuilderApi: {
    checkVersionPromotionReadiness: vi.fn(),
    exportStrategyVersion: vi.fn(),
  },
}))

import { strategiesApi } from '~/features/strategies/api/strategiesApi'
import { backtesterApi } from '~/features/strategies/api/backtesterApi'
import { executionApi } from '~/features/strategies/api/executionApi'
import { strategyBuilderApi } from '~/features/strategies/api/strategyBuilderApi'
import { bridgeApi } from '~/features/mt5-connection'
import { isPromotionEligible, useStrategiesStore } from '~/features/strategies/stores/strategies'

const sApi = strategiesApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const bApi = backtesterApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const eApi = executionApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const sbApi = strategyBuilderApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const brApi = bridgeApi as unknown as Record<string, ReturnType<typeof vi.fn>>

const page = <T>(items: T[]) => ({
  items,
  pagination: { page: 1, pageSize: 50, totalItems: items.length, totalPages: 1, hasNext: false, hasPrev: false },
})

beforeEach(() => {
  const pinia = createPinia()
  createApp({}).use(pinia)
  pinia.use(resetUserStatePlugin)
  setActivePinia(pinia)
  ;[sApi, bApi, eApi, sbApi, brApi].forEach((group) => Object.values(group).forEach((fn) => fn.mockReset()))
})

afterEach(() => {
  vi.useRealTimers()
})

const makeRun = (overrides: Record<string, unknown> = {}) => ({
  id: 'r1',
  strategyId: 's1',
  strategyVersionId: 'v1',
  templateKey: 'ema_atr_trend',
  symbol: 'EURUSD',
  timeframe: 'M15',
  initialBalance: 5000,
  spreadPoints: 12,
  commissionPerLot: 7,
  slippagePoints: 2,
  status: 'completed',
  progressPct: 100,
  ambiguousBarsCount: 0,
  reconciliationOk: true,
  reconciliationDelta: 0,
  errorMessage: null,
  metrics: null,
  validationMode: 'single',
  warnings: [],
  dataIntegrityPassed: null,
  representativePicks: null,
  isFavorite: false,
  startDate: null,
  endDate: null,
  params: {},
  equityCurve: [],
  riskConfig: null,
  executionGuards: null,
  validationConfig: null,
  symbolSpec: null,
  dataIntegrity: null,
  isMetrics: null,
  oosMetrics: null,
  createdAt: '2026-03-02T12:00:00Z',
  startedAt: null,
  completedAt: null,
  updatedAt: '2026-03-02T12:00:00Z',
  ...overrides,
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

  it('enforces D1 (only broker_demo counts toward LIVE eligibility) and captures promoteLive ApiError', async () => {
    const simDep = {
      id: 'd1', name: 'Bot', strategyId: 's1', strategyVersionId: 'v1', templateKey: 'ema_atr_trend',
      symbol: 'EURUSD', timeframe: 'M15', accountRef: '123@Demo', mode: 'paper' as const, status: 'paper_running',
      minPaperTrades: 20, paperTradesCount: 25, dailyRealizedLossUsd: 0, openPositions: [], pendingCommands: [],
      activeMandateId: null, hasUnresolvedMismatch: false, lastBarTime: null, lastError: null, createdAt: null, updatedAt: null,
    }
    expect(isPromotionEligible(simDep)).toBe(false)
    expect(isPromotionEligible({ ...simDep, mode: 'sim_paper' })).toBe(false)
    expect(isPromotionEligible({ ...simDep, mode: 'broker_demo', paperTradesCount: 19 })).toBe(false)
    expect(isPromotionEligible({ ...simDep, mode: 'broker_demo', paperTradesCount: 20 })).toBe(true)
    expect(isPromotionEligible({ ...simDep, mode: 'broker_demo', paperTradesCount: 20, hasUnresolvedMismatch: true })).toBe(false)

    eApi.promoteLive.mockRejectedValue(new ApiError('PROMOTION_GATE_REJECTED', 'Shortfall', 409))
    const store = useStrategiesStore()
    const ok = await store.promoteLive('d1', {
      expectedTradeMode: 'demo', maxDailyLossUsd: 100, maxPositionLots: 0.1,
      maxOpenPositions: 1, allowedSymbols: ['EURUSD'], expiresAt: '2026-04-01T00:00:00Z', consentPhrase: 'promote-live',
    })
    expect(ok).toBeNull()
    expect(store.errorCode).toBe('PROMOTION_GATE_REJECTED')
  })

  it('handles broker_demo preflight, candle sync, startBrokerDemo, flatten, parity, bridge symbols, and reset', async () => {
    const demoDep = {
      id: 'd-demo', name: 'Gold Demo', strategyId: 's1', strategyVersionId: 'v1', templateKey: null,
      symbol: 'XAUUSD', canonicalSymbol: 'XAUUSD', brokerSymbol: 'GOLD', timeframe: 'H1',
      accountRef: '999@Demo', mode: 'broker_demo' as const, status: 'paused',
      minPaperTrades: 20, paperTradesCount: 0, dailyRealizedLossUsd: 0, openPositions: [], pendingCommands: [],
      activeMandateId: null, hasUnresolvedMismatch: false, lastBarTime: null, lastError: null, createdAt: null, updatedAt: null,
    }
    const preflight = {
      deploymentId: 'd-demo',
      ready: true,
      requiredWarmupBars: 100,
      availableBars: 120,
      blockingReasons: [],
      checks: [],
    }
    const parity = {
      deploymentId: 'd-demo',
      baselineBacktestRunId: 'r1',
      status: 'in_sync' as const,
      sufficientSample: false,
      baseline: null,
      actual: null,
    }
    eApi.fromBacktest.mockResolvedValueOnce(demoDep)
    eApi.getPreflight.mockResolvedValueOnce(preflight)
    eApi.syncPreflightCandles.mockResolvedValueOnce({ deploymentId: 'd-demo', jobs: [] })
    eApi.startBrokerDemo.mockResolvedValueOnce({ ...demoDep, status: 'demo_running' })
    eApi.flattenDeployment.mockResolvedValueOnce({
      deployment: { ...demoDep, status: 'paused' },
      commandId: 'flat-1',
      brokerCommandId: 'b-flat-1',
      status: 'PENDING',
    })
    eApi.getParityDrift.mockResolvedValueOnce(parity)
    brApi.listAccountSymbols.mockResolvedValueOnce({
      accountRef: '999@Demo',
      tradeMode: 'demo',
      items: [{ symbol: 'GOLD', bid: 2650, ask: 2650.3, spreadPoints: 30, point: 0.01, contractSize: 100, tickSize: 0.01, tickValue: 1, volumeMin: 0.01, volumeStep: 0.01, volumeMax: 50, stopsLevel: 0, freezeLevel: 0, marketOpen: true, tickTime: null, tradeMode: 'demo' }],
    })

    const store = useStrategiesStore()
    const created = await store.createDeploymentFromBacktest('r1', { accountRef: '999@Demo', brokerSymbol: 'GOLD' })
    expect(created?.id).toBe('d-demo')
    expect(store.deployments).toHaveLength(1)

    const pf = await store.loadPreflight('d-demo')
    expect(pf?.ready).toBe(true)
    expect(store.preflightByDeployment['d-demo']).toEqual(preflight)

    await store.syncPreflightCandles('d-demo')
    expect(eApi.syncPreflightCandles).toHaveBeenCalledWith('d-demo')

    const started = await store.startBrokerDemo('d-demo', {
      maxDailyLossUsd: 200,
      maxPositionLots: 0.2,
      maxOpenPositions: 2,
      maxConsecutiveLosses: 3,
      autoPauseOnBreach: true,
      allowMinLotFloorOverride: false,
    })
    expect(started?.status).toBe('demo_running')

    const flat = await store.flattenDeployment('d-demo')
    expect(flat?.deployment.status).toBe('paused')

    await store.loadParityDrift('d-demo')
    expect(store.parityByDeployment['d-demo']).toEqual(parity)

    const syms = await store.loadBridgeAccountSymbols('999@Demo')
    expect(syms).toHaveLength(1)
    expect(store.bridgeSymbolsByAccount['999@Demo']).toHaveLength(1)

    resetUserStores()
    expect(store.preflightByDeployment).toEqual({})
    expect(store.parityByDeployment).toEqual({})
    expect(store.bridgeSymbolsByAccount).toEqual({})
  })

  it('polls async backtest status until completed, then loads trades and refreshes candleSymbols', async () => {
    vi.useFakeTimers()
    const queued = makeRun({ id: 'r-async', status: 'queued', progressPct: 0, reconciliationOk: null })
    const running = makeRun({ id: 'r-async', status: 'running', progressPct: 55, reconciliationOk: null })
    const completed = makeRun({
      id: 'r-async',
      status: 'completed',
      progressPct: 100,
      equityCurve: [{ time: '2026-03-02T12:00:00Z', balance: 5000, equity: 5100, drawdownPct: 0 }],
    })
    const trade = {
      tradeNumber: 1, symbol: 'EURUSD', side: 'BUY', volumeLots: 0.1,
      entryTime: '2026-03-02T12:00:00Z', entryPrice: 1.1, exitTime: '2026-03-02T12:15:00Z',
      exitPrice: 1.11, sl: null, tp: null, exitReason: 'TP', grossPnl: 100,
      commission: 0.7, netPnl: 99.3, intraBarAmbiguous: false,
    }
    const dataset = {
      symbol: 'EURUSD', timeframe: 'M15', count: 250,
      firstTime: '2026-03-01T00:00:00Z', lastTime: '2026-03-10T23:45:00Z',
    }

    bApi.createRun.mockResolvedValue(queued)
    bApi.getRun
      .mockResolvedValueOnce(queued)
      .mockResolvedValueOnce(running)
      .mockResolvedValueOnce(completed)
    bApi.listRunTrades.mockResolvedValue(page([trade]))
    bApi.listCandleSymbols.mockResolvedValue([dataset])

    const store = useStrategiesStore()
    await store.runBacktest({
      strategyId: 's1',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 5000,
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })

    expect(bApi.createRun).toHaveBeenCalledWith(expect.objectContaining({
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    }))
    expect(store.selectedRun?.status).toBe('queued')
    expect(store.selectedRunTrades).toEqual([])

    await vi.advanceTimersByTimeAsync(800)
    expect(store.selectedRun?.status).toBe('running')
    expect(store.selectedRun?.progressPct).toBe(55)
    expect(store.runs[0].progressPct).toBe(55)

    await vi.advanceTimersByTimeAsync(800)
    expect(store.selectedRun?.status).toBe('completed')
    expect(store.selectedRun?.progressPct).toBe(100)
    expect(bApi.listRunTrades).toHaveBeenCalledWith('r-async', 1, 20)
    expect(bApi.listCandleSymbols).toHaveBeenCalledTimes(1)
    expect(store.selectedRunTrades).toHaveLength(1)
    expect(store.candleSymbols).toEqual([dataset])

    // Polling stops once terminal
    await vi.advanceTimersByTimeAsync(2400)
    expect(bApi.getRun).toHaveBeenCalledTimes(3)
  })

  it('stops polling and exposes selectedRun.errorMessage when backtest fails', async () => {
    vi.useFakeTimers()
    const pending = makeRun({ id: 'r-fail', status: 'pending', progressPct: 10, reconciliationOk: null })
    const failed = makeRun({
      id: 'r-fail', status: 'failed', progressPct: 10, errorMessage: 'No candles available for range', reconciliationOk: null,
    })

    bApi.createRun.mockResolvedValue(pending)
    bApi.getRun.mockResolvedValueOnce(pending).mockResolvedValueOnce(failed)

    const store = useStrategiesStore()
    await store.runBacktest({ strategyId: 's1', symbol: 'EURUSD', timeframe: 'M15', initialBalance: 5000 })
    expect(store.selectedRun?.status).toBe('pending')

    await vi.advanceTimersByTimeAsync(800)
    expect(store.selectedRun?.status).toBe('failed')
    expect(store.selectedRun?.errorMessage).toBe('No candles available for range')
    expect(bApi.listRunTrades).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(2400)
    expect(bApi.getRun).toHaveBeenCalledTimes(2)
  })

  it('resumes polling when inspecting a running run and cancels polling on resetUserStores()', async () => {
    vi.useFakeTimers()
    const running = makeRun({ id: 'r-hist', status: 'running', progressPct: 30, reconciliationOk: null })
    const completed = makeRun({ id: 'r-hist', status: 'completed', progressPct: 100 })

    bApi.getRun.mockResolvedValueOnce(running).mockResolvedValueOnce(running).mockResolvedValueOnce(completed)
    bApi.listRunTrades.mockResolvedValue(page([]))
    bApi.listCandleSymbols.mockResolvedValue([])

    const store = useStrategiesStore()
    await store.inspectRun('r-hist')
    expect(store.selectedRun?.status).toBe('running')

    await vi.advanceTimersByTimeAsync(800)
    expect(bApi.getRun).toHaveBeenCalledTimes(2)

    // Logout / user switch cancels active polling timer cleanly
    resetUserStores()
    expect(store.selectedRun).toBeNull()
    await vi.advanceTimersByTimeAsync(2400)
    expect(bApi.getRun).toHaveBeenCalledTimes(2)
  })

  it('polls syncCandlesFromMt5 until ACKED_DONE, refreshes candleSymbols, and sets completion message', async () => {
    vi.useFakeTimers()
    const dataset = {
      symbol: 'EURUSD',
      timeframe: 'M15',
      count: 960,
      firstTime: '2026-03-01T00:00:00Z',
      lastTime: '2026-03-10T23:45:00Z',
    }
    bApi.syncCandles.mockResolvedValue({
      commandId: 'sync-1',
      accountRef: '123@Demo',
      status: 'PENDING',
      message: 'Syncing EURUSD M15 from MT5...',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })
    bApi.getCandleSyncStatus
      .mockResolvedValueOnce({
        commandId: 'sync-1',
        accountRef: '123@Demo',
        status: 'CLAIMED',
        message: 'Fetching bars from MT5 terminal...',
        symbol: 'EURUSD',
        timeframe: 'M15',
      })
      .mockResolvedValueOnce({
        commandId: 'sync-1',
        accountRef: '123@Demo',
        status: 'ACKED_DONE',
        message: 'Synced 960 EURUSD M15 bars from MT5.',
        symbol: 'EURUSD',
        timeframe: 'M15',
      })
    bApi.listCandleSymbols.mockResolvedValue([dataset])

    const store = useStrategiesStore()
    await store.syncCandlesFromMt5({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })

    expect(store.syncingCandles).toBe(true)
    expect(bApi.syncCandles).toHaveBeenCalledWith({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })

    await vi.advanceTimersByTimeAsync(1500)
    expect(bApi.getCandleSyncStatus).toHaveBeenCalledTimes(1)
    expect(store.syncingCandles).toBe(true)
    expect(store.candleSyncMessage).toBe('Fetching bars from MT5 terminal...')

    await vi.advanceTimersByTimeAsync(1500)
    expect(bApi.getCandleSyncStatus).toHaveBeenCalledTimes(2)
    expect(bApi.listCandleSymbols).toHaveBeenCalledTimes(1)
    expect(store.candleSymbols).toEqual([dataset])
    expect(store.syncingCandles).toBe(false)
    expect(store.candleSyncMessage).toBe('Synced 960 EURUSD M15 bars from MT5.')

    // Polling stops once terminal
    await vi.advanceTimersByTimeAsync(3000)
    expect(bApi.getCandleSyncStatus).toHaveBeenCalledTimes(2)
  })

  it('records error and clears syncingCandles when syncCandlesFromMt5 receives ACKED_REJECTED or EXPIRED', async () => {
    vi.useFakeTimers()
    bApi.syncCandles.mockResolvedValue({
      commandId: 'sync-err',
      accountRef: '123@Demo',
      status: 'PENDING',
      message: 'Queued',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })
    bApi.getCandleSyncStatus.mockResolvedValueOnce({
      commandId: 'sync-err',
      accountRef: '123@Demo',
      status: 'ACKED_REJECTED',
      message: 'Symbol not available in Market Watch',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })

    const store = useStrategiesStore()
    await store.syncCandlesFromMt5({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })

    await vi.advanceTimersByTimeAsync(1500)
    expect(store.syncingCandles).toBe(false)
    expect(store.errorCode).toBe('CANDLE_SYNC_ACKED_REJECTED')
    expect(store.errorMessage).toBe('Symbol not available in Market Watch')
    expect(store.candleSyncMessage).toBe('Symbol not available in Market Watch')

    // Expired path
    bApi.syncCandles.mockResolvedValue({
      commandId: 'sync-exp',
      accountRef: '123@Demo',
      status: 'PENDING',
      message: 'Queued',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })
    bApi.getCandleSyncStatus.mockResolvedValueOnce({
      commandId: 'sync-exp',
      accountRef: '123@Demo',
      status: 'EXPIRED',
      message: 'EA did not respond before TTL',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })

    await store.syncCandlesFromMt5({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })
    await vi.advanceTimersByTimeAsync(1500)
    expect(store.syncingCandles).toBe(false)
    expect(store.errorCode).toBe('CANDLE_SYNC_EXPIRED')
    expect(store.candleSyncMessage).toBe('EA did not respond before TTL')
  })

  it('cancels active candle sync polling on stopBacktestPolling() and resetUserStores()', async () => {
    vi.useFakeTimers()
    bApi.syncCandles.mockResolvedValue({
      commandId: 'sync-cancel',
      accountRef: '123@Demo',
      status: 'PENDING',
      message: 'Queued',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })
    bApi.getCandleSyncStatus.mockResolvedValue({
      commandId: 'sync-cancel',
      accountRef: '123@Demo',
      status: 'PENDING',
      message: 'Waiting for EA...',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })

    const store = useStrategiesStore()
    await store.syncCandlesFromMt5({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })
    expect(store.syncingCandles).toBe(true)

    store.stopBacktestPolling()
    expect(store.syncingCandles).toBe(false)
    await vi.advanceTimersByTimeAsync(3000)
    expect(bApi.getCandleSyncStatus).not.toHaveBeenCalled()

    await store.syncCandlesFromMt5({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })
    await vi.advanceTimersByTimeAsync(1500)
    expect(bApi.getCandleSyncStatus).toHaveBeenCalledTimes(1)

    resetUserStores()
    expect(store.syncingCandles).toBe(false)
    expect(store.candleSyncMessage).toBeNull()
    await vi.advanceTimersByTimeAsync(3000)
    expect(bApi.getCandleSyncStatus).toHaveBeenCalledTimes(1)
  })

  it('supports up to 120 poll ticks in pollRunStatus for 1-year auto-sync runs', async () => {
    vi.useFakeTimers()
    const running = makeRun({ id: 'r-1y', status: 'running', progressPct: 20, reconciliationOk: null })
    const completed = makeRun({ id: 'r-1y', status: 'completed', progressPct: 100 })
    bApi.getRun.mockImplementation(async () =>
      bApi.getRun.mock.calls.length >= 85 ? completed : running,
    )
    bApi.listRunTrades.mockResolvedValue(page([]))
    bApi.listCandleSymbols.mockResolvedValue([])

    const store = useStrategiesStore()
    store.pollRunStatus('r-1y')

    await vi.advanceTimersByTimeAsync(85 * 800)
    expect(bApi.getRun).toHaveBeenCalledTimes(85)
    expect(store.selectedRun?.status).toBe('completed')
  })

  it('lazily fetches benchmarks/costSensitivity on inspectRun and caches trade chart context in Map', async () => {
    const completed = makeRun({ id: 'r-010', status: 'completed', progressPct: 100 })
    const bench = { runId: 'r-010', dataIntegrity: null, benchmarkSuite: null, periodStability: null }
    const cost = { runId: 'r-010', costSensitivity: null }
    const ctx60 = {
      trade: {
        tradeNumber: 2, symbol: 'EURUSD', side: 'BUY', volumeLots: 0.1,
        entryTime: '2026-03-02T12:00:00Z', exitTime: '2026-03-02T14:00:00Z',
        entryPrice: 1.085, exitPrice: 1.09, slPrice: 1.083, initialSl: 1.083, finalSl: 1.085,
        tpPrice: 1.09, beTriggeredAt: '2026-03-02T13:00:00Z', initialRiskUsd: 20, rMultiple: 2.5,
        grossPnl: 50, commission: 0.7, swapUsd: 0, netPnl: 49.3, exitReason: 'TP', intraBarAmbiguous: false,
      },
      bars: [{ time: '2026-03-02T12:00:00Z', open: 1.085, high: 1.086, low: 1.084, close: 1.0855, volume: 100 }],
      entryBarIndex: 0,
      exitBarIndex: 0,
      windowTruncated: false,
      anchorGapBars: 0,
    }
    const ctx120 = { ...ctx60, windowTruncated: true, anchorGapBars: 15 }

    bApi.getRun.mockResolvedValue(completed)
    bApi.listRunTrades.mockResolvedValue(page([]))
    bApi.getRunBenchmarks.mockResolvedValue(bench)
    bApi.getRunCostSensitivity.mockResolvedValue(cost)
    bApi.getTradeChartContext.mockResolvedValueOnce(ctx60).mockResolvedValueOnce(ctx120)

    const store = useStrategiesStore()
    await store.inspectRun('r-010')
    await Promise.resolve()

    expect(bApi.getRunBenchmarks).toHaveBeenCalledWith('r-010')
    expect(bApi.getRunCostSensitivity).toHaveBeenCalledWith('r-010')
    expect(store.selectedRunBenchmarks).toEqual(bench)
    expect(store.selectedRunCostSensitivity).toEqual(cost)

    // First call fetches from API and caches
    const first = await store.loadTradeContext('r-010', 2, 60, 30)
    expect(first).toEqual(ctx60)
    expect(bApi.getTradeChartContext).toHaveBeenCalledTimes(1)
    expect(bApi.getTradeChartContext).toHaveBeenCalledWith('r-010', 2, 60, 30)

    // Second call with same key hits Map cache (zero HTTP calls)
    const second = await store.loadTradeContext('r-010', 2, 60, 30)
    expect(second).toEqual(ctx60)
    expect(bApi.getTradeChartContext).toHaveBeenCalledTimes(1)
    expect(store.activeTradeContext).toEqual(ctx60)

    // Expanded context (120/80) uses distinct cache key and fetches
    const expanded = await store.loadTradeContext('r-010', 2, 120, 80)
    expect(expanded).toEqual(ctx120)
    expect(bApi.getTradeChartContext).toHaveBeenCalledTimes(2)
    expect(bApi.getTradeChartContext).toHaveBeenLastCalledWith('r-010', 2, 120, 80)

    // Error handling preserves requestId in tradeContextError
    bApi.getTradeChartContext.mockRejectedValueOnce(
      new ApiError('NOT_FOUND', 'Trade not found', 404, undefined, 'req-xyz-123'),
    )
    const failed = await store.loadTradeContext('r-010', 99, 60, 30)
    expect(failed).toBeNull()
    expect(store.tradeContextError).toEqual({
      code: 'NOT_FOUND',
      message: 'Trade not found',
      status: 404,
      requestId: 'req-xyz-123',
    })

    // resetUserStores clears all Spec 010 inspector & benchmark state
    resetUserStores()
    expect(store.selectedRunBenchmarks).toBeNull()
    expect(store.selectedRunCostSensitivity).toBeNull()
    expect(store.tradeContextCache.size).toBe(0)
    expect(store.activeTradeContext).toBeNull()
    expect(store.tradeContextError).toBeNull()
    expect(store.selectedRunTradesPagination).toBeNull()
    expect(store.loadingRunTrades).toBe(false)
  })

  it('paginates run trades with pageSize=20, toggles favorites, and updates activeVersion on addVersion', async () => {
    const completed = makeRun({ id: 'r-page', status: 'completed', progressPct: 100, isFavorite: false })
    const page1 = {
      items: [{ tradeNumber: 1, symbol: 'EURUSD', side: 'BUY', volumeLots: 0.1, entryTime: 't1', entryPrice: 1.1, exitTime: 't2', exitPrice: 1.11, sl: null, tp: null, exitReason: 'TP', grossPnl: 10, commission: 0.7, netPnl: 9.3, intraBarAmbiguous: false, initialSl: null, finalSl: null, initialRiskUsd: null, rMultiple: null, swapUsd: 0, beTriggeredAt: null }],
      pagination: { page: 1, pageSize: 20, totalItems: 35, totalPages: 2, hasNext: true, hasPrev: false },
    }
    const page2 = {
      items: [{ tradeNumber: 21, symbol: 'EURUSD', side: 'SELL', volumeLots: 0.1, entryTime: 't3', entryPrice: 1.11, exitTime: 't4', exitPrice: 1.10, sl: null, tp: null, exitReason: 'TP', grossPnl: 10, commission: 0.7, netPnl: 9.3, intraBarAmbiguous: false, initialSl: null, finalSl: null, initialRiskUsd: null, rMultiple: null, swapUsd: 0, beTriggeredAt: null }],
      pagination: { page: 2, pageSize: 20, totalItems: 35, totalPages: 2, hasNext: false, hasPrev: true },
    }
    bApi.getRun.mockResolvedValue(completed)
    bApi.listRunTrades.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2)
    bApi.getRunBenchmarks.mockResolvedValue(null)
    bApi.getRunCostSensitivity.mockResolvedValue(null)

    const store = useStrategiesStore()
    await store.inspectRun('r-page')
    expect(bApi.listRunTrades).toHaveBeenCalledWith('r-page', 1, 20)
    expect(store.selectedRunTradesPagination).toEqual(page1.pagination)
    expect(store.selectedRunTrades).toHaveLength(1)

    await store.loadRunTradesPage('r-page', 2, 20)
    expect(bApi.listRunTrades).toHaveBeenLastCalledWith('r-page', 2, 20)
    expect(store.selectedRunTradesPagination?.page).toBe(2)
    expect(store.selectedRunTrades[0].tradeNumber).toBe(21)
    expect(store.loadingRunTrades).toBe(false)

    // Toggle favorite updates both runs[] and selectedRun
    const favorited = { ...completed, isFavorite: true }
    bApi.setRunFavorite.mockResolvedValueOnce(favorited)
    await store.toggleRunFavorite('r-page', true)
    expect(bApi.setRunFavorite).toHaveBeenCalledWith('r-page', true)
    expect(store.runs.find((r) => r.id === 'r-page')?.isFavorite).toBe(true)
    expect(store.selectedRun?.isFavorite).toBe(true)

    // addVersion forwards riskConfig/executionGuards and bumps activeVersion on strategies & selectedStrategy
    store.strategies = [
      { id: 's1', name: 'Trend', templateKey: 'ema_atr_trend', description: null, activeVersion: 1, createdAt: 'c', updatedAt: 'u' },
    ]
    store.selectedStrategy = store.strategies[0]
    const v2 = {
      id: 'v2',
      strategyId: 's1',
      versionNumber: 2,
      templateKey: 'ema_atr_trend',
      params: { fast_period: 14 },
      causalityMode: 'closed_bar_t_to_t_plus_1',
      notes: 'Better fast period',
      riskConfig: null,
      executionGuards: null,
      createdAt: '2026-12-18T00:00:00Z',
    }
    sApi.addVersion.mockResolvedValueOnce(v2)
    await store.addVersion('s1', { fast_period: 14 }, 'Better fast period', { riskConfig: null, executionGuards: null })
    expect(sApi.addVersion).toHaveBeenCalledWith('s1', { fast_period: 14 }, 'Better fast period', { riskConfig: null, executionGuards: null })
    expect(store.strategies[0].activeVersion).toBe(2)
    expect(store.selectedStrategy?.activeVersion).toBe(2)
    expect(store.selectedVersions[0].id).toBe('v2')
  })

  it('exports strategy config by resolving activeVersionId or fetching strategy detail', async () => {
    const store = useStrategiesStore()
    store.strategies = [
      { id: 's-1', name: 'Trend', templateKey: 'ema_atr_trend', description: null, activeVersion: 1, activeVersionId: 'v-1', createdAt: 'c', updatedAt: 'u' },
      { id: 's-2', name: 'DSL', kind: 'custom_dsl', templateKey: null, description: null, activeVersion: 2, activeVersionId: null, createdAt: 'c', updatedAt: 'u' },
    ]
    const mockExport = {
      exportSchemaVersion: 1,
      exportedAt: '2026-12-18T12:00:00Z',
      strategy: { id: 's-1', name: 'Trend', description: null, kind: 'template', templateKey: 'ema_atr_trend', blueprintKey: null },
      version: { id: 'v-1', versionNumber: 1, causalityMode: 'closed_bar', notes: null, params: {}, definition: null, definitionSha256: null, warmupBars: 20, riskConfig: null, executionGuards: null },
      ruleSummaryEn: 'EN',
      ruleSummaryEs: 'ES',
    }
    sbApi.exportStrategyVersion.mockResolvedValueOnce(mockExport)

    const res1 = await store.exportStrategyConfig('s-1')
    expect(sbApi.exportStrategyVersion).toHaveBeenCalledWith('s-1', 'v-1')
    expect(res1).toEqual(mockExport)

    // When activeVersionId is absent, falls back to getStrategy()
    sApi.getStrategy.mockResolvedValueOnce({
      strategy: { id: 's-2', name: 'DSL', kind: 'custom_dsl', templateKey: null, description: null, activeVersion: 2, activeVersionId: 'v-2b', createdAt: 'c', updatedAt: 'u' },
      versions: [{ id: 'v-2b', strategyId: 's-2', versionNumber: 2, templateKey: null, params: {}, causalityMode: 'closed_bar', notes: null, createdAt: 'c' }],
    })
    sbApi.exportStrategyVersion.mockResolvedValueOnce({ ...mockExport, strategy: { ...mockExport.strategy, id: 's-2' } })

    await store.exportStrategyConfig('s-2')
    expect(sApi.getStrategy).toHaveBeenCalledWith('s-2')
    expect(sbApi.exportStrategyVersion).toHaveBeenLastCalledWith('s-2', 'v-2b')
    expect(store.exportingStrategyId).toBeNull()
  })
})
