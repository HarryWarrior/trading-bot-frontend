import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { strategiesApi } from '../api/strategiesApi'
import { backtesterApi } from '../api/backtesterApi'
import { executionApi } from '../api/executionApi'
import type {
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  BookMismatch,
  BrokerCapabilities,
  CandleSymbolInfo,
  ClampEvent,
  Deployment,
  ExecutionEvent,
  PromoteLiveInput,
  StrategyTemplate,
  StrategyVersion,
  UserStrategy,
} from '../types'

export const isPromotionEligible = (dep: Deployment): boolean =>
  dep.paperTradesCount >= dep.minPaperTrades && !dep.hasUnresolvedMismatch

const toError = (err: unknown): { code: string; message: string } => {
  if (err instanceof ApiError) return { code: err.code, message: err.message }
  if (err instanceof Error) return { code: 'UNKNOWN_ERROR', message: err.message }
  return { code: 'UNKNOWN_ERROR', message: 'Request failed' }
}

export const useStrategiesStore = defineStore('strategies', () => {
  const catalog = ref<StrategyTemplate[]>([])
  const strategies = ref<UserStrategy[]>([])
  const selectedStrategy = ref<UserStrategy | null>(null)
  const selectedVersions = ref<StrategyVersion[]>([])
  const candleSymbols = ref<CandleSymbolInfo[]>([])
  const runs = ref<BacktestRunSummary[]>([])
  const selectedRun = ref<BacktestRunDetail | null>(null)
  const selectedRunTrades = ref<BacktestTrade[]>([])
  const deployments = ref<Deployment[]>([])
  const selectedEvents = ref<ExecutionEvent[]>([])
  const chainValid = ref<boolean>(true)
  const lastClamps = ref<ClampEvent[]>([])
  const lastMismatches = ref<BookMismatch[]>([])
  const capabilities = ref<BrokerCapabilities | null>(null)
  const loadingWorkspace = ref(false)
  const runningAction = ref(false)
  const errorCode = ref<string | null>(null)
  const errorMessage = ref<string | null>(null)

  const clearError = () => {
    errorCode.value = null
    errorMessage.value = null
  }

  const recordError = (err: unknown) => {
    const parsed = toError(err)
    errorCode.value = parsed.code
    errorMessage.value = parsed.message
  }

  const loadWorkspace = async () => {
    loadingWorkspace.value = true
    clearError()
    try {
      const [cat, stratPage, runPage, symbols, depPage, caps] = await Promise.all([
        strategiesApi.listCatalog(),
        strategiesApi.listStrategies(),
        backtesterApi.listRuns(),
        backtesterApi.listCandleSymbols(),
        executionApi.listDeployments(),
        executionApi.getCapabilities('mt5-hedging'),
      ])
      catalog.value = cat
      strategies.value = stratPage.items
      runs.value = runPage.items
      candleSymbols.value = symbols
      deployments.value = depPage.items
      capabilities.value = caps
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

  const addVersion = async (strategyId: string, params: Record<string, number>, notes?: string | null) => {
    runningAction.value = true
    clearError()
    try {
      const version = await strategiesApi.addVersion(strategyId, params, notes)
      selectedVersions.value = [version, ...selectedVersions.value]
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

  const runBacktest = async (payload: {
    strategyId: string
    strategyVersionId?: string | null
    symbol: string
    timeframe: string
    initialBalance: number
    spreadPoints?: number
    commissionPerLot?: number
    slippagePoints?: number
  }) => {
    runningAction.value = true
    clearError()
    try {
      const created = await backtesterApi.createRun(payload)
      const detail = await backtesterApi.getRun(created.id)
      const tradesPage = await backtesterApi.listRunTrades(created.id)
      selectedRun.value = detail
      selectedRunTrades.value = tradesPage.items
      runs.value = [detail, ...runs.value.filter((r) => r.id !== detail.id)]
      return detail
    } catch (err) {
      recordError(err)
      return null
    } finally {
      runningAction.value = false
    }
  }

  const inspectRun = async (runId: string) => {
    clearError()
    try {
      const [detail, tradesPage] = await Promise.all([
        backtesterApi.getRun(runId),
        backtesterApi.listRunTrades(runId),
      ])
      selectedRun.value = detail
      selectedRunTrades.value = tradesPage.items
      return detail
    } catch (err) {
      recordError(err)
      return null
    }
  }

  const replaceDeployment = (dep: Deployment) => {
    const idx = deployments.value.findIndex((d) => d.id === dep.id)
    if (idx >= 0) deployments.value[idx] = dep
    else deployments.value = [dep, ...deployments.value]
  }

  const createDeployment = async (payload: {
    name: string
    strategyId: string
    strategyVersionId?: string | null
    symbol: string
    timeframe: string
    accountRef: string
    minPaperTrades?: number
  }) => {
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

  return {
    catalog,
    strategies,
    selectedStrategy,
    selectedVersions,
    candleSymbols,
    runs,
    selectedRun,
    selectedRunTrades,
    deployments,
    selectedEvents,
    chainValid,
    lastClamps,
    lastMismatches,
    capabilities,
    loadingWorkspace,
    runningAction,
    errorCode,
    errorMessage,
    clearError,
    loadWorkspace,
    selectStrategy,
    createStrategy,
    addVersion,
    importCsv,
    runBacktest,
    inspectRun,
    createDeployment,
    startPaper,
    pauseDeployment,
    stepDeployment,
    reconcileDeployment,
    promoteLive,
    loadEvents,
  }
})
