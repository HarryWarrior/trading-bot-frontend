<template>
  <div class="space-y-6">
    <div data-help-id="strategies-backtest" class="dub-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {{ t('strategies.backtest.title') }}
          </h2>
          <AppHelpTooltip v-bind="getTooltipProps('in_sample_bias')" @learn-more="openGlossary" />
          <AppHelpTooltip v-bind="getTooltipProps('is_oos_split')" @learn-more="openGlossary" />
          <AppHelpTooltip v-bind="getTooltipProps('embargo_bars')" @learn-more="openGlossary" />
        </div>
        <span class="text-xs text-zinc-500 dark:text-zinc-400">
          {{ candleSymbols.length }} candle sets stored
        </span>
      </div>

      <!-- Optional Curated Risk Presets -->
      <div v-if="catalog.length > 0" class="space-y-2">
        <StrategyPresetSelector
          :catalog="catalog"
          :selected-key="activePresetKey"
          @select="applyTemplatePreset"
        />
      </div>

      <form class="space-y-4" @submit.prevent="submitBacktest">
        <div class="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div class="md:col-span-2">
            <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">Strategy</label>
            <select
              v-model="selectedStrategyId"
              class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option v-for="s in strategies" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
          <AppInput :model-value="symbol" label="Symbol" @update:model-value="onSymbolInput" />
          <AppInput :model-value="timeframe" label="Timeframe" @update:model-value="onTimeframeInput" />
          <div class="md:col-span-2">
            <AppInput v-model="initialBalance" type="number" label="Initial Balance" />
          </div>
          <div class="md:col-span-2">
            <AppInput :model-value="startDate" type="date" :label="t('strategies.backtest.start_date')" @update:model-value="onStartDateInput" />
          </div>
          <div class="md:col-span-2">
            <AppInput :model-value="endDate" type="date" :label="t('strategies.backtest.end_date')" @update:model-value="onEndDateInput" />
          </div>
          <div class="md:col-span-2 flex items-end">
            <AppButton type="submit" variant="primary" :loading="runningAction" :disabled="!selectedStrategyId">
              {{ t('strategies.backtest.run_btn') }}
            </AppButton>
          </div>
          <div class="md:col-span-6 flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-medium text-zinc-500 dark:text-zinc-400 mr-1">
              {{ t('strategies.backtest.date_presets') }}:
            </span>
            <button
              v-for="preset in BACKTEST_DATE_PRESETS"
              :key="preset"
              type="button"
              :data-testid="`date-preset-${preset}`"
              :class="[
                'rounded-md border px-2 py-1 text-xs font-medium transition-colors',
                activePreset === preset
                  ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/70 hover:border-emerald-500 dark:hover:border-emerald-500 text-zinc-700 dark:text-zinc-200',
              ]"
              @click="applyDatePreset(preset)"
            >
              {{ preset === 'All' ? t('strategies.backtest.preset_all') : preset }}
            </button>
            <AppButton
              type="button"
              variant="secondary"
              size="xs"
              data-testid="sync-candles-btn"
              class="ml-auto"
              :loading="Boolean(syncingCandles)"
              :disabled="!canSyncCandles"
              @click="submitSyncCandles"
            >
              {{ t('strategies.backtest.sync_mt5') }}
            </AppButton>
          </div>
        </div>

        <BacktestRiskConfigForm
          :risk-config="riskConfig"
          :execution-guards="executionGuards"
          :validation-config="validationConfig"
          :symbol-spec="symbolSpec"
          :preset-name="activePresetName"
          @update:risk-config="riskConfig = $event"
          @update:execution-guards="executionGuards = $event"
          @update:validation-config="validationConfig = $event"
          @update:symbol-spec="symbolSpec = $event"
        />
      </form>

      <div
        v-if="candleSyncMessage"
        data-testid="candle-sync-status"
        :class="[
          'rounded-lg border px-3 py-2 text-xs',
          syncingCandles
            ? 'border-sky-200 bg-sky-50/70 text-sky-900 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-100'
            : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100',
        ]"
      >
        {{ candleSyncMessage }}
      </div>

      <div v-if="candleSymbols.length > 0" class="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <p class="text-xs font-medium text-zinc-600 dark:text-zinc-300">
          {{ t('strategies.backtest.stored_datasets') }}
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="ds in candleSymbols"
            :key="`${ds.symbol}-${ds.timeframe}`"
            type="button"
            data-testid="candle-dataset-chip"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
              symbol === ds.symbol && timeframe === ds.timeframe
                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/70 hover:border-emerald-500 dark:hover:border-emerald-500 text-zinc-700 dark:text-zinc-200',
            ]"
            @click="applyDataset(ds)"
          >
            <span class="font-semibold">{{ ds.symbol }}</span>
            <span>·</span>
            <span>{{ ds.timeframe }}</span>
            <span>·</span>
            <span>{{ ds.count }} {{ t('strategies.backtest.candles_unit') }}</span>
            <span>·</span>
            <span class="text-zinc-500 dark:text-zinc-400">{{ formatDateRange(ds) }}</span>
          </button>
        </div>
      </div>

      <details class="pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <summary class="text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer">
          {{ t('strategies.backtest.import_csv_optional') }}
        </summary>
        <div class="mt-3 space-y-2">
          <p class="text-xs text-zinc-500 dark:text-zinc-400">
            {{ t('strategies.backtest.import_csv_hint') }}
          </p>
          <textarea
            v-model="csvContent"
            rows="3"
            placeholder="time,open,high,low,close,volume,spread_points"
            class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
          />
          <AppButton size="sm" variant="secondary" :loading="runningAction" :disabled="!csvContent.trim()" @click="submitCsv">
            {{ t('strategies.backtest.import_csv') }}
          </AppButton>
        </div>
      </details>
    </div>

    <div v-if="selectedRun" class="dub-card p-5 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {{ selectedRun.symbol }} · {{ selectedRun.timeframe }} · {{ selectedRun.templateKey }}
          </h3>
          <p class="text-xs text-zinc-500">Status: {{ selectedRun.status }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <AppBadge
            v-if="selectedRun.ambiguousBarsCount > 0"
            variant="warning"
            size="xs"
          >
            {{ selectedRun.ambiguousBarsCount }} {{ t('strategies.backtest.ambiguous_warning') }}
          </AppBadge>
          <AppBadge
            v-if="selectedRun.reconciliationOk !== null"
            :variant="selectedRun.reconciliationOk ? 'success' : 'danger'"
            size="xs"
          >
            {{ selectedRun.reconciliationOk ? t('strategies.backtest.reconciliation_ok') : t('strategies.backtest.reconciliation_fail') }}
          </AppBadge>
        </div>
      </div>

      <div v-if="isRunActive" class="space-y-1.5" data-testid="backtest-progress">
        <div class="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-300">
          <span>{{ t('strategies.backtest.running_progress') }} ({{ selectedRun.status }})</span>
          <span class="font-mono font-semibold">{{ clampedProgress }}%</span>
        </div>
        <div class="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div
            class="h-full bg-emerald-500 transition-all duration-300"
            :style="{ width: `${clampedProgress}%` }"
          />
        </div>
        <p
          v-if="selectedRun && selectedRun.progressPct <= 30"
          data-testid="backtest-sync-sublabel"
          class="text-xs text-zinc-500 dark:text-zinc-400"
        >
          {{ t('strategies.backtest.syncing_candles_sublabel') }}
        </p>
      </div>

      <div
        v-else-if="selectedRun.status === 'failed'"
        role="alert"
        data-testid="backtest-error-alert"
        class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-3.5 text-xs text-rose-800 dark:text-rose-200 space-y-1"
      >
        <p class="font-semibold">{{ t('strategies.backtest.failed_title') }}</p>
        <p>{{ selectedRun.errorMessage || t('strategies.errors.generic') }}</p>
      </div>

      <div v-if="selectedRun.metrics" class="space-y-2">
        <div class="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span class="inline-flex items-center gap-1">
            {{ t('strategies.backtest.sharpe') }} / {{ t('strategies.backtest.sortino') }}
            <AppHelpTooltip v-bind="getTooltipProps('sharpe_sortino')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            {{ t('strategies.backtest.profit_factor') }}
            <AppHelpTooltip v-bind="getTooltipProps('profit_factor')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            {{ t('strategies.backtest.max_dd') }}
            <AppHelpTooltip v-bind="getTooltipProps('max_drawdown')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            Expectancy (R)
            <AppHelpTooltip v-bind="getTooltipProps('expectancy_r')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            SQN
            <AppHelpTooltip v-bind="getTooltipProps('sqn')" @learn-more="openGlossary" />
          </span>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <AppMetricCard :title="t('strategies.backtest.net_profit')" :value="selectedRun.metrics.netProfit.toFixed(2)" />
          <AppMetricCard :title="t('strategies.backtest.sharpe')" :value="selectedRun.metrics.sharpeRatio.toFixed(2)" />
          <AppMetricCard :title="t('strategies.backtest.sortino')" :value="selectedRun.metrics.sortinoRatio.toFixed(2)" />
          <AppMetricCard :title="t('strategies.backtest.max_dd')" :value="`${selectedRun.metrics.maxDrawdownPct.toFixed(2)}%`" />
          <AppMetricCard
            :title="t('strategies.backtest.profit_factor')"
            :value="selectedRun.metrics.profitFactor === null ? '—' : selectedRun.metrics.profitFactor.toFixed(2)"
          />
          <AppMetricCard :title="t('strategies.backtest.ulcer')" :value="selectedRun.metrics.ulcerIndex.toFixed(2)" />
        </div>
      </div>

      <!-- Spec 010 Rigor & Integrity Summary -->
      <BacktestValidationSummary
        :run="selectedRun"
        :benchmarks="selectedRunBenchmarks"
        :cost-sensitivity="selectedRunCostSensitivity"
      />

      <div v-if="selectedRun.equityCurve.length > 0">
        <p class="text-xs font-medium text-zinc-500 mb-2">{{ t('strategies.backtest.equity_curve') }}</p>
        <div ref="chartEl" class="w-full h-72" />
      </div>

      <!-- Spec 010 Benchmark & Monte Carlo Comparison -->
      <BacktestBenchmarkChart
        v-if="selectedRun.status === 'completed'"
        :strategy-equity-curve="selectedRun.equityCurve"
        :initial-balance="selectedRun.initialBalance"
        :benchmarks="selectedRunBenchmarks"
        :loading="loadingBenchmarks"
      />

      <!-- Spec 010 Cost Sensitivity Sweep -->
      <BacktestCostSensitivityPanel
        v-if="selectedRun.status === 'completed'"
        :cost-sensitivity="selectedRunCostSensitivity"
        :loading="loadingCostSensitivity"
      />

      <!-- Spec 010 Period Stability & Overfitting Audit -->
      <BacktestPeriodStabilityTable
        v-if="selectedRun.status === 'completed'"
        :period-stability="selectedRunBenchmarks?.periodStability ?? null"
        :loading="loadingBenchmarks"
      />

      <!-- Representative Picks Quick-Launch & Trades Table -->
      <div v-if="selectedRunTrades.length > 0" class="space-y-3">
        <div
          v-if="selectedRun.representativePicks"
          class="flex flex-wrap items-center gap-2"
          data-testid="trades-representative-picks"
        >
          <AppButton
            v-if="selectedRun.representativePicks.winningTp !== null"
            size="xs"
            variant="secondary"
            data-testid="quick-pick-winning-tp"
            @click="openTradeInspector(selectedRun.representativePicks.winningTp!)"
          >
            {{ t('strategies.inspector.pick_winning_tp') }} #{{ selectedRun.representativePicks.winningTp }}
          </AppButton>
          <AppButton
            v-if="selectedRun.representativePicks.losingSl !== null"
            size="xs"
            variant="secondary"
            data-testid="quick-pick-losing-sl"
            @click="openTradeInspector(selectedRun.representativePicks.losingSl!)"
          >
            {{ t('strategies.inspector.pick_losing_sl') }} #{{ selectedRun.representativePicks.losingSl }}
          </AppButton>
          <AppButton
            v-if="selectedRun.representativePicks.signalClose !== null"
            size="xs"
            variant="secondary"
            data-testid="quick-pick-signal-close"
            @click="openTradeInspector(selectedRun.representativePicks.signalClose!)"
          >
            {{ t('strategies.inspector.pick_signal_close') }} #{{ selectedRun.representativePicks.signalClose }}
          </AppButton>
        </div>

        <div class="overflow-x-auto">
          <table class="min-w-full text-xs">
            <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th class="py-2 text-left">#</th>
                <th class="py-2 text-left">Side</th>
                <th class="py-2 text-right">Lots</th>
                <th class="py-2 text-right">Entry</th>
                <th class="py-2 text-right">Exit</th>
                <th class="py-2 text-left">Reason</th>
                <th class="py-2 text-right">{{ t('strategies.inspector.r_multiple') }}</th>
                <th class="py-2 text-right">{{ t('strategies.inspector.swap') }}</th>
                <th class="py-2 text-right">Net PnL</th>
                <th class="py-2 text-right" />
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              <tr
                v-for="tr in selectedRunTrades"
                :key="tr.tradeNumber"
                class="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 cursor-pointer transition-colors"
                :data-testid="`trade-row-${tr.tradeNumber}`"
                @click="openTradeInspector(tr.tradeNumber)"
              >
                <td class="py-2 font-mono">{{ tr.tradeNumber }}</td>
                <td class="py-2">{{ tr.side }}</td>
                <td class="py-2 text-right font-mono">{{ tr.volumeLots.toFixed(2) }}</td>
                <td class="py-2 text-right font-mono">{{ tr.entryPrice.toFixed(5) }}</td>
                <td class="py-2 text-right font-mono">{{ tr.exitPrice.toFixed(5) }}</td>
                <td class="py-2">
                  <AppBadge :variant="tr.intraBarAmbiguous ? 'warning' : 'neutral'" size="xs">
                    {{ tr.exitReason }}
                  </AppBadge>
                </td>
                <td class="py-2 text-right font-mono">{{ formatNullableMetric(tr.rMultiple, 2, 'R') }}</td>
                <td class="py-2 text-right font-mono">{{ tr.swapUsd.toFixed(2) }}</td>
                <td class="py-2 text-right font-mono">{{ tr.netPnl.toFixed(2) }}</td>
                <td class="py-2 text-right">
                  <AppButton
                    size="xs"
                    variant="subtle"
                    :data-testid="`inspect-trade-btn-${tr.tradeNumber}`"
                    @click.stop="openTradeInspector(tr.tradeNumber)"
                  >
                    {{ t('strategies.inspector.inspect_btn') }}
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="dub-card p-5 space-y-3">
      <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">History</h3>
      <AppEmptyState
        v-if="runs.length === 0"
        :title="t('strategies.backtest.empty_title')"
        :description="t('strategies.backtest.empty_desc')"
      />
      <div v-else class="divide-y divide-zinc-100 dark:divide-zinc-800">
        <div
          v-for="r in runs"
          :key="r.id"
          class="py-2.5 flex items-center justify-between gap-2 cursor-pointer"
          @click="$emit('inspect-run', r.id)"
        >
          <span class="text-xs font-medium text-zinc-800 dark:text-zinc-200">
            {{ r.symbol }} · {{ r.timeframe }} ({{ r.status }})
          </span>
          <AppBadge variant="neutral" size="xs">
            {{ r.metrics ? `${r.metrics.totalTrades} trades` : r.status }}
          </AppBadge>
        </div>
      </div>
    </div>

    <BacktestTradeInspectorDrawer
      :open="inspectorOpen"
      :trades="selectedRunTrades"
      :active-trade-number="activeInspectorTradeNumber"
      :representative-picks="selectedRun?.representativePicks ?? null"
      :context="activeTradeContext"
      :loading="loadingTradeContext"
      :error="tradeContextError"
      :expanded-context="expandedInspectorContext"
      @close="closeTradeInspector"
      @select-trade="openTradeInspector"
      @toggle-context="toggleInspectorContext"
      @retry="retryTradeInspector"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import {
  BACKTEST_DATE_PRESETS,
  computeBacktestDatePreset,
  createDefaultExecutionGuards,
  createDefaultRiskConfig,
  createDefaultValidationConfig,
  formatNullableMetric,
  toDateOnly,
  type BacktestDatePreset,
} from '../composables/strategyView'
import type {
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  CandleSymbolInfo,
  CreateBacktestRunInput,
  ExecutionGuards,
  RiskConfig,
  RunBenchmarks,
  RunCostSensitivity,
  StoreErrorInfo,
  StrategyTemplate,
  SymbolSpecOverride,
  TradeChartContext,
  UserStrategy,
  ValidationConfig,
} from '../types'
import StrategyPresetSelector from './StrategyPresetSelector.vue'
import BacktestRiskConfigForm from './BacktestRiskConfigForm.vue'
import BacktestValidationSummary from './BacktestValidationSummary.vue'
import BacktestBenchmarkChart from './BacktestBenchmarkChart.vue'
import BacktestCostSensitivityPanel from './BacktestCostSensitivityPanel.vue'
import BacktestPeriodStabilityTable from './BacktestPeriodStabilityTable.vue'
import BacktestTradeInspectorDrawer from './BacktestTradeInspectorDrawer.vue'

const props = withDefaults(defineProps<{
  strategies: UserStrategy[]
  catalog?: StrategyTemplate[]
  runs: BacktestRunSummary[]
  selectedRun: BacktestRunDetail | null
  selectedRunTrades: BacktestTrade[]
  selectedRunBenchmarks?: RunBenchmarks | null
  selectedRunCostSensitivity?: RunCostSensitivity | null
  loadingBenchmarks?: boolean
  loadingCostSensitivity?: boolean
  activeTradeContext?: TradeChartContext | null
  loadingTradeContext?: boolean
  tradeContextError?: StoreErrorInfo | null
  candleSymbols: CandleSymbolInfo[]
  runningAction: boolean
  syncingCandles?: boolean
  candleSyncMessage?: string | null
}>(), {
  catalog: () => [],
  selectedRunBenchmarks: null,
  selectedRunCostSensitivity: null,
  loadingBenchmarks: false,
  loadingCostSensitivity: false,
  activeTradeContext: null,
  loadingTradeContext: false,
  tradeContextError: null,
  syncingCandles: false,
  candleSyncMessage: null,
})

const emit = defineEmits<{
  (e: 'run-backtest', payload: CreateBacktestRunInput): void
  (e: 'inspect-run', runId: string): void
  (e: 'inspect-trade', payload: { runId: string; tradeNumber: number; barsBefore: number; barsAfter: number }): void
  (e: 'clear-trade-inspector'): void
  (e: 'import-csv', payload: { symbol: string; timeframe: string; csvContent: string }): void
  (e: 'sync-candles', payload: {
    symbol: string
    timeframe: string
    startDate: string
    endDate: string
  }): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const selectedStrategyId = ref('')
const symbol = ref('EURUSD')
const timeframe = ref('M15')
const initialBalance = ref('5000')
const startDate = ref('')
const endDate = ref('')
const csvContent = ref('')
const chartEl = ref<HTMLElement | null>(null)
const hasUserEdited = ref(false)
const hasAutoPrefilled = ref(false)
const activePreset = ref<BacktestDatePreset | null>(null)
const riskConfig = ref<RiskConfig>(createDefaultRiskConfig())
const executionGuards = ref<ExecutionGuards>(createDefaultExecutionGuards())
const validationConfig = ref<ValidationConfig>(createDefaultValidationConfig())
const symbolSpec = ref<SymbolSpecOverride | null>(null)
const activePresetKey = ref<string | null>(null)
const activePresetName = ref<string | null>(null)

const inspectorOpen = ref(false)
const activeInspectorTradeNumber = ref<number | null>(null)
const expandedInspectorContext = ref(false)

let plotly: any = null

const isRunActive = computed(() =>
  Boolean(props.selectedRun && ['pending', 'queued', 'running'].includes(props.selectedRun.status)),
)
const clampedProgress = computed(() => {
  const pct = props.selectedRun?.progressPct ?? 0
  return Math.max(0, Math.min(100, Math.round(pct)))
})

const matchingDataset = computed<CandleSymbolInfo | null>(() => {
  const sym = symbol.value.trim().toUpperCase()
  const tf = timeframe.value.trim().toUpperCase()
  return (
    props.candleSymbols.find(
      (ds) => ds.symbol.toUpperCase() === sym && ds.timeframe.toUpperCase() === tf,
    ) ?? null
  )
})

const applyTemplatePreset = (tpl: StrategyTemplate) => {
  activePresetKey.value = tpl.key
  activePresetName.value = tpl.name
  if (tpl.recommendedRiskConfig) {
    riskConfig.value = createDefaultRiskConfig(tpl.recommendedRiskConfig)
  }
  const matchingStrategy = props.strategies.find((s) => s.templateKey === tpl.key)
  if (matchingStrategy) {
    selectedStrategyId.value = matchingStrategy.id
  }
}

watch(
  selectedStrategyId,
  (id) => {
    const strat = props.strategies.find((s) => s.id === id)
    if (!strat) return
    const tpl = props.catalog.find((c) => c.key === strat.templateKey)
    if (tpl) {
      activePresetKey.value = tpl.key
      activePresetName.value = tpl.name
      if (tpl.recommendedRiskConfig) {
        riskConfig.value = createDefaultRiskConfig(tpl.recommendedRiskConfig)
      }
    }
  },
)

const formatDateRange = (ds: CandleSymbolInfo): string => {
  const first = toDateOnly(ds.firstTime)
  const last = toDateOnly(ds.lastTime)
  if (first && last) return `${first} → ${last}`
  return first || last || '—'
}

const onSymbolInput = (val: string) => {
  symbol.value = val
  hasUserEdited.value = true
}

const onTimeframeInput = (val: string) => {
  timeframe.value = val
  hasUserEdited.value = true
}

const onStartDateInput = (val: string) => {
  startDate.value = val
  activePreset.value = null
  hasUserEdited.value = true
}

const onEndDateInput = (val: string) => {
  endDate.value = val
  activePreset.value = null
  hasUserEdited.value = true
}

const applyDataset = (ds: CandleSymbolInfo, fromUser = true) => {
  symbol.value = ds.symbol
  timeframe.value = ds.timeframe
  startDate.value = toDateOnly(ds.firstTime)
  endDate.value = toDateOnly(ds.lastTime)
  activePreset.value = 'All'
  if (fromUser) hasUserEdited.value = true
}

const applyDatePreset = (preset: BacktestDatePreset) => {
  const range = computeBacktestDatePreset(preset, matchingDataset.value)
  startDate.value = range.startDate
  endDate.value = range.endDate
  activePreset.value = preset
  hasUserEdited.value = true
}

watch(
  () => props.candleSymbols,
  (list) => {
    if (list.length > 0 && !hasUserEdited.value && !hasAutoPrefilled.value) {
      applyDataset(list[0], false)
      hasAutoPrefilled.value = true
    }
  },
  { immediate: true },
)

watch(
  () => props.strategies,
  (list) => {
    if (list.length > 0 && !selectedStrategyId.value) selectedStrategyId.value = list[0].id
  },
  { immediate: true },
)

watch(
  () => props.selectedRun?.id,
  () => {
    inspectorOpen.value = false
    activeInspectorTradeNumber.value = null
    expandedInspectorContext.value = false
  },
)

const openTradeInspector = (tradeNumber: number) => {
  if (!props.selectedRun) return
  inspectorOpen.value = true
  activeInspectorTradeNumber.value = tradeNumber
  const barsBefore = expandedInspectorContext.value ? 120 : 60
  const barsAfter = expandedInspectorContext.value ? 80 : 30
  emit('inspect-trade', {
    runId: props.selectedRun.id,
    tradeNumber,
    barsBefore,
    barsAfter,
  })
}

const toggleInspectorContext = () => {
  expandedInspectorContext.value = !expandedInspectorContext.value
  if (activeInspectorTradeNumber.value !== null) {
    openTradeInspector(activeInspectorTradeNumber.value)
  }
}

const retryTradeInspector = () => {
  if (activeInspectorTradeNumber.value !== null) {
    openTradeInspector(activeInspectorTradeNumber.value)
  }
}

const closeTradeInspector = () => {
  inspectorOpen.value = false
  activeInspectorTradeNumber.value = null
  emit('clear-trade-inspector')
}

const drawCurve = async () => {
  await nextTick()
  if (!chartEl.value || !props.selectedRun?.equityCurve.length) return
  plotly = plotly ?? (await import('plotly.js-dist-min'))
  const pts = props.selectedRun.equityCurve
  plotly.react(
    chartEl.value,
    [{ x: pts.map((p) => p.time), y: pts.map((p) => p.equity), type: 'scatter', mode: 'lines', line: { color: '#10b981', width: 2 } }],
    { plot_bgcolor: 'transparent', paper_bgcolor: 'transparent', margin: { t: 12, r: 16, b: 36, l: 55 } },
    { responsive: true, displayModeBar: false },
  )
}

onMounted(drawCurve)
watch(() => props.selectedRun?.equityCurve, drawCurve)
onBeforeUnmount(() => {
  if (plotly && chartEl.value) plotly.purge(chartEl.value)
})

const canSyncCandles = computed(() =>
  Boolean(
    symbol.value.trim()
      && timeframe.value.trim()
      && startDate.value.trim()
      && endDate.value.trim(),
  ),
)

const submitSyncCandles = () => {
  if (!canSyncCandles.value) return
  emit('sync-candles', {
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    startDate: startDate.value.trim(),
    endDate: endDate.value.trim(),
  })
}

const submitBacktest = () => {
  if (!selectedStrategyId.value) return
  emit('run-backtest', {
    strategyId: selectedStrategyId.value,
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    initialBalance: Number(initialBalance.value) || 5000,
    startDate: startDate.value.trim() || null,
    endDate: endDate.value.trim() || null,
    riskConfig: riskConfig.value,
    executionGuards: executionGuards.value,
    validationConfig: validationConfig.value,
    symbolSpec: symbolSpec.value,
  })
}

const submitCsv = () => {
  if (!csvContent.value.trim()) return
  emit('import-csv', {
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    csvContent: csvContent.value,
  })
  csvContent.value = ''
}
</script>
