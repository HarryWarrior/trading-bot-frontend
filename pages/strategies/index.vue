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
      @toggle-strategy-favorite="onToggleStrategyFavorite"
      @toggle-strategy-lock="onToggleStrategyLock"
      @import-strategy-json="onImportStrategyJson"
    />

    <BacktestRunPanel
      v-else-if="activeTab === 'backtest'"
      :strategies="strategies"
      :selected-strategy="selectedStrategy"
      :selected-versions="selectedVersions"
      :catalog="catalog"
      :runs="runs"
      :selected-run="selectedRun"
      :batches="batches"
      :selected-batch="selectedBatch"
      :bridge-specs="allBridgeSpecs"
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
      @run-multi-market="onRunMultiMarket"
      @inspect-batch="inspectBatch"
      @toggle-batch-favorite="onToggleBatchFavorite"
      @sync-missing-markets="onSyncMissingMarkets"
      @deploy-demo-run="onOpenDemoWizardByRunId"
      @inspect-run="inspectRun"
      @load-trades-page="onLoadTradesPage"
      @toggle-favorite="onToggleFavorite"
      @select-strategy="selectStrategy"
      @add-version="onAddVersion"
      @inspect-trade="onInspectTrade"
      @clear-trade-inspector="clearTradeInspector"
      @import-csv="onImportCsv"
      @sync-candles="onSyncCandles"
      @deploy-demo="onOpenDemoWizard"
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
      :parity-by-deployment="parityByDeployment"
      :loading-parity-id="loadingParityId"
      :bridge-accounts="bridgeAccounts"
      :bridge-symbols-by-account="bridgeSymbolsByAccount"
      :live-preflight-by-deployment="livePreflightByDeployment"
      :live-disclaimer="liveDisclaimer"
      :loading-symbols="loadingBridgeSymbolsAccount !== null"
      :loading-live-preflight-id="loadingLivePreflightId"
      :loading-live-disclaimer="loadingLiveDisclaimer"
      :syncing-preflight-id="syncingPreflightId"
      :disclaimer-version-mismatch="disclaimerVersionMismatch"
      :kill-switch-active="killSwitchActive"
      @create-deployment="createDeployment"
      @start-paper="startPaper"
      @pause="pauseDeployment"
      @step="stepDeployment"
      @reconcile="reconcileDeployment"
      @flatten="flattenDeployment"
      @resume-live="resumeLive"
      @load-parity="loadParityDrift"
      @load-bridge-accounts="loadBridgeAccounts"
      @load-account-symbols="loadBridgeAccountSymbols"
      @load-live-preflight="onLoadLivePreflight"
      @sync-warmup-candles="onWizardSyncWarmup"
      @load-disclaimer="onLoadDisclaimer"
      @promote-live="onPromoteLive"
      @load-events="loadEvents"
      @check-promotion-readiness="onCheckPromotionReadiness"
    />

    <BrokerDemoLaunchModal
      :is-open="demoWizardRun !== null"
      :run="wizardResolvedRun"
      :strategy="wizardStrategy"
      :pinned-version="wizardPinnedVersion"
      :bridge-accounts="bridgeAccounts"
      :bridge-symbols-by-account="bridgeSymbolsByAccount"
      :active-deployment-id="wizardDeploymentId"
      :preflight="wizardPreflight"
      :submitting="runningAction"
      :loading-symbols="loadingBridgeSymbolsAccount !== null"
      :loading-preflight="loadingPreflightId !== null"
      :syncing-warmup="syncingPreflightId !== null"
      :version-save-required="wizardVersionSaveRequired"
      @close="closeDemoWizard"
      @save-version-and-continue="onWizardSaveVersion"
      @load-account-symbols="loadBridgeAccountSymbols"
      @prepare-preflight="onWizardPreparePreflight"
      @refresh-preflight="loadPreflight"
      @sync-warmup-candles="onWizardSyncWarmup"
      @launch-demo="onWizardLaunchDemo"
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
  useKillSwitch,
  useQuoteStream,
  useStrategies,
} from '~/features/strategies'
import { useMt5Bridge } from '~/features/mt5-connection'
import type {
  BacktestRunDetail,
  BacktestRunSummary,
  CreateBacktestBatchInput,
  CreateBacktestRunInput,
  ExecutionGuards,
  PromoteLiveInput,
  RiskConfig,
  StartBrokerDemoInput,
} from '~/features/strategies'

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
  batches,
  selectedBatch,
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
  runMultiMarketBacktest,
  inspectBatch,
  toggleBatchFavorite,
  loadRunTradesPage,
  toggleRunFavorite,
  loadTradeContext,
  stopBacktestPolling,
  createDeployment,
  createDeploymentFromBacktest,
  loadPreflight,
  loadLivePreflight,
  loadLiveDisclaimer,
  syncPreflightCandles,
  startBrokerDemo,
  flattenDeployment,
  loadParityDrift,
  loadBridgeAccountSymbols,
  startPaper,
  pauseDeployment,
  stepDeployment,
  reconcileDeployment,
  promoteLive,
  resumeLive,
  loadEvents,
  checkPromotionReadiness,
  toggleStrategyFavorite,
  toggleStrategyLock,
  importStrategyFromJson,
  exportStrategyConfig,
} = useStrategies()

