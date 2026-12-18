<template>
  <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3" data-testid="backtest-benchmark-chart">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
        {{ t('strategies.benchmarks.title') }}
      </h4>
      <div v-if="suite" class="flex flex-wrap items-center gap-1.5">
        <AppBadge :variant="suite.deltaVsBhPp >= 0 ? 'success' : 'warning'" size="xs">
          {{ t('strategies.benchmarks.delta_vs_bh') }}: {{ suite.deltaVsBhPp >= 0 ? '+' : '' }}{{ suite.deltaVsBhPp.toFixed(2) }} pp
        </AppBadge>
        <AppBadge variant="neutral" size="xs">
          {{ t('strategies.benchmarks.buy_and_hold') }}: {{ suite.buyAndHold.returnPct.toFixed(2) }}%
        </AppBadge>
        <AppBadge variant="info" size="xs">
          {{ t('strategies.benchmarks.p_random_beats_bh') }}: {{ (suite.randomMonteCarlo.pRandomBeatsBh * 100).toFixed(1) }}%
        </AppBadge>
      </div>
    </div>

    <AppSkeleton v-if="loading" height="h-64" />
    <AppEmptyState
      v-else-if="!suite || strategyEquityCurve.length === 0"
      :title="t('strategies.benchmarks.empty_title')"
      :description="t('strategies.benchmarks.empty_desc')"
    />
    <div v-else class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="benchmark-preset-all"
            :class="[
              'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
              isAllVisible
                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500',
            ]"
            @click="applyAllVisible"
          >
            {{ t('strategies.benchmarks.view_all') }}
          </button>
          <button
            type="button"
            data-testid="benchmark-preset-strategy-bh"
            :class="[
              'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
              isStrategyVsBhOnly
                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500',
            ]"
            @click="applyStrategyVsBh"
          >
            {{ t('strategies.benchmarks.view_strategy_vs_bh') }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="toggle-series-strategy"
            :aria-pressed="showStrategy"
            :class="[
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
              showStrategy
                ? 'border-emerald-500/70 bg-emerald-50/60 dark:bg-emerald-950/30 text-zinc-900 dark:text-zinc-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 opacity-70 hover:opacity-100',
            ]"
            @click="toggleSeries('strategy')"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{{ t('strategies.benchmarks.toggle_strategy') }}</span>
          </button>
          <button
            type="button"
            data-testid="toggle-series-bh"
            :aria-pressed="showBuyAndHold"
            :class="[
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
              showBuyAndHold
                ? 'border-amber-500/70 bg-amber-50/60 dark:bg-amber-950/30 text-zinc-900 dark:text-zinc-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 opacity-70 hover:opacity-100',
            ]"
            @click="toggleSeries('bh')"
          >
            <span class="w-2 h-2 rounded-full bg-amber-500" />
            <span>{{ t('strategies.benchmarks.toggle_buy_and_hold') }}</span>
          </button>
          <button
            type="button"
            data-testid="toggle-series-mc-median"
            :aria-pressed="showMcMedian"
            :class="[
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
              showMcMedian
                ? 'border-slate-500/70 bg-slate-100/70 dark:bg-slate-800/50 text-zinc-900 dark:text-zinc-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 opacity-70 hover:opacity-100',
            ]"
            @click="toggleSeries('mcMedian')"
          >
            <span class="w-2 h-2 rounded-full bg-slate-500" />
            <span>{{ t('strategies.benchmarks.toggle_mc_median') }}</span>
          </button>
          <button
            type="button"
            data-testid="toggle-series-mc-band"
            :aria-pressed="showMcBand"
            :class="[
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
              showMcBand
                ? 'border-slate-400/70 bg-slate-100/50 dark:bg-slate-800/30 text-zinc-900 dark:text-zinc-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 opacity-70 hover:opacity-100',
            ]"
            @click="toggleSeries('mcBand')"
          >
            <span class="w-2 h-2 rounded-full bg-slate-400/70" />
            <span>{{ t('strategies.benchmarks.toggle_mc_band') }}</span>
          </button>
        </div>
      </div>

      <div ref="chartEl" class="w-full h-72" data-testid="benchmark-plotly-canvas" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '~/composables/useI18n'
import type { BacktestEquityPoint, RunBenchmarks } from '../types'

