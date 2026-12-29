<template>
  <div class="space-y-6" data-testid="multi-market-comparison-panel">
    <!-- Batch Header & Progress -->
    <div class="glass-surface p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-section-title text-zinc-950 dark:text-zinc-50">
              {{ t('strategies.multimarket.comparison_title') }} — {{ batch.strategyName }}
            </h3>
            <AppBadge :variant="statusVariant" size="xs" :dot="isBatchActive">
              {{ batch.status.toUpperCase() }}
            </AppBadge>
            <AppBadge variant="neutral" size="xs">{{ batch.timeframe }}</AppBadge>
          </div>
          <p class="text-caption text-zinc-500 dark:text-zinc-400">
            {{ t('strategies.multimarket.progress_label') }}:
            <span class="tabular-nums-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {{ doneCount }} / {{ batch.totalSymbols }}
            </span>
            <span v-if="batch.aggregate?.bestSymbol" class="ml-2">
              · Best: <span class="tabular-nums-mono font-semibold text-emerald-600 dark:text-emerald-400">{{ batch.aggregate.bestSymbol }}</span>
            </span>
          </p>
        </div>

        <div class="flex items-center gap-2">
          <AppButton
            type="button"
            variant="secondary"
            size="xs"
            data-testid="toggle-batch-favorite-btn"
            @click="$emit('toggle-batch-favorite', { batchId: batch.id, isFavorite: !batch.isFavorite })"
          >
            <template #startIcon>
              <Star
                :class="['w-3.5 h-3.5', batch.isFavorite ? 'text-amber-500 fill-amber-500' : 'text-zinc-400']"
                aria-hidden="true"
              />
            </template>
            {{ batch.isFavorite ? '★' : '☆' }}
          </AppButton>
        </div>
      </div>

      <!-- Progress Bar -->
      <div v-if="isBatchActive" class="space-y-1.5" data-testid="batch-progress-bar">
        <div class="w-full h-2 rounded-full bg-zinc-200/80 dark:bg-white/[0.08] overflow-hidden">
          <div
            class="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
            :style="{ width: `${progressPct}%` }"
          />
        </div>
      </div>

      <!-- Recent Multi-Market Batches Quick Switcher -->
      <div v-if="batches.length > 1" class="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200/60 dark:border-white/[0.08]">
        <span class="text-micro uppercase text-zinc-400">{{ t('strategies.multimarket.history_title') }}:</span>
        <button
          v-for="b in batches.slice(0, 6)"
          :key="b.id"
          type="button"
          :data-testid="`select-batch-${b.id}`"
          :class="[
            't-press rounded-lg border px-2.5 py-1 text-caption font-medium cursor-pointer',
            b.id === batch.id
              ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
              : 'border-zinc-200/80 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500',
          ]"
          @click="$emit('select-batch', b.id)"
        >
          {{ b.isFavorite ? '★ ' : '' }}{{ b.strategyName }} · {{ b.timeframe }} ({{ b.passedSymbols }}/{{ b.totalSymbols }})
        </button>
      </div>
    </div>

    <!-- Aggregate KPI Strip (5 columns desktop, 8-pt grid) -->
    <div v-if="batch.aggregate" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" data-testid="batch-aggregate-kpis">
      <AppMetricCard
        :title="t('strategies.multimarket.kpi_passed')"
        :value="`${batch.aggregate.passedSymbols} / ${batch.aggregate.completedSymbols}`"
        :subtitle="`${batch.aggregate.passRatePct.toFixed(0)}%`"
        :value-class="batch.aggregate.passedSymbols > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-zinc-100'"
      />
      <AppMetricCard
        :title="t('strategies.multimarket.kpi_mean_return')"
        :value="formatSignedPct(batch.aggregate.meanReturnPct)"
        :value-class="signClass(batch.aggregate.meanReturnPct)"
      />
      <AppMetricCard
        :title="t('strategies.multimarket.kpi_median_pf')"
        :value="formatNum(batch.aggregate.medianProfitFactor, 2)"
      />
      <AppMetricCard
        :title="t('strategies.multimarket.kpi_mean_exp_r')"
        :value="formatSignedR(batch.aggregate.meanExpectancyR)"
        :value-class="signClass(batch.aggregate.meanExpectancyR)"
      />
      <AppMetricCard
        :title="t('strategies.multimarket.kpi_worst_dd')"
        :value="batch.aggregate.worstMaxDrawdownPct !== null ? `${batch.aggregate.worstMaxDrawdownPct.toFixed(2)}%` : '—'"
        value-class="text-rose-600 dark:text-rose-400"
      />
    </div>

    <!-- Normalized % Return Overlay Chart (Plotly) -->
    <div
      v-if="batch.aggregate && (batch.aggregate.symbolCurves.length > 0 || batch.aggregate.compositeCurve.length > 0)"
      class="glass-surface p-6 space-y-4"
      data-testid="batch-overlay-chart-card"
    >
      <div class="flex items-center justify-between gap-2">
        <h4 class="text-card-title text-zinc-950 dark:text-zinc-50">
          {{ t('strategies.multimarket.chart_title') }}
        </h4>
        <AppBadge variant="success" size="xs" dot>
          {{ t('strategies.multimarket.composite_label') }}
        </AppBadge>
      </div>
      <div ref="chartEl" class="w-full h-72" data-testid="batch-overlay-plotly" />
    </div>

    <!-- Sortable Cross-Market Comparison Matrix -->
    <div class="glass-surface p-6 space-y-4 overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[760px]" data-testid="batch-comparison-table">
        <thead>
          <tr class="border-b border-zinc-200/70 dark:border-white/[0.08] text-micro uppercase text-zinc-500 dark:text-zinc-400">
            <th class="py-3 pr-3 cursor-pointer select-none" @click="toggleSort('symbol')">
              {{ t('strategies.multimarket.col_symbol') }} {{ sortGlyph('symbol') }}
            </th>
            <th class="py-3 px-2">{{ t('strategies.multimarket.col_spec') }}</th>
            <th class="py-3 px-2">{{ t('strategies.multimarket.col_status') }}</th>
            <th class="py-3 px-2 text-right cursor-pointer select-none" @click="toggleSort('totalTrades')">
              {{ t('strategies.multimarket.col_trades') }} {{ sortGlyph('totalTrades') }}
            </th>
            <th class="py-3 px-2 text-right cursor-pointer select-none" @click="toggleSort('winRatePct')">
              {{ t('strategies.multimarket.col_win_rate') }} {{ sortGlyph('winRatePct') }}
            </th>
            <th class="py-3 px-2 text-right cursor-pointer select-none" @click="toggleSort('profitFactor')">
              {{ t('strategies.multimarket.col_pf') }} {{ sortGlyph('profitFactor') }}
            </th>
            <th class="py-3 px-2 text-right cursor-pointer select-none" @click="toggleSort('returnPct')">
              {{ t('strategies.multimarket.col_return') }} {{ sortGlyph('returnPct') }}
            </th>
            <th class="py-3 px-2 text-right cursor-pointer select-none" @click="toggleSort('maxDrawdownPct')">
              {{ t('strategies.multimarket.col_dd') }} {{ sortGlyph('maxDrawdownPct') }}
            </th>
            <th class="py-3 px-2 text-right cursor-pointer select-none" @click="toggleSort('expectancyR')">
              {{ t('strategies.multimarket.col_exp_r') }} {{ sortGlyph('expectancyR') }}
            </th>
            <th class="py-3 pl-2 text-right">{{ t('strategies.multimarket.col_actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-200/50 dark:divide-white/[0.06] text-caption">
          <tr
            v-for="item in sortedItems"
            :key="item.symbol"
            :data-testid="`batch-row-${item.symbol}`"
            class="hover:bg-zinc-100/50 dark:hover:bg-white/[0.03] transition-colors"
          >
            <td class="py-3 pr-3">
              <div class="flex items-center gap-3">
                <StrategyChartVisual
                  variant="compact"
                  class="hidden sm:block"
                  :archetype="resolveAssetArchetype(item.assetClass)"
                  :outcome="resolveItemOutcome(item)"
                />
                <div>
                  <div class="font-semibold tabular-nums-mono text-zinc-950 dark:text-zinc-50">
                    {{ item.symbol }}
                  </div>
                  <div class="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    {{ item.assetClass.replace('_', ' ') }}
                  </div>
                </div>
              </div>
            </td>
            <td class="py-3 px-2">
              <AppBadge :variant="item.specSource === 'override' ? 'info' : 'neutral'" size="xs">
                {{
                  item.specSource === 'override'
                    ? t('strategies.multimarket.spec_override')
                    : t('strategies.multimarket.spec_default')
                }}
              </AppBadge>
            </td>
            <td class="py-3 px-2">
              <div class="space-y-1">
                <AppBadge
                  v-if="item.status === 'completed'"
                  :variant="item.passed ? 'success' : 'warning'"
                  size="xs"
                >
                  {{ item.passed ? t('strategies.multimarket.pass_badge') : t('strategies.multimarket.fail_badge') }}
                </AppBadge>
                <AppBadge
                  v-else-if="item.status === 'failed'"
                  variant="danger"
                  size="xs"
                >
                  FAILED
                </AppBadge>
                <AppBadge v-else variant="info" size="xs" dot>
                  {{ item.status.toUpperCase() }}
                </AppBadge>
                <p
                  v-if="item.errorMessage"
                  :data-testid="`batch-row-error-${item.symbol}`"
                  class="text-[11px] text-red-600 dark:text-red-400 max-w-[200px] truncate"
                  :title="item.errorMessage"
                >
                  {{ item.errorMessage }}
                </p>
              </div>
            </td>
            <td class="py-3 px-2 text-right tabular-nums-mono text-zinc-800 dark:text-zinc-200">
              {{ item.status === 'completed' ? item.totalTrades : '—' }}
            </td>
            <td class="py-3 px-2 text-right tabular-nums-mono text-zinc-800 dark:text-zinc-200">
              {{ item.winRatePct !== null ? `${item.winRatePct.toFixed(1)}%` : '—' }}
            </td>
            <td class="py-3 px-2 text-right tabular-nums-mono text-zinc-800 dark:text-zinc-200">
              {{ formatNum(item.profitFactor, 2) }}
            </td>
            <td class="py-3 px-2 text-right tabular-nums-mono font-semibold" :class="signClass(item.returnPct)">
              {{ formatSignedPct(item.returnPct) }}
            </td>
            <td class="py-3 px-2 text-right tabular-nums-mono text-rose-600 dark:text-rose-400">
              {{ item.maxDrawdownPct !== null ? `${item.maxDrawdownPct.toFixed(2)}%` : '—' }}
            </td>
            <td class="py-3 px-2 text-right tabular-nums-mono" :class="signClass(item.expectancyR)">
              {{ formatSignedR(item.expectancyR) }}
            </td>
            <td class="py-3 pl-2 text-right">
              <div v-if="item.status === 'completed'" class="inline-flex items-center gap-1.5">
                <AppButton
                  type="button"
                  size="xs"
                  variant="secondary"
                  :data-testid="`batch-inspect-${item.symbol}`"
                  @click="$emit('inspect-run', item.runId)"
                >
                  {{ t('strategies.multimarket.inspect_btn') }}
                </AppButton>
                <AppButton
                  type="button"
                  size="xs"
                  variant="primary"
                  :data-testid="`batch-deploy-demo-${item.symbol}`"
                  :disabled="runningAction"
                  @click="$emit('deploy-demo-run', item.runId)"
                >
                  {{ t('strategies.multimarket.deploy_demo_btn') }}
                </AppButton>
              </div>
              <span v-else class="text-zinc-400">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Star } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import type {
  AssetClass,
  BacktestBatchDetail,
  BacktestBatchSummary,
  BatchSymbolItem,
} from '../types'
import StrategyChartVisual, { type ChartArchetype, type ChartOutcome } from './StrategyChartVisual.vue'

type SortKey = 'symbol' | 'totalTrades' | 'winRatePct' | 'profitFactor' | 'returnPct' | 'maxDrawdownPct' | 'expectancyR'

const props = withDefaults(defineProps<{
  batch: BacktestBatchDetail
  batches?: BacktestBatchSummary[]
  runningAction?: boolean
}>(), {
  batches: () => [],
  runningAction: false,
})

defineEmits<{
  (e: 'inspect-run', runId: string): void
  (e: 'deploy-demo-run', runId: string): void
  (e: 'select-batch', batchId: string): void
  (e: 'toggle-batch-favorite', payload: { batchId: string; isFavorite: boolean }): void
}>()

const { t } = useI18n()
const chartEl = ref<HTMLElement | null>(null)
const sortKey = ref<SortKey>('returnPct')
const sortDir = ref<'asc' | 'desc'>('desc')
let plotly: any = null

const isBatchActive = computed(() => ['pending', 'running'].includes(props.batch.status))
const doneCount = computed(() => props.batch.completedSymbols + props.batch.failedSymbols)
const progressPct = computed(() =>
  props.batch.totalSymbols > 0
    ? Math.min(100, Math.round((doneCount.value / props.batch.totalSymbols) * 100))
    : 0,
)

const statusVariant = computed(() => {
  switch (props.batch.status) {
    case 'completed': return 'success'
    case 'partial_failed': return 'warning'
    case 'failed': return 'danger'
    default: return 'info'
  }
})

const toggleSort = (key: SortKey) => {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortKey.value = key
    sortDir.value = key === 'symbol' ? 'asc' : 'desc'
  }
}

const sortGlyph = (key: SortKey): string => {
  if (sortKey.value !== key) return ''
  return sortDir.value === 'asc' ? '↑' : '↓'
}

const sortedItems = computed(() => {
  const dir = sortDir.value === 'asc' ? 1 : -1
  return props.batch.items.slice().sort((a, b) => {
    if (sortKey.value === 'symbol') {
      return a.symbol.localeCompare(b.symbol) * dir
    }
    const av = a[sortKey.value]
    const bv = b[sortKey.value]
    if (av === null && bv === null) return 0
    if (av === null) return 1
    if (bv === null) return -1
    return (Number(av) - Number(bv)) * dir
  })
})

const formatNum = (val: number | null, digits = 2): string =>
  val === null || Number.isNaN(val) ? '—' : val.toFixed(digits)

const formatSignedPct = (val: number | null): string => {
  if (val === null || Number.isNaN(val)) return '—'
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toFixed(2)}%`
}

const formatSignedR = (val: number | null): string => {
  if (val === null || Number.isNaN(val)) return '—'
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toFixed(2)}R`
}

