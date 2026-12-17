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
    <div v-else ref="chartEl" class="w-full h-72" data-testid="benchmark-plotly-canvas" />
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

const suite = computed(() => props.benchmarks?.benchmarkSuite ?? null)

const drawChart = async () => {
  await nextTick()
  if (!chartEl.value || !suite.value || props.strategyEquityCurve.length === 0) return

  plotly = plotly ?? (await import('plotly.js-dist-min'))
  const pts = props.strategyEquityCurve
  const mc = suite.value.randomMonteCarlo
  const traces: Record<string, unknown>[] = []

  if (mc.p95EquityCurve.length > 0 && mc.p05EquityCurve.length > 0) {
    traces.push({
      x: mc.p95EquityCurve.map((p) => p.time),
      y: mc.p95EquityCurve.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: 'P95',
      line: { color: 'rgba(148, 163, 184, 0.45)', width: 1, dash: 'dot' },
      showlegend: false,
    })
    traces.push({
      x: mc.p05EquityCurve.map((p) => p.time),
      y: mc.p05EquityCurve.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.mc_band'),
      fill: 'tonexty',
      fillcolor: 'rgba(148, 163, 184, 0.18)',
      line: { color: 'rgba(148, 163, 184, 0.45)', width: 1, dash: 'dot' },
    })
  }

  if (mc.medianEquityCurve.length > 0) {
    traces.push({
      x: mc.medianEquityCurve.map((p) => p.time),
      y: mc.medianEquityCurve.map((p) => p.equity),
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.mc_median'),
      line: { color: '#64748b', width: 1.5, dash: 'dash' },
    })
  }

  if (pts.length >= 2) {
    traces.push({
      x: [pts[0].time, pts[pts.length - 1].time],
      y: [props.initialBalance, suite.value.buyAndHold.finalBalance],
      type: 'scatter',
      mode: 'lines',
      name: t('strategies.benchmarks.buy_and_hold'),
      line: { color: '#f59e0b', width: 2, dash: 'dashdot' },
    })
  }

  traces.push({
    x: pts.map((p) => p.time),
    y: pts.map((p) => p.equity),
    type: 'scatter',
    mode: 'lines',
    name: t('strategies.benchmarks.strategy'),
    line: { color: '#10b981', width: 2.5 },
  })

  plotly.react(
    chartEl.value,
    traces,
    {
      plot_bgcolor: 'transparent',
      paper_bgcolor: 'transparent',
      margin: { t: 16, r: 16, b: 36, l: 58 },
      legend: { orientation: 'h', y: 1.12 },
    },
    { responsive: true, displayModeBar: false },
  )
}

onMounted(drawChart)
watch(() => [props.strategyEquityCurve, props.benchmarks, props.loading], drawChart)
onBeforeUnmount(() => {
  if (plotly && chartEl.value) plotly.purge(chartEl.value)
})
</script>