const props = withDefaults(defineProps<{
  strategyEquityCurve: BacktestEquityPoint[]
  initialBalance: number
  benchmarks: RunBenchmarks | null
  loading?: boolean
}>(), {
  loading: false,
})

const { t } = useI18n()
const chartEl = ref<HTMLElement | null>(null)
let plotly: any = null

const showStrategy = ref(true)
const showBuyAndHold = ref(true)
const showMcMedian = ref(true)
const showMcBand = ref(true)

const suite = computed(() => props.benchmarks?.benchmarkSuite ?? null)
const isAllVisible = computed(
  () => showStrategy.value && showBuyAndHold.value && showMcMedian.value && showMcBand.value,
)
const isStrategyVsBhOnly = computed(
  () => showStrategy.value && showBuyAndHold.value && !showMcMedian.value && !showMcBand.value,
)

const applyAllVisible = () => {
  showStrategy.value = true
  showBuyAndHold.value = true
  showMcMedian.value = true
  showMcBand.value = true
}

const applyStrategyVsBh = () => {
  showStrategy.value = true
  showBuyAndHold.value = true
  showMcMedian.value = false
  showMcBand.value = false
}

const toggleSeries = (key: 'strategy' | 'bh' | 'mcMedian' | 'mcBand') => {
  const activeCount = [showStrategy.value, showBuyAndHold.value, showMcMedian.value, showMcBand.value]
    .filter(Boolean).length
  const currentMap = {
    strategy: showStrategy,
    bh: showBuyAndHold,
    mcMedian: showMcMedian,
    mcBand: showMcBand,
  }
  const target = currentMap[key]
  if (target.value && activeCount <= 1) return
  target.value = !target.value
}

const drawChart = async () => {
  await nextTick()
  if (!chartEl.value || !suite.value || props.strategyEquityCurve.length === 0) return

  plotly = plotly ?? (await import('plotly.js-dist-min'))
  const pts = props.strategyEquityCurve
  const mc = suite.value.randomMonteCarlo
  const traces: Record<string, unknown>[] = []

  if (showMcBand.value && mc.p95EquityCurve.length > 0 && mc.p05EquityCurve.length > 0) {
    traces.push({
      x: mc.p95EquityCurve.map((p) => p.time),
      y: mc.p95EquityCurve.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: 'P95',
      legendgroup: 'mc_band',
      line: { color: 'rgba(148, 163, 184, 0.45)', width: 1, dash: 'dot' },
      showlegend: false,
    })
    traces.push({
      x: mc.p05EquityCurve.map((p) => p.time),
      y: mc.p05EquityCurve.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.mc_band'),
      legendgroup: 'mc_band',
      fill: 'tonexty',
      fillcolor: 'rgba(148, 163, 184, 0.18)',
      line: { color: 'rgba(148, 163, 184, 0.45)', width: 1, dash: 'dot' },
    })
  }

  if (showMcMedian.value && mc.medianEquityCurve.length > 0) {
    traces.push({
      x: mc.medianEquityCurve.map((p) => p.time),
      y: mc.medianEquityCurve.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.mc_median'),
      line: { color: '#64748b', width: 1.5, dash: 'dash' },
    })
  }

  if (showBuyAndHold.value && pts.length >= 2) {
    traces.push({
      x: [pts[0].time, pts[pts.length - 1].time],
      y: [props.initialBalance, suite.value.buyAndHold.finalBalance],
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.buy_and_hold'),
      line: { color: '#f59e0b', width: 2, dash: 'dashdot' },
    })
  }

  if (showStrategy.value) {
    traces.push({
      x: pts.map((p) => p.time),
      y: pts.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.strategy'),
      line: { color: '#10b981', width: 2.5 },
    })
  }

  plotly.react(
    chartEl.value,
    traces,
    {
      plot_bgcolor: 'transparent',
      paper_bgcolor: 'transparent',
      margin: { t: 16, r: 16, b: 36, l: 58 },
      legend: { orientation: 'h', y: 1.12 },
      yaxis: { autorange: true },
    },
    { responsive: true, displayModeBar: false },
  )
}

onMounted(drawChart)
watch(
  () => [
    props.strategyEquityCurve,
    props.benchmarks,
    props.loading,
    showStrategy.value,
    showBuyAndHold.value,
    showMcMedian.value,
    showMcBand.value,
  ],
  drawChart,
)
onBeforeUnmount(() => {
  if (plotly && chartEl.value) plotly.purge(chartEl.value)
})
</script>
