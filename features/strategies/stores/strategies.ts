import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { bridgeApi, type BridgeSymbolSpec } from '~/features/mt5-connection'
import { strategiesApi } from '../api/strategiesApi'
import { parsePortableStrategyBundleJson, strategyBuilderApi } from '../api/strategyBuilderApi'
import { backtesterApi } from '../api/backtesterApi'
import { executionApi } from '../api/executionApi'
import { buildTradeContextCacheKey } from '../composables/strategyView'
import type {
  BacktestBatchDetail,
  BacktestBatchSummary,
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  BookMismatch,
  BrokerCapabilities,
  CandleSymbolInfo,
  CandleSyncJob,
  ClampEvent,
  CreateBacktestBatchInput,
  CreateBacktestRunInput,
  CreateDeploymentInput,
  CreateFromBacktestInput,
  Deployment,
  ExecutionEvent,
  ExecutionGuards,
  FlattenResult,
  LivePreflightReport,
  LiveRiskDisclaimer,
  PageMeta,
  PageResult,
  ParityDriftReport,
  PreflightReport,
  PreflightSyncResult,
  PromoteLiveInput,
  PromotionReadiness,
  RiskConfig,
  RunBenchmarks,
  RunCostSensitivity,
  StartBrokerDemoInput,
  StoreErrorInfo,
  StrategyConfigExport,
  StrategyTemplate,
  StrategyVersion,
  TradeChartContext,
  UserStrategy,
} from '../types'

const ACTIVE_RUN_STATUSES = new Set(['pending', 'queued', 'running'])
const POLL_INTERVAL_MS = 800
const MAX_POLL_TICKS = 120
const CANDLE_SYNC_POLL_INTERVAL_MS = 1500
const MAX_CANDLE_SYNC_POLL_TICKS = 45
export const DEFAULT_TRADES_PAGE_SIZE = 20

const isActiveRunStatus = (status: string): boolean => ACTIVE_RUN_STATUSES.has(status)

export const isPromotionEligible = (dep: Deployment): boolean =>
  dep.mode === 'broker_demo' && dep.paperTradesCount >= dep.minPaperTrades && !dep.hasUnresolvedMismatch

const toError = (err: unknown): StoreErrorInfo => {
  if (err instanceof ApiError) {
    return { code: err.code, message: err.message, status: err.status, requestId: err.requestId }
  }
  if (err instanceof Error) return { code: 'UNKNOWN_ERROR', message: err.message, status: null, requestId: null }
  return { code: 'UNKNOWN_ERROR', message: 'Request failed', status: null, requestId: null }
}