const signClass = (val: number | null): string => {
  if (val === null) return 'text-zinc-500 dark:text-zinc-400'
  if (val > 0) return 'text-emerald-600 dark:text-emerald-400'
  if (val < 0) return 'text-rose-600 dark:text-rose-400'
  return 'text-zinc-700 dark:text-zinc-200'
}

const resolveAssetArchetype = (assetClass: AssetClass): ChartArchetype => {
  if (assetClass === 'metals' || assetClass === 'energy') return 'breakout'
  if (assetClass === 'indices' || assetClass === 'crypto') return 'custom_dsl'
  if (assetClass === 'forex_jpy') return 'mean_reversion'
  return 'trend'
}

const resolveItemOutcome = (item: BatchSymbolItem): ChartOutcome => {
  if (item.status !== 'completed' || item.returnPct === null) return 'neutral'
  if (item.returnPct > 0) return 'positive'
  if (item.returnPct < 0) return 'negative'
  return 'neutral'
}

const PALETTE = ['#38bdf8', '#a78bfa', '#f59e0b', '#fb7185', '#60a5fa', '#c084fc', '#2dd4bf']

const renderOverlayChart = async () => {
  await nextTick()
  const el = chartEl.value
  const agg = props.batch.aggregate
  if (!el || !agg) return
  if (agg.symbolCurves.length === 0 && agg.compositeCurve.length === 0) return

  if (!plotly) {
    const mod = await import('plotly.js-dist-min')
    plotly = mod.default ?? mod
  }

  const traces: Record<string, unknown>[] = agg.symbolCurves.map((s, idx) => ({
    x: s.points.map((p) => p.time),
    y: s.points.map((p) => p.returnPct),
    type: 'scatter',
    mode: 'lines',
    name: s.symbol,
    line: { width: 1.5, color: PALETTE[idx % PALETTE.length] },
    opacity: 0.72,
  }))

  if (agg.compositeCurve.length > 0) {
    traces.push({
      x: agg.compositeCurve.map((p) => p.time),
      y: agg.compositeCurve.map((p) => p.returnPct),
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.multimarket.composite_label'),
      line: { width: 3, color: '#10b981' },
    })
  }

  const layout = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    margin: { l: 48, r: 16, t: 12, b: 36 },
    font: { color: '#a1a1aa', size: 11 },
    xaxis: { gridcolor: 'rgba(148,163,184,0.12)' },
    yaxis: { ticksuffix: '%', gridcolor: 'rgba(148,163,184,0.12)', zerolinecolor: 'rgba(148,163,184,0.3)' },
    legend: { orientation: 'h', y: -0.2 },
    hovermode: 'x unified',
  }

  plotly.react(el, traces, layout, { displayModeBar: false, responsive: true })
}

watch(
  () => props.batch.aggregate,
  () => {
    void renderOverlayChart()
  },
  { immediate: true, deep: true },
)

onBeforeUnmount(() => {
  if (plotly && chartEl.value) {
    plotly.purge(chartEl.value)
  }
})
</script>