const { accounts: bridgeAccounts, loadAccounts: loadBridgeAccounts } = useMt5Bridge()
const { active: killSwitchActive } = useKillSwitch()

const { connected: quoteConnected, dataQuality, connect: connectQuotes } = useQuoteStream()

const demoWizardRun = ref<BacktestRunSummary | BacktestRunDetail | null>(null)
const wizardDeploymentId = ref<string | null>(null)
const wizardVersionSaveRequired = ref(false)
const wizardSavedVersionId = ref<string | null>(null)
const disclaimerVersionMismatch = ref(false)

const wizardResolvedRun = computed(() => {
  if (!demoWizardRun.value) return null
  if (selectedRun.value?.id === demoWizardRun.value.id) return selectedRun.value
  return demoWizardRun.value
})

const wizardStrategy = computed(() => {
  const run = wizardResolvedRun.value
  if (!run) return null
  return strategies.value.find((s) => s.id === run.strategyId) ?? selectedStrategy.value
})

const wizardPinnedVersion = computed(() => {
  const run = wizardResolvedRun.value
  if (!run) return null
  const targetVerId = wizardSavedVersionId.value ?? run.strategyVersionId
  return selectedVersions.value.find((v) => v.id === targetVerId) ?? null
})

const wizardPreflight = computed(() =>
  wizardDeploymentId.value ? (preflightByDeployment.value[wizardDeploymentId.value] ?? null) : null,
)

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

const allBridgeSpecs = computed(() => Object.values(bridgeSymbolsByAccount.value).flat())

const onRunBacktest = async (payload: CreateBacktestRunInput) => {
  await runBacktest(payload)
}

const onRunMultiMarket = async (payload: CreateBacktestBatchInput) => {
  await runMultiMarketBacktest(payload)
}

const onToggleBatchFavorite = async (payload: { batchId: string; isFavorite: boolean }) => {
  await toggleBatchFavorite(payload.batchId, payload.isFavorite)
}

const onSyncMissingMarkets = async (payload: {
  symbols: string[]
  timeframe: string
  startDate: string
  endDate: string
}) => {
  for (const sym of payload.symbols) {
    await syncCandlesFromMt5({
      symbol: sym,
      timeframe: payload.timeframe,
      startDate: payload.startDate,
      endDate: payload.endDate,
    })
  }
}

