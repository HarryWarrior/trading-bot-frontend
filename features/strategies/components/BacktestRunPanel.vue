<template>
  <div class="space-y-6">
    <div class="dub-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.backtest.title') }}
        </h2>
        <span class="text-xs text-zinc-500 dark:text-zinc-400">
          {{ candleSymbols.length }} candle sets stored
        </span>
      </div>

      <form class="grid grid-cols-1 md:grid-cols-6 gap-3" @submit.prevent="submitBacktest">
        <div class="md:col-span-2">
          <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">Strategy</label>
          <select
            v-model="selectedStrategyId"
            class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          >
            <option v-for="s in strategies" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
        <AppInput v-model="symbol" label="Symbol" />
        <AppInput v-model="timeframe" label="Timeframe" />
        <AppInput v-model="initialBalance" type="number" label="Initial Balance" />
        <div class="flex items-end">
          <AppButton type="submit" variant="primary" :loading="runningAction" :disabled="!selectedStrategyId">
            {{ t('strategies.backtest.run_btn') }}
          </AppButton>
        </div>
      </form>

      <details class="pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <summary class="text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer">
          {{ t('strategies.backtest.import_csv') }}
        </summary>
        <div class="mt-3 space-y-2">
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

      <div v-if="selectedRun.metrics" class="grid grid-cols-2 lg:grid-cols-6 gap-3">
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

      <div v-if="selectedRun.equityCurve.length > 0">
        <p class="text-xs font-medium text-zinc-500 mb-2">{{ t('strategies.backtest.equity_curve') }}</p>
        <div ref="chartEl" class="w-full h-72" />
      </div>

      <div v-if="selectedRunTrades.length > 0" class="overflow-x-auto">
        <table class="min-w-full text-xs">
          <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
            <tr>
              <th class="py-2 text-left">#</th>
              <th class="py-2 text-left">Side</th>
              <th class="py-2 text-right">Lots</th>
              <th class="py-2 text-right">Entry</th>
              <th class="py-2 text-right">Exit</th>
              <th class="py-2 text-left">Reason</th>
              <th class="py-2 text-right">Net PnL</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            <tr v-for="tr in selectedRunTrades" :key="tr.tradeNumber">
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
              <td class="py-2 text-right font-mono">{{ tr.netPnl.toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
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
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '~/composables/useI18n'
import type {
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  CandleSymbolInfo,
  UserStrategy,
} from '../types'

const props = defineProps<{
  strategies: UserStrategy[]
  runs: BacktestRunSummary[]
  selectedRun: BacktestRunDetail | null
  selectedRunTrades: BacktestTrade[]
  candleSymbols: CandleSymbolInfo[]
  runningAction: boolean
}>()

const emit = defineEmits<{
  (e: 'run-backtest', payload: { strategyId: string; symbol: string; timeframe: string; initialBalance: number }): void
  (e: 'inspect-run', runId: string): void
  (e: 'import-csv', payload: { symbol: string; timeframe: string; csvContent: string }): void
}>()

const { t } = useI18n()
const selectedStrategyId = ref('')
const symbol = ref('EURUSD')
const timeframe = ref('M15')
const initialBalance = ref('5000')
const csvContent = ref('')
const chartEl = ref<HTMLElement | null>(null)
let plotly: any = null

watch(
  () => props.strategies,
  (list) => {
    if (list.length > 0 && !selectedStrategyId.value) selectedStrategyId.value = list[0].id
  },
  { immediate: true },
)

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

const submitBacktest = () => {
  if (!selectedStrategyId.value) return
  emit('run-backtest', {
    strategyId: selectedStrategyId.value,
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    initialBalance: Number(initialBalance.value) || 5000,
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