export const useStrategiesStore = defineStore('strategies', () => {
  const catalog = ref<StrategyTemplate[]>([])
  const strategies = ref<UserStrategy[]>([])
  const selectedStrategy = ref<UserStrategy | null>(null)
  const selectedVersions = ref<StrategyVersion[]>([])
  const candleSymbols = ref<CandleSymbolInfo[]>([])
  const runs = ref<BacktestRunSummary[]>([])
  const selectedRun = ref<BacktestRunDetail | null>(null)
  const batches = ref<BacktestBatchSummary[]>([])
  const selectedBatch = ref<BacktestBatchDetail | null>(null)
  const selectedRunTrades = ref<BacktestTrade[]>([])
  const selectedRunTradesPagination = ref<PageMeta | null>(null)
  const loadingRunTrades = ref(false)
  const selectedRunBenchmarks = ref<RunBenchmarks | null>(null)
  const selectedRunCostSensitivity = ref<RunCostSensitivity | null>(null)
  const loadingBenchmarks = ref(false)
  const loadingCostSensitivity = ref(false)
  const tradeContextMap = new Map<string, TradeChartContext>()
  const tradeContextCacheVersion = ref(0)
  const tradeContextCache = computed(() => {
    void tradeContextCacheVersion.value
    return tradeContextMap
  })
  const activeTradeContext = ref<TradeChartContext | null>(null)
  const loadingTradeContext = ref(false)
  const tradeContextError = ref<StoreErrorInfo | null>(null)
  const deployments = ref<Deployment[]>([])
  const selectedEvents = ref<ExecutionEvent[]>([])
  const chainValid = ref<boolean>(true)
  const lastClamps = ref<ClampEvent[]>([])
  const lastMismatches = ref<BookMismatch[]>([])
  const capabilities = ref<BrokerCapabilities | null>(null)
  const preflightByDeployment = ref<Record<string, PreflightReport>>({})
  const livePreflightByDeployment = ref<Record<string, LivePreflightReport>>({})
  const liveDisclaimer = ref<LiveRiskDisclaimer | null>(null)
  const parityByDeployment = ref<Record<string, ParityDriftReport>>({})
  const bridgeSymbolsByAccount = ref<Record<string, BridgeSymbolSpec[]>>({})
  const loadingPreflightId = ref<string | null>(null)
  const loadingLivePreflightId = ref<string | null>(null)
  const loadingLiveDisclaimer = ref(false)
  const syncingPreflightId = ref<string | null>(null)
  const loadingParityId = ref<string | null>(null)
  const loadingBridgeSymbolsAccount = ref<string | null>(null)
  const promotionReadinessByVersion = ref<Record<string, PromotionReadiness>>({})
  const checkingPromotionVersionId = ref<string | null>(null)
  const exportingStrategyId = ref<string | null>(null)
  const loadingWorkspace = ref(false)
  const runningAction = ref(false)
  const syncingCandles = ref(false)
  const candleSyncMessage = ref<string | null>(null)
  const errorCode = ref<string | null>(null)
  const errorMessage = ref<string | null>(null)
  const errorStatus = ref<number | null>(null)
  const errorRequestId = ref<string | null>(null)

  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let activePollRunId: string | null = null
  let pollToken = 0
  let batchPollTimer: ReturnType<typeof setTimeout> | null = null
  let activePollBatchId: string | null = null
  let batchPollToken = 0
  let syncPollTimer: ReturnType<typeof setTimeout> | null = null
  let activeSyncCommandId: string | null = null
  let syncPollToken = 0
  let tradeContextToken = 0

  const clearError = () => {
    errorCode.value = null
    errorMessage.value = null
    errorStatus.value = null
    errorRequestId.value = null
  }

  const clearTradeInspector = () => {
    tradeContextToken += 1
    activeTradeContext.value = null
    loadingTradeContext.value = false
    tradeContextError.value = null
  }

  const stopCandleSyncPolling = () => {
    syncPollToken += 1
    activeSyncCommandId = null
    if (syncPollTimer !== null) {
      clearTimeout(syncPollTimer)
      syncPollTimer = null
    }
    syncingCandles.value = false
  }

  const stopBatchPolling = () => {
    batchPollToken += 1
    activePollBatchId = null
    if (batchPollTimer !== null) {
      clearTimeout(batchPollTimer)
      batchPollTimer = null
    }
  }

  const stopBacktestPolling = () => {
    pollToken += 1
    activePollRunId = null
    if (pollTimer !== null) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
    stopBatchPolling()
    stopCandleSyncPolling()
  }

  const upsertBatch = (batch: BacktestBatchSummary) => {
    const idx = batches.value.findIndex((b) => b.id === batch.id)
    if (idx >= 0) {
      batches.value = batches.value.map((b, i) => (i === idx ? batch : b))
    } else {
      batches.value = [batch, ...batches.value]
    }
  }

  const upsertRun = (run: BacktestRunSummary) => {
    const idx = runs.value.findIndex((r) => r.id === run.id)
    if (idx >= 0) {
      runs.value = runs.value.map((r, i) => (i === idx ? run : r))
    } else {
      runs.value = [run, ...runs.value]
    }
  }

  const recordError = (err: unknown) => {
    const parsed = toError(err)
    errorCode.value = parsed.code
    errorMessage.value = parsed.message
    errorStatus.value = parsed.status
    errorRequestId.value = parsed.requestId
  }

  const loadRunBenchmarks = async (runId: string): Promise<RunBenchmarks | null> => {
    loadingBenchmarks.value = true
    try {
      const result = await backtesterApi.getRunBenchmarks(runId)
      if (selectedRun.value?.id === runId || !selectedRun.value) {
        selectedRunBenchmarks.value = result
      }
      return result
    } catch {
      if (selectedRun.value?.id === runId) {
        selectedRunBenchmarks.value = null
      }
      return null
    } finally {
      loadingBenchmarks.value = false
    }
  }

  const loadRunCostSensitivity = async (runId: string): Promise<RunCostSensitivity | null> => {
    loadingCostSensitivity.value = true
    try {
      const result = await backtesterApi.getRunCostSensitivity(runId)
      if (selectedRun.value?.id === runId || !selectedRun.value) {
        selectedRunCostSensitivity.value = result
      }
      return result
    } catch {
      if (selectedRun.value?.id === runId) {
        selectedRunCostSensitivity.value = null
      }
      return null
    } finally {
      loadingCostSensitivity.value = false
    }
  }

  const loadTradeContext = async (
    runId: string,
    tradeNumber: number,
    barsBefore = 60,
    barsAfter = 30,
  ): Promise<TradeChartContext | null> => {
    const key = buildTradeContextCacheKey(runId, tradeNumber, barsBefore, barsAfter)
    const cached = tradeContextMap.get(key)
    if (cached) {
      tradeContextToken += 1
      loadingTradeContext.value = false
      tradeContextError.value = null
      activeTradeContext.value = cached
      return cached
    }

    const myToken = ++tradeContextToken
    loadingTradeContext.value = true
    tradeContextError.value = null
    try {
      const ctx = await backtesterApi.getTradeChartContext(runId, tradeNumber, barsBefore, barsAfter)
      tradeContextMap.set(key, ctx)
      tradeContextCacheVersion.value += 1
      if (myToken !== tradeContextToken) return ctx
      activeTradeContext.value = ctx
      return ctx
    } catch (err) {
      if (myToken !== tradeContextToken) return null
      tradeContextError.value = toError(err)
      activeTradeContext.value = null
      return null
    } finally {
      if (myToken === tradeContextToken) {
        loadingTradeContext.value = false
      }
    }
  }

  const loadRunTradesPage = async (
    runId: string,
    page = 1,
    pageSize = DEFAULT_TRADES_PAGE_SIZE,
  ): Promise<PageResult<BacktestTrade> | null> => {
    loadingRunTrades.value = true
    try {
      const tradesPage = await backtesterApi.listRunTrades(runId, page, pageSize)
      if (!selectedRun.value || selectedRun.value.id === runId) {
        selectedRunTrades.value = tradesPage?.items ?? []
        selectedRunTradesPagination.value = tradesPage?.pagination ?? null
      }
      return tradesPage
    } catch (err) {
      recordError(err)
      return null
    } finally {
      loadingRunTrades.value = false
    }
  }

  const loadCompletedRunArtifacts = async (runId: string) => {
    const [, symbols] = await Promise.all([
      loadRunTradesPage(runId, 1, DEFAULT_TRADES_PAGE_SIZE),
      backtesterApi.listCandleSymbols(),
    ])
    if (Array.isArray(symbols)) {
      candleSymbols.value = symbols
    }
    void Promise.allSettled([
      loadRunBenchmarks(runId),
      loadRunCostSensitivity(runId),
    ])
  }

  const loadWorkspace = async () => {
    loadingWorkspace.value = true
    clearError()
    try {
      const [cat, stratPage, runPage, favRunPage, symbols, depPage, caps] = await Promise.all([
        strategiesApi.listCatalog(),
        strategiesApi.listStrategies(1, 100),
        backtesterApi.listRuns(1, 50, false),
        backtesterApi.listRuns(1, 100, true),
        backtesterApi.listCandleSymbols(),
        executionApi.listDeployments(),
        executionApi.getCapabilities('mt5-hedging'),
      ])
      const seenRunIds = new Set<string>()
      const mergedRuns: BacktestRunSummary[] = []
      for (const item of [...runPage.items, ...favRunPage.items]) {
        if (seenRunIds.has(item.id)) continue
        seenRunIds.add(item.id)
        mergedRuns.push(item)
      }
      catalog.value = cat
      strategies.value = stratPage.items
      runs.value = mergedRuns
      candleSymbols.value = symbols
      deployments.value = depPage.items
      capabilities.value = caps
      if (typeof backtesterApi.listBatches === 'function') {
        try {
          const batchPage = await backtesterApi.listBatches(1, 20)
          batches.value = batchPage.items
        } catch {
          // Optional endpoint on older backends; keep workspace usable
        }
      }
    } catch (err) {
      recordError(err)
    } finally {
      loadingWorkspace.value = false
    }
  }

  const selectStrategy = async (strategyId: string) => {
    clearError()
    try {
      const detail = await strategiesApi.getStrategy(strategyId)
      selectedStrategy.value = detail.strategy
      selectedVersions.value = detail.versions
    } catch (err) {
      recordError(err)
    }
  }

  const createStrategy = async (payload: {
    name: string
    templateKey: string
    params: Record<string, number>
    description?: string | null
    notes?: string | null
    riskConfig?: RiskConfig | null
    executionGuards?: ExecutionGuards | null
  }) => {
    runningAction.value = true
    clearError()
    try {
      const created = await strategiesApi.createStrategy(payload)
      strategies.value = [created.strategy, ...strategies.value]
      selectedStrategy.value = created.strategy
      selectedVersions.value = [created.version]
      return created
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const addVersion = async (
    strategyId: string,
    params: Record<string, number>,
    notes?: string | null,
    options?: {
      riskConfig?: RiskConfig | null
      executionGuards?: ExecutionGuards | null
    },
  ) => {
    runningAction.value = true
    clearError()
    try {
      const version = await strategiesApi.addVersion(strategyId, params, notes, options)
      selectedVersions.value = [version, ...selectedVersions.value]
      strategies.value = strategies.value.map((s) =>
        s.id === strategyId
          ? { ...s, activeVersion: version.versionNumber, updatedAt: version.createdAt }
          : s,
      )
      if (selectedStrategy.value?.id === strategyId) {
        selectedStrategy.value = {
          ...selectedStrategy.value,
          activeVersion: version.versionNumber,
          updatedAt: version.createdAt,
        }
      }
      return version
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const importCsv = async (symbol: string, timeframe: string, csvContent: string) => {
    runningAction.value = true
    clearError()
    try {
      const res = await backtesterApi.importCandlesCsv(symbol, timeframe, csvContent)
      candleSymbols.value = await backtesterApi.listCandleSymbols()
      return res
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const formatSyncDoneMessage = (job: CandleSyncJob): string => {
    const msg = job.message?.trim()
    if (msg && msg.toLowerCase() !== 'ok') return msg
    return `Synced ${job.symbol} ${job.timeframe} candles from MT5.`
  }

  const syncCandlesFromMt5 = async (payload: {
    symbol: string
    timeframe: string
    startDate: string
    endDate: string
    accountRef?: string | null
  }): Promise<CandleSyncJob | null> => {
    stopCandleSyncPolling()
    const myToken = ++syncPollToken
    syncingCandles.value = true
    candleSyncMessage.value = null
    clearError()

    try {
      const job = await backtesterApi.syncCandles(payload)
      if (myToken !== syncPollToken) return null

      if (job.status === 'ACKED_DONE') {
        const symbols = await backtesterApi.listCandleSymbols()
        if (myToken !== syncPollToken) return null
        if (Array.isArray(symbols)) {
          candleSymbols.value = symbols
        }
        candleSyncMessage.value = formatSyncDoneMessage(job)
        syncingCandles.value = false
        return job
      }

      if (job.status === 'ACKED_REJECTED' || job.status === 'EXPIRED') {
        const msg = job.message || `MT5 candle sync ${job.status.toLowerCase()}.`
        candleSyncMessage.value = msg
        recordError(new ApiError(`CANDLE_SYNC_${job.status}`, msg, 400))
        syncingCandles.value = false
        return job
      }

      candleSyncMessage.value =
        job.message || `Syncing ${job.symbol} ${job.timeframe} historical candles from MT5...`
      activeSyncCommandId = job.commandId
      let ticks = 0

      const scheduleNext = () => {
        if (myToken !== syncPollToken || activeSyncCommandId !== job.commandId) return
        if (ticks >= MAX_CANDLE_SYNC_POLL_TICKS) {
          const timeoutMsg = 'MT5 candle sync timed out waiting for EA response.'
          candleSyncMessage.value = timeoutMsg
          recordError(new ApiError('CANDLE_SYNC_TIMEOUT', timeoutMsg, 408))
          stopCandleSyncPolling()
          return
        }
        syncPollTimer = setTimeout(() => {
          void tick()
        }, CANDLE_SYNC_POLL_INTERVAL_MS)
      }

      const tick = async () => {
        syncPollTimer = null
        if (myToken !== syncPollToken || activeSyncCommandId !== job.commandId) return
        ticks += 1
        try {
          const status = await backtesterApi.getCandleSyncStatus(job.commandId)
          if (myToken !== syncPollToken || activeSyncCommandId !== job.commandId) return

          if (status.status === 'ACKED_DONE') {
            activeSyncCommandId = null
            const symbols = await backtesterApi.listCandleSymbols()
            if (myToken !== syncPollToken) return
            if (Array.isArray(symbols)) {
              candleSymbols.value = symbols
            }
            candleSyncMessage.value = formatSyncDoneMessage(status)
            syncingCandles.value = false
            return
          }

          if (status.status === 'ACKED_REJECTED' || status.status === 'EXPIRED') {
            const msg = status.message || `MT5 candle sync ${status.status.toLowerCase()}.`
            candleSyncMessage.value = msg
            recordError(new ApiError(`CANDLE_SYNC_${status.status}`, msg, 400))
            stopCandleSyncPolling()
            return
          }

          if (status.message) {
            candleSyncMessage.value = status.message
          }
          scheduleNext()
        } catch (err) {
          if (myToken !== syncPollToken || activeSyncCommandId !== job.commandId) return
          const parsed = toError(err)
          candleSyncMessage.value = parsed.message
          recordError(err)
          stopCandleSyncPolling()
        }
      }

      scheduleNext()
      return job
    } catch (err) {
      if (myToken !== syncPollToken) return null
      const parsed = toError(err)
      candleSyncMessage.value = parsed.message
      recordError(err)
      syncingCandles.value = false
      return null
    }
  }

  const pollRunStatus = (runId: string) => {
    stopBacktestPolling()
    activePollRunId = runId
    const myToken = pollToken
    let ticks = 0

    const scheduleNext = () => {
      if (myToken !== pollToken || activePollRunId !== runId) return
      if (ticks >= MAX_POLL_TICKS) {
        stopBacktestPolling()
        return
      }
      pollTimer = setTimeout(() => {
        void tick()
      }, POLL_INTERVAL_MS)
    }

    const tick = async () => {
      pollTimer = null
      if (myToken !== pollToken || activePollRunId !== runId) return
      ticks += 1
      try {
        const detail = await backtesterApi.getRun(runId)
        if (myToken !== pollToken || activePollRunId !== runId) return
        selectedRun.value = detail
        upsertRun(detail)

        if (detail.status === 'completed') {
          stopBacktestPolling()
          await loadCompletedRunArtifacts(runId)
          return
        }

        if (detail.status === 'failed' || !isActiveRunStatus(detail.status)) {
          stopBacktestPolling()
          return
        }

        scheduleNext()
      } catch (err) {
        if (myToken !== pollToken || activePollRunId !== runId) return
        recordError(err)
        stopBacktestPolling()
      }
    }

    scheduleNext()
  }

  const runBacktest = async (payload: CreateBacktestRunInput) => {
    stopBacktestPolling()
    clearTradeInspector()
    selectedRunBenchmarks.value = null
    selectedRunCostSensitivity.value = null
    runningAction.value = true
    clearError()
    try {
      const created = await backtesterApi.createRun(payload)
      const detail = await backtesterApi.getRun(created.id)
      selectedRun.value = detail
      selectedRunTrades.value = []
      selectedRunTradesPagination.value = null
      upsertRun(detail)

      if (detail.status === 'completed') {
        await loadCompletedRunArtifacts(detail.id)
      } else if (isActiveRunStatus(detail.status)) {
        pollRunStatus(detail.id)
      }
      return detail
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const inspectRun = async (runId: string) => {
    stopBacktestPolling()
    clearTradeInspector()
    selectedRunBenchmarks.value = null
    selectedRunCostSensitivity.value = null
    clearError()
    try {
      const detail = await backtesterApi.getRun(runId)
      selectedRun.value = detail
      upsertRun(detail)
      if (detail.status === 'completed') {
        await loadRunTradesPage(runId, 1, DEFAULT_TRADES_PAGE_SIZE)
        void Promise.allSettled([
          loadRunBenchmarks(runId),
          loadRunCostSensitivity(runId),
        ])
      } else {
        selectedRunTrades.value = []
        selectedRunTradesPagination.value = null
        if (isActiveRunStatus(detail.status)) {
          pollRunStatus(runId)
        }
      }
      return detail
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const toggleRunFavorite = async (runId: string, isFavorite: boolean): Promise<BacktestRunDetail | null> => {
    clearError()
    try {
      const updated = await backtesterApi.setRunFavorite(runId, isFavorite)
      upsertRun(updated)
      if (selectedRun.value?.id === runId) {
        selectedRun.value = updated
      }
      return updated
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const loadBatches = async (strategyId?: string | null, favoritesOnly = false) => {
    try {
      const page = await backtesterApi.listBatches(1, 25, strategyId, favoritesOnly)
      batches.value = page.items
      return page.items
    } catch (err) {
      recordError(err)
      return []
    }
  }

  const pollBatchStatus = async (batchId: string, ticks = 0) => {
    const myToken = batchPollToken
    if (activePollBatchId !== batchId) return
    try {
      const detail = await backtesterApi.getBatch(batchId)
      if (myToken !== batchPollToken || activePollBatchId !== batchId) return
      selectedBatch.value = detail
      upsertBatch(detail)
      if (isActiveRunStatus(detail.status) && ticks < MAX_POLL_TICKS) {
        batchPollTimer = setTimeout(() => {
          void pollBatchStatus(batchId, ticks + 1)
        }, POLL_INTERVAL_MS)
      } else {
        activePollBatchId = null
        batchPollTimer = null
        if (typeof backtesterApi.listRuns === 'function') {
          try {
            const runPage = await backtesterApi.listRuns(1, 50, false)
            for (const r of runPage.items) upsertRun(r)
          } catch {
            // Non-blocking refresh of child runs
          }
        }
      }
    } catch (err) {
      if (myToken !== batchPollToken) return
      recordError(err)
      stopBatchPolling()
    }
  }

  const runMultiMarketBacktest = async (payload: CreateBacktestBatchInput) => {
    runningAction.value = true
    clearError()
    try {
      stopBatchPolling()
      const created = await backtesterApi.createBatch(payload)
      selectedBatch.value = created
      upsertBatch(created)
      if (isActiveRunStatus(created.status)) {
        activePollBatchId = created.id
        const myToken = ++batchPollToken
        batchPollTimer = setTimeout(() => {
          if (myToken === batchPollToken) {
            void pollBatchStatus(created.id, 1)
          }
        }, POLL_INTERVAL_MS)
      }
      return created
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const inspectBatch = async (batchId: string) => {
    clearError()
    try {
      stopBatchPolling()
      const detail = await backtesterApi.getBatch(batchId)
      selectedBatch.value = detail
      upsertBatch(detail)
      if (isActiveRunStatus(detail.status)) {
        activePollBatchId = detail.id
        const myToken = ++batchPollToken
        batchPollTimer = setTimeout(() => {
          if (myToken === batchPollToken) {
            void pollBatchStatus(detail.id, 1)
          }
        }, POLL_INTERVAL_MS)
      }
      return detail
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const toggleBatchFavorite = async (batchId: string, isFavorite: boolean) => {
    clearError()
    try {
      const updated = await backtesterApi.setBatchFavorite(batchId, isFavorite)
      upsertBatch(updated)
      if (selectedBatch.value?.id === batchId) {
        selectedBatch.value = updated
      }
      return updated
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const reset = () => {
    stopBacktestPolling()
    clearTradeInspector()
    catalog.value = []
    strategies.value = []
    selectedStrategy.value = null
    selectedVersions.value = []
    candleSymbols.value = []
    runs.value = []
    selectedRun.value = null
    batches.value = []
    selectedBatch.value = null
    selectedRunTrades.value = []
    selectedRunTradesPagination.value = null
    loadingRunTrades.value = false
    selectedRunBenchmarks.value = null
    selectedRunCostSensitivity.value = null
    loadingBenchmarks.value = false
    loadingCostSensitivity.value = false
    tradeContextMap.clear()
    tradeContextCacheVersion.value = 0
    deployments.value = []
    selectedEvents.value = []
    chainValid.value = true
    lastClamps.value = []
    lastMismatches.value = []
    capabilities.value = null
    preflightByDeployment.value = {}
    livePreflightByDeployment.value = {}
    liveDisclaimer.value = null
    parityByDeployment.value = {}
    bridgeSymbolsByAccount.value = {}
    loadingPreflightId.value = null
    loadingLivePreflightId.value = null
    loadingLiveDisclaimer.value = false
    syncingPreflightId.value = null
    loadingParityId.value = null
    loadingBridgeSymbolsAccount.value = null
    promotionReadinessByVersion.value = {}
    checkingPromotionVersionId.value = null
    exportingStrategyId.value = null
    loadingWorkspace.value = false
    runningAction.value = false
    syncingCandles.value = false
    candleSyncMessage.value = null
    clearError()
  }

  const replaceDeployment = (dep: Deployment) => {
    const idx = deployments.value.findIndex((d) => d.id === dep.id)
    if (idx >= 0) deployments.value[idx] = dep
    else deployments.value = [dep, ...deployments.value]
  }

  const createDeployment = async (payload: CreateDeploymentInput) => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.createDeployment(payload)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const createDeploymentFromBacktest = async (runId: string, payload: CreateFromBacktestInput): Promise<Deployment | null> => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.fromBacktest(runId, payload)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const loadPreflight = async (deploymentId: string): Promise<PreflightReport | null> => {
    loadingPreflightId.value = deploymentId
    clearError()
    try {
      const report = await executionApi.getPreflight(deploymentId)
      preflightByDeployment.value = {
        ...preflightByDeployment.value,
        [deploymentId]: report,
      }
      return report
    } catch (err) {
      recordError(err)
      return null
    } finally {
      loadingPreflightId.value = null
    }
  }

  const syncPreflightCandles = async (deploymentId: string): Promise<PreflightSyncResult | null> => {
    syncingPreflightId.value = deploymentId
    clearError()
    try {
      const res = await executionApi.syncPreflightCandles(deploymentId)
      return res
    } catch (err) {
      recordError(err)
      return null
    } finally {
      syncingPreflightId.value = null
    }
  }

  const startBrokerDemo = async (deploymentId: string, payload: StartBrokerDemoInput): Promise<Deployment | null> => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.startBrokerDemo(deploymentId, payload)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const flattenDeployment = async (deploymentId: string): Promise<FlattenResult | null> => {
    runningAction.value = true
    clearError()
    try {
      const res = await executionApi.flattenDeployment(deploymentId)
      replaceDeployment(res.deployment)
      return res
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const loadParityDrift = async (deploymentId: string): Promise<ParityDriftReport | null> => {
    loadingParityId.value = deploymentId
    clearError()
    try {
      const report = await executionApi.getParityDrift(deploymentId)
      parityByDeployment.value = {
        ...parityByDeployment.value,
        [deploymentId]: report,
      }
      return report
    } catch (err) {
      recordError(err)
      return null
    } finally {
      loadingParityId.value = null
    }
  }

  const loadBridgeAccountSymbols = async (accountRef: string): Promise<BridgeSymbolSpec[]> => {
    loadingBridgeSymbolsAccount.value = accountRef
    clearError()
    try {
      const res = await bridgeApi.listAccountSymbols(accountRef)
      bridgeSymbolsByAccount.value = {
        ...bridgeSymbolsByAccount.value,
        [accountRef]: res.items,
      }
      return res.items
    } catch (err) {
      recordError(err)
      return []
    } finally {
      loadingBridgeSymbolsAccount.value = null
    }
  }

  const startPaper = async (id: string) => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.startPaper(id)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const pauseDeployment = async (id: string) => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.pauseDeployment(id)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const stepDeployment = async (id: string) => {
    runningAction.value = true
    clearError()
    try {
      const res = await executionApi.stepDeployment(id)
      replaceDeployment(res.deployment)
      lastClamps.value = res.clamps
      lastMismatches.value = res.mismatches
      return res
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const reconcileDeployment = async (id: string) => {
    runningAction.value = true
    clearError()
    try {
      const res = await executionApi.reconcileDeployment(id)
      replaceDeployment(res.deployment)
      lastMismatches.value = res.mismatches
      return res
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const loadLiveDisclaimer = async (): Promise<LiveRiskDisclaimer | null> => {
    loadingLiveDisclaimer.value = true
    clearError()
    try {
      const disclaimer = await executionApi.getLiveDisclaimer()
      liveDisclaimer.value = disclaimer
      return disclaimer
    } catch (err) {
      recordError(err)
      return null
    } finally {
      loadingLiveDisclaimer.value = false
    }
  }

  const loadLivePreflight = async (
    deploymentId: string,
    targetAccountRef?: string,
    targetBrokerSymbol?: string,
  ): Promise<LivePreflightReport | null> => {
    loadingLivePreflightId.value = deploymentId
    clearError()
    try {
      const report = await executionApi.getLivePreflight(deploymentId, targetAccountRef, targetBrokerSymbol)
      livePreflightByDeployment.value = {
        ...livePreflightByDeployment.value,
        [deploymentId]: report,
      }
      return report
    } catch (err) {
      recordError(err)
      return null
    } finally {
      loadingLivePreflightId.value = null
    }
  }

  const promoteLive = async (id: string, mandate: PromoteLiveInput) => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.promoteLive(id, mandate)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const resumeLive = async (id: string): Promise<Deployment | null> => {
    runningAction.value = true
    clearError()
    try {
      const dep = await executionApi.resumeLive(id)
      replaceDeployment(dep)
      return dep
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const loadEvents = async (id: string) => {
    clearError()
    try {
      const res = await executionApi.listEvents(id)
      selectedEvents.value = res.items
      chainValid.value = res.chainValid
      return res
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const checkPromotionReadiness = async (
    strategyId: string,
    versionId: string,
    runId?: string | null,
  ): Promise<PromotionReadiness | null> => {
    checkingPromotionVersionId.value = versionId
    clearError()
    try {
      const res = await strategyBuilderApi.checkVersionPromotionReadiness(strategyId, versionId, runId)
      promotionReadinessByVersion.value = {
        ...promotionReadinessByVersion.value,
        [versionId]: res,
      }
      return res
    } catch (err) {
      recordError(err)
      return null
    } finally {
      checkingPromotionVersionId.value = null
    }
  }

  const replaceStrategy = (updated: UserStrategy) => {
    const idx = strategies.value.findIndex((s) => s.id === updated.id)
    if (idx >= 0) {
      strategies.value = strategies.value.map((s, i) => (i === idx ? updated : s))
    } else {
      strategies.value = [updated, ...strategies.value]
    }
    if (selectedStrategy.value?.id === updated.id) {
      selectedStrategy.value = updated
    }
  }

  const toggleStrategyFavorite = async (
    strategyId: string,
    isFavorite: boolean,
  ): Promise<UserStrategy | null> => {
    clearError()
    try {
      const updated = await strategiesApi.setStrategyFavorite(strategyId, isFavorite)
      replaceStrategy(updated)
      return updated
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const toggleStrategyLock = async (
    strategyId: string,
    isLocked: boolean,
    reason?: string | null,
  ): Promise<UserStrategy | null> => {
    runningAction.value = true
    clearError()
    try {
      const updated = await strategiesApi.setStrategyLock(strategyId, isLocked, reason)
      replaceStrategy(updated)
      return updated
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const importStrategyFromJson = async (rawJson: string): Promise<UserStrategy | null> => {
    runningAction.value = true
    clearError()
    try {
      const bundle = parsePortableStrategyBundleJson(rawJson)
      const created =
        bundle.kind === 'template'
          ? await strategiesApi.createStrategy({
              name: bundle.name,
              templateKey: bundle.templateKey,
              params: bundle.params,
              description: bundle.description,
              notes: bundle.notes,
              riskConfig: bundle.riskConfig,
              executionGuards: bundle.executionGuards,
            })
          : await strategyBuilderApi.createCustomStrategy({
              name: bundle.name,
              description: bundle.description,
              blueprintKey: bundle.blueprintKey,
              definition: bundle.definition,
              riskConfig: bundle.riskConfig,
              executionGuards: bundle.executionGuards,
              notes: bundle.notes,
            })
      replaceStrategy(created.strategy)
      selectedStrategy.value = created.strategy
      selectedVersions.value = [created.version]
      return created.strategy
    } catch (err) {
      if (err instanceof ApiError) {
        recordError(err)
      } else {
        const message = err instanceof Error ? err.message : 'Invalid strategy JSON'
        errorCode.value = 'INVALID_IMPORT_JSON'
        errorMessage.value = message
        errorStatus.value = null
        errorRequestId.value = null
      }
      return null
    } finally {
      runningAction.value = false
    }
  }

  const exportStrategyConfig = async (
    strategyId: string,
    versionId?: string,
  ): Promise<StrategyConfigExport | null> => {
    exportingStrategyId.value = strategyId
    clearError()
    try {
      let targetVersionId = versionId ?? null
      if (!targetVersionId) {
        const fromList = strategies.value.find((s) => s.id === strategyId)
        targetVersionId = fromList?.activeVersionId ?? null
      }
      if (!targetVersionId && selectedStrategy.value?.id === strategyId) {
        targetVersionId =
          selectedStrategy.value.activeVersionId ??
          selectedVersions.value.find((v) => v.versionNumber === selectedStrategy.value?.activeVersion)?.id ??
          selectedVersions.value[0]?.id ??
          null
      }
      if (!targetVersionId) {
        const detail = await strategiesApi.getStrategy(strategyId)
        const chosen =
          detail.versions.find((v) => v.id === detail.strategy.activeVersionId) ??
          detail.versions.find((v) => v.versionNumber === detail.strategy.activeVersion) ??
          detail.versions[0]
        targetVersionId = chosen?.id ?? null
      }
      if (!targetVersionId) {
        throw new ApiError('VERSION_NOT_FOUND', 'No strategy version available to export', 404)
      }
      return await strategyBuilderApi.exportStrategyVersion(strategyId, targetVersionId)
    } catch (err) {
      recordError(err)
      return null
    } finally {
      exportingStrategyId.value = null
    }
  }

  return {
    catalog,
    strategies,
    selectedStrategy,
    selectedVersions,
    candleSymbols,
    runs,
    selectedRun,
    batches,
    selectedBatch,
    selectedRunTrades,
    selectedRunTradesPagination,
    loadingRunTrades,
    selectedRunBenchmarks,
    selectedRunCostSensitivity,
    loadingBenchmarks,
    loadingCostSensitivity,
    tradeContextCache,
    activeTradeContext,
    loadingTradeContext,
    tradeContextError,
    deployments,
    selectedEvents,
    chainValid,
    lastClamps,
    lastMismatches,
    capabilities,
    preflightByDeployment,
    livePreflightByDeployment,
    liveDisclaimer,
    parityByDeployment,
    bridgeSymbolsByAccount,
    loadingPreflightId,
    loadingLivePreflightId,
    loadingLiveDisclaimer,
    syncingPreflightId,
    loadingParityId,
    loadingBridgeSymbolsAccount,
    promotionReadinessByVersion,
    checkingPromotionVersionId,
    exportingStrategyId,
    loadingWorkspace,
    runningAction,
    syncingCandles,
    candleSyncMessage,
    errorCode,
    errorMessage,
    errorStatus,
    errorRequestId,
    clearError,
    clearTradeInspector,
    loadWorkspace,
    selectStrategy,
    createStrategy,
    addVersion,
    importCsv,
    syncCandlesFromMt5,
    runBacktest,
    inspectRun,
    loadBatches,
    runMultiMarketBacktest,
    inspectBatch,
    toggleBatchFavorite,
    loadRunTradesPage,
    toggleRunFavorite,
    loadRunBenchmarks,
    loadRunCostSensitivity,
    loadTradeContext,
    pollRunStatus,
    stopBacktestPolling,
    reset,
    createDeployment,
    createDeploymentFromBacktest,
    loadPreflight,
    syncPreflightCandles,
    startBrokerDemo,
    flattenDeployment,
    loadParityDrift,
    loadBridgeAccountSymbols,
    startPaper,
    pauseDeployment,
    stepDeployment,
    reconcileDeployment,
    loadLiveDisclaimer,
    loadLivePreflight,
    promoteLive,
    resumeLive,
    loadEvents,
    checkPromotionReadiness,
    toggleStrategyFavorite,
    toggleStrategyLock,
    importStrategyFromJson,
    exportStrategyConfig,
  }
})