const onOpenDemoWizardByRunId = async (runId: string) => {
  await inspectRun(runId)
  if (selectedRun.value && selectedRun.value.id === runId) {
    await onOpenDemoWizard(selectedRun.value)
  }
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

const onLoadLivePreflight = async (payload: {
  deploymentId: string
  targetAccountRef: string
  targetBrokerSymbol: string
}) => {
  await loadLivePreflight(payload.deploymentId, payload.targetAccountRef, payload.targetBrokerSymbol)
}

const onLoadDisclaimer = async () => {
  disclaimerVersionMismatch.value = false
  await loadLiveDisclaimer()
}

const onPromoteLive = async (payload: { id: string; mandate: PromoteLiveInput }) => {
  disclaimerVersionMismatch.value = false
  const promoted = await promoteLive(payload.id, payload.mandate)
  if (!promoted && errorCode.value === 'DISCLAIMER_VERSION_MISMATCH') {
    disclaimerVersionMismatch.value = true
    await loadLiveDisclaimer()
  }
}

const onCheckPromotionReadiness = async (payload: { strategyId: string; versionId: string; runId?: string | null }) => {
  await checkPromotionReadiness(payload.strategyId, payload.versionId, payload.runId)
}

const onExportStrategy = async (strategyId: string) => {
  const exp = await exportStrategyConfig(strategyId)
  if (exp) {
    downloadJsonFile(buildStrategyExportFilename(exp), serializeStrategyConfigExport(exp))
  }
}

const onToggleStrategyFavorite = async (payload: { strategyId: string; isFavorite: boolean }) => {
  await toggleStrategyFavorite(payload.strategyId, payload.isFavorite)
}

const onToggleStrategyLock = async (payload: { strategyId: string; isLocked: boolean; reason?: string | null }) => {
  await toggleStrategyLock(payload.strategyId, payload.isLocked, payload.reason)
}

const onImportStrategyJson = async (rawJson: string) => {
  await importStrategyFromJson(rawJson)
}

const onOpenDemoWizard = async (run: BacktestRunSummary | BacktestRunDetail) => {
  demoWizardRun.value = run
  wizardDeploymentId.value = null
  wizardVersionSaveRequired.value = false
  wizardSavedVersionId.value = null
  await Promise.all([
    loadBridgeAccounts(),
    selectStrategy(run.strategyId),
    selectedRun.value?.id === run.id ? Promise.resolve(selectedRun.value) : inspectRun(run.id),
  ])
}

const closeDemoWizard = () => {
  demoWizardRun.value = null
  wizardDeploymentId.value = null
  wizardVersionSaveRequired.value = false
  wizardSavedVersionId.value = null
}

const onWizardSaveVersion = async (payload: {
  strategyId: string
  params: Record<string, number>
  notes: string | null
  riskConfig: RiskConfig | null
  executionGuards: ExecutionGuards | null
}) => {
  const ver = await addVersion(payload.strategyId, payload.params, payload.notes, {
    riskConfig: payload.riskConfig,
    executionGuards: payload.executionGuards,
  })
  if (ver) {
    wizardSavedVersionId.value = ver.id
    wizardVersionSaveRequired.value = false
  }
}

const onWizardPreparePreflight = async (payload: {
  runId: string
  strategyId: string
  strategyVersionId: string
  symbol: string
  timeframe: string
  accountRef: string
  name: string
  brokerSymbol: string
  minPaperTrades: number
  allowMinLotFloorOverride: boolean
  riskConfig: RiskConfig | null
  executionGuards: ExecutionGuards | null
  usedSavedOverrideVersion: boolean
}) => {
  wizardVersionSaveRequired.value = false
  const dep = payload.usedSavedOverrideVersion
    ? await createDeployment({
        name: payload.name,
        strategyId: payload.strategyId,
        strategyVersionId: payload.strategyVersionId,
        symbol: payload.symbol,
        timeframe: payload.timeframe,
        accountRef: payload.accountRef,
        minPaperTrades: payload.minPaperTrades,
        modeTarget: 'broker_demo',
        brokerSymbol: payload.brokerSymbol,
        baselineBacktestRunId: payload.runId,
        riskConfig: payload.riskConfig,
        executionGuards: payload.executionGuards,
        allowMinLotFloorOverride: payload.allowMinLotFloorOverride,
      })
    : await createDeploymentFromBacktest(payload.runId, {
        accountRef: payload.accountRef,
        name: payload.name,
        brokerSymbol: payload.brokerSymbol,
        minPaperTrades: payload.minPaperTrades,
        allowMinLotFloorOverride: payload.allowMinLotFloorOverride,
      })

  if (!dep) {
    if (errorCode.value === 'VERSION_SAVE_REQUIRED') {
      wizardVersionSaveRequired.value = true
    }
    return
  }
  wizardDeploymentId.value = dep.id
  await loadPreflight(dep.id)
}

const onWizardSyncWarmup = async (deploymentId: string) => {
  await syncPreflightCandles(deploymentId)
  await loadPreflight(deploymentId)
}

const onWizardLaunchDemo = async (payload: { deploymentId: string; mandate: StartBrokerDemoInput }) => {
  const launched = await startBrokerDemo(payload.deploymentId, payload.mandate)
  if (launched) {
    closeDemoWizard()
    activeTab.value = 'execution'
  }
}
</script>
