<template>
  <div class="max-w-6xl mx-auto p-6 sm:p-10 space-y-6">
    <header class="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.title') }}
        </h1>
        <p class="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {{ t('strategies.subtitle') }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2.5">
        <NuxtLink to="/strategies/builder" data-testid="open-strategy-builder-link">
          <AppButton size="sm" variant="primary">
            <template #startIcon><SlidersHorizontal class="w-4 h-4" /></template>
            {{ t('strategies.catalog.custom_builder_cta') }}
          </AppButton>
        </NuxtLink>
        <AppBadge :variant="quoteConnected ? 'success' : 'neutral'" size="xs" dot>
          WS Quotes {{ quoteConnected ? 'Live' : 'Idle' }}
        </AppBadge>
      </div>
    </header>

    <HelpFirstVisitBanner route-key="strategies" />

    <AppErrorBanner
      v-if="errorCode"
      :message="strategyBannerMessage"
      :code="errorCode"
      :status="errorStatus"
      :request-id="errorRequestId"
      dismissible
      @dismiss="clearError"
    />

    <div data-help-id="strategies-tabs" class="flex flex-wrap gap-2">
      <AppButton
        :variant="activeTab === 'catalog' ? 'primary' : 'secondary'"
        size="sm"
        @click="activeTab = 'catalog'"
      >
        {{ t('strategies.tabs.catalog') }}
      </AppButton>
      <AppButton
        :variant="activeTab === 'backtest' ? 'primary' : 'secondary'"
        size="sm"
        @click="activeTab = 'backtest'"
      >
        {{ t('strategies.tabs.backtest') }}
      </AppButton>
      <AppButton
        :variant="activeTab === 'execution' ? 'primary' : 'secondary'"
        size="sm"
        @click="activeTab = 'execution'"
      >
        {{ t('strategies.tabs.execution') }}
      </AppButton>
    </div>

    <StrategyCatalogPanel
      v-if="activeTab === 'catalog'"
      :catalog="catalog"
      :strategies="strategies"
      :runs="runs"
      :deployments="deployments"
      :loading-workspace="loadingWorkspace"
      :running-action="runningAction"
      :exporting-strategy-id="exportingStrategyId"
      @create-strategy="onCreateStrategy"
      @select-strategy="selectStrategy"
      @export-strategy="onExportStrategy"
    />

    <BacktestRunPanel
      v-else-if="activeTab === 'backtest'"
      :strategies="strategies"
      :selected-strategy="selectedStrategy"
      :selected-versions="selectedVersions"
      :catalog="catalog"
      :runs="runs"
      :selected-run="selectedRun"
      :selected-run-trades="selectedRunTrades"
      :selected-run-trades-pagination="selectedRunTradesPagination"
      :loading-run-trades="loadingRunTrades"
      :selected-run-benchmarks="selectedRunBenchmarks"
      :selected-run-cost-sensitivity="selectedRunCostSensitivity"
      :loading-benchmarks="loadingBenchmarks"
      :loading-cost-sensitivity="loadingCostSensitivity"
      :active-trade-context="activeTradeContext"
      :loading-trade-context="loadingTradeContext"
      :trade-context-error="tradeContextError"
      :candle-symbols="candleSymbols"
      :deployments="deployments"
      :running-action="runningAction"
      :syncing-candles="syncingCandles"
      :candle-sync-message="candleSyncMessage"
      @run-backtest="onRunBacktest"
      @inspect-run="inspectRun"
      @load-trades-page="onLoadTradesPage"
      @toggle-favorite="onToggleFavorite"
      @select-strategy="selectStrategy"
      @add-version="onAddVersion"
      @inspect-trade="onInspectTrade"
      @clear-trade-inspector="clearTradeInspector"
      @import-csv="onImportCsv"
      @sync-candles="onSyncCandles"
    />

    <DeploymentPanel
      v-else
      :strategies="strategies"
      :deployments="deployments"
      :selected-events="selectedEvents"
      :chain-valid="chainValid"
      :last-mismatches="lastMismatches"
      :capabilities="capabilities"
      :data-quality="dataQuality"
      :running-action="runningAction"
      :promotion-readiness-by-version="promotionReadinessByVersion"
      :checking-promotion-version-id="checkingPromotionVersionId"
      @create-deployment="createDeployment"
      @start-paper="startPaper"
      @pause="pauseDeployment"
      @step="stepDeployment"
      @reconcile="reconcileDeployment"
      @promote-live="onPromoteLive"
      @load-events="loadEvents"
      @check-promotion-readiness="onCheckPromotionReadiness"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from '#app'
