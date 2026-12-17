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
      <div class="flex items-center gap-2">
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
      :loading-workspace="loadingWorkspace"
      :running-action="runningAction"
      @create-strategy="onCreateStrategy"
      @select-strategy="selectStrategy"
    />

    <BacktestRunPanel
      v-else-if="activeTab === 'backtest'"
      :strategies="strategies"
      :runs="runs"
      :selected-run="selectedRun"
      :selected-run-trades="selectedRunTrades"
      :candle-symbols="candleSymbols"
      :running-action="runningAction"
      :syncing-candles="syncingCandles"
      :candle-sync-message="candleSyncMessage"
      @run-backtest="onRunBacktest"
      @inspect-run="inspectRun"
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
      @create-deployment="createDeployment"
      @start-paper="startPaper"
      @pause="pauseDeployment"
      @step="stepDeployment"
      @reconcile="reconcileDeployment"
      @promote-live="onPromoteLive"
      @load-events="loadEvents"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import {
  strategyErrorKey,
  useQuoteStream,
  useStrategies,
} from '~/features/strategies'
import type { PromoteLiveInput } from '~/features/strategies'

const { t } = useI18n()
useHead({ title: 'Strategies & Bots' })

const activeTab = ref<'catalog' | 'backtest' | 'execution'>('catalog')

const {
  catalog,
  strategies,
  candleSymbols,
  runs,
  selectedRun,
  selectedRunTrades,
  deployments,
  selectedEvents,
  chainValid,
  lastMismatches,
  capabilities,
  loadingWorkspace,
  runningAction,
  syncingCandles,
  candleSyncMessage,
  errorCode,
  errorMessage,
  errorStatus,
  errorRequestId,
  clearError,
  loadWorkspace,
  selectStrategy,
  createStrategy,
  importCsv,
  syncCandlesFromMt5,
  runBacktest,
  inspectRun,
  stopBacktestPolling,
  createDeployment,
  startPaper,
  pauseDeployment,
  stepDeployment,
  reconcileDeployment,
  promoteLive,
  loadEvents,
} = useStrategies()

const { connected: quoteConnected, dataQuality, connect: connectQuotes } = useQuoteStream()

const strategyBannerMessage = computed(() => {
  const base = t(strategyErrorKey(errorCode.value))
  if (errorStatus.value !== null && errorStatus.value >= 500) return base
  return errorMessage.value ? `${base} (${errorMessage.value})` : base
})

onMounted(() => {
  void loadWorkspace()
  connectQuotes()
})

onBeforeUnmount(() => {
  stopBacktestPolling()
})

const onRunBacktest = async (payload: {
  strategyId: string
  symbol: string
  timeframe: string
  initialBalance: number
  startDate?: string | null
  endDate?: string | null
}) => {
  await runBacktest(payload)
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
</script>