import { SlidersHorizontal } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import {
  buildStrategyExportFilename,
  downloadJsonFile,
  serializeStrategyConfigExport,
  strategyErrorKey,
  useQuoteStream,
  useStrategies,
} from '~/features/strategies'
import type { CreateBacktestRunInput, ExecutionGuards, PromoteLiveInput, RiskConfig } from '~/features/strategies'

const { t } = useI18n()
const route = useRoute()
useHead({ title: 'Strategies & Bots' })

const activeTab = ref<'catalog' | 'backtest' | 'execution'>('catalog')

const {
  catalog,
  strategies,
  selectedStrategy,
  selectedVersions,
  candleSymbols,
  runs,
  selectedRun,
  selectedRunTrades,
  selectedRunTradesPagination,
  loadingRunTrades,
  selectedRunBenchmarks,
  selectedRunCostSensitivity,
  loadingBenchmarks,
  loadingCostSensitivity,
  activeTradeContext,
  loadingTradeContext,
  tradeContextError,
  deployments,
  selectedEvents,
  chainValid,
  lastMismatches,
  capabilities,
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
  loadRunTradesPage,
  toggleRunFavorite,
  loadTradeContext,
  stopBacktestPolling,
  createDeployment,
  startPaper,
  pauseDeployment,
  stepDeployment,
  reconcileDeployment,
  promoteLive,
  loadEvents,
  checkPromotionReadiness,
  exportStrategyConfig,
} = useStrategies()

const { connected: quoteConnected, dataQuality, connect: connectQuotes } = useQuoteStream()

const strategyBannerMessage = computed(() => {
  const base = t(strategyErrorKey(errorCode.value))
  if (errorStatus.value !== null && errorStatus.value >= 500) return base
  return errorMessage.value ? `${base} (${errorMessage.value})` : base
})

onMounted(async () => {
  const tabParam = typeof route.query.tab === 'string' ? route.query.tab : ''
  const runIdParam = typeof route.query.runId === 'string' ? route.query.runId : ''
  if (tabParam === 'backtest' || tabParam === 'execution' || tabParam === 'catalog') {
    activeTab.value = tabParam
  }
  await loadWorkspace()
  if (runIdParam) {
    activeTab.value = 'backtest'
    await inspectRun(runIdParam)
  }
  connectQuotes()
})

onBeforeUnmount(() => {
  stopBacktestPolling()
})

const onRunBacktest = async (payload: CreateBacktestRunInput) => {
  await runBacktest(payload)
}

const onLoadTradesPage = async (payload: { runId: string; page: number; pageSize: number }) => {
  await loadRunTradesPage(payload.runId, payload.page, payload.pageSize)
}

const onToggleFavorite = async (payload: { runId: string; isFavorite: boolean }) => {
  await toggleRunFavorite(payload.runId, payload.isFavorite)
}

const onAddVersion = async (payload: {
  strategyId: string
  params: Record<string, number>
  notes: string | null
  riskConfig: RiskConfig
  executionGuards: ExecutionGuards
}) => {
  await addVersion(payload.strategyId, payload.params, payload.notes, {
    riskConfig: payload.riskConfig,
    executionGuards: payload.executionGuards,
  })
}

const onInspectTrade = async (payload: {
  runId: string
  tradeNumber: number
  barsBefore: number
  barsAfter: number
}) => {
  await loadTradeContext(payload.runId, payload.tradeNumber, payload.barsBefore, payload.barsAfter)
}

const onCreateStrategy = async (payload: {
  name: string
  templateKey: string
  params: Record<string, number>
}) => {
  await createStrategy(payload)
}

const onImportCsv = async (payload: { symbol: string; timeframe: string; csvContent: string }) => {
  await importCsv(payload.symbol, payload.timeframe, payload.csvContent)
}

const onSyncCandles = async (payload: {
  symbol: string
  timeframe: string
  startDate: string
  endDate: string
}) => {
  await syncCandlesFromMt5(payload)
}

const onPromoteLive = async (payload: { id: string; mandate: PromoteLiveInput }) => {
  await promoteLive(payload.id, payload.mandate)
}

const onCheckPromotionReadiness = async (payload: { strategyId: string; versionId: string }) => {
  await checkPromotionReadiness(payload.strategyId, payload.versionId)
}

const onExportStrategy = async (strategyId: string) => {
  const exp = await exportStrategyConfig(strategyId)
  if (exp) {
    downloadJsonFile(buildStrategyExportFilename(exp), serializeStrategyConfigExport(exp))
  }
}
</script>
