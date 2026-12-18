<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      :aria-label="t('strategies.inspector.title')"
      data-testid="trade-inspector-drawer"
      @click.self="$emit('close')"
    >
      <div class="w-full max-w-4xl h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        <!-- Drawer Header -->
        <header class="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {{ t('strategies.inspector.title') }}
            </h3>
            <AppBadge v-if="activeTradeNumber !== null" variant="primary" size="xs">
              #{{ activeTradeNumber }}
            </AppBadge>
            <AppBadge v-if="context?.trade" :variant="context.trade.netPnl >= 0 ? 'success' : 'danger'" size="xs">
              {{ context.trade.symbol }} · {{ context.trade.side }} · {{ context.trade.exitReason }}
            </AppBadge>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <AppButton
              variant="secondary"
              size="xs"
              data-testid="inspector-context-toggle"
              @click="$emit('toggle-context')"
            >
              {{ expandedContext ? t('strategies.inspector.standard_context') : t('strategies.inspector.more_context') }}
            </AppButton>

            <AppButton
              variant="secondary"
              size="xs"
              data-testid="inspector-prev-btn"
              :disabled="!canPrev"
              @click="stepTrade(-1)"
            >
              <template #startIcon><ChevronLeft class="w-3.5 h-3.5" aria-hidden="true" /></template>
              {{ t('strategies.inspector.prev_trade') }}
            </AppButton>

            <AppButton
              variant="secondary"
              size="xs"
              data-testid="inspector-next-btn"
              :disabled="!canNext"
              @click="stepTrade(1)"
            >
              {{ t('strategies.inspector.next_trade') }}
              <template #endIcon><ChevronRight class="w-3.5 h-3.5" aria-hidden="true" /></template>
            </AppButton>

            <button
              type="button"
              class="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              :aria-label="t('actions.close')"
              data-testid="inspector-close-btn"
              @click="$emit('close')"
            >
              <X class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <!-- Representative Quick-Pick Pills -->
        <div
          v-if="representativePicks"
          class="px-5 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-wrap items-center gap-2 shrink-0"
          data-testid="representative-picks-bar"
        >
          <button
            type="button"
            data-testid="pick-winning-tp"
            :disabled="representativePicks.winningTp === null"
            :class="[
              'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
              activeTradeNumber === representativePicks.winningTp && representativePicks.winningTp !== null
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed',
            ]"
            @click="representativePicks.winningTp !== null && $emit('select-trade', representativePicks.winningTp)"
          >
            {{ t('strategies.inspector.pick_winning_tp') }}
            <span v-if="representativePicks.winningTp !== null" class="font-mono">#{{ representativePicks.winningTp }}</span>
          </button>

          <button
            type="button"
            data-testid="pick-losing-sl"
            :disabled="representativePicks.losingSl === null"
            :class="[
              'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
              activeTradeNumber === representativePicks.losingSl && representativePicks.losingSl !== null
                ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-rose-500 disabled:opacity-40 disabled:cursor-not-allowed',
            ]"
            @click="representativePicks.losingSl !== null && $emit('select-trade', representativePicks.losingSl)"
          >
            {{ t('strategies.inspector.pick_losing_sl') }}
            <span v-if="representativePicks.losingSl !== null" class="font-mono">#{{ representativePicks.losingSl }}</span>
          </button>

          <button
            type="button"
            data-testid="pick-signal-close"
            :disabled="representativePicks.signalClose === null"
            :class="[
              'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
              activeTradeNumber === representativePicks.signalClose && representativePicks.signalClose !== null
                ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-sky-500 disabled:opacity-40 disabled:cursor-not-allowed',
            ]"
            @click="representativePicks.signalClose !== null && $emit('select-trade', representativePicks.signalClose)"
          >
            {{ t('strategies.inspector.pick_signal_close') }}
            <span v-if="representativePicks.signalClose !== null" class="font-mono">#{{ representativePicks.signalClose }}</span>
          </button>
        </div>

        <!-- Drawer Body -->
        <div class="flex-1 overflow-y-auto p-5 space-y-4">
          <div
            v-if="context?.windowTruncated"
            role="status"
            data-testid="window-truncated-banner"
            class="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2"
          >
            <div class="flex items-center gap-2">
              <Info class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>{{ t('strategies.inspector.truncated_notice') }}</span>
            </div>
            <AppBadge variant="warning" size="xs">
              {{ context.anchorGapBars }} {{ t('strategies.inspector.bars_omitted') }}
            </AppBadge>
          </div>

          <AppSkeleton v-if="loading" height="h-80" data-testid="inspector-skeleton" />

          <AppErrorBanner
            v-else-if="error"
            data-testid="inspector-error-banner"
            :message="error.message"
            :code="error.code"
            :status="error.status"
            :request-id="error.requestId"
            retryable
            @retry="$emit('retry')"
          />

          <AppEmptyState
            v-else-if="!context || context.bars.length === 0"
            data-testid="inspector-empty-state"
            :title="t('strategies.inspector.empty_title')"
            :description="t('strategies.inspector.empty_desc')"
          />

          <template v-else>
            <!-- Trade Metrics Strip -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3">
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.entry') }}</span>
                <p class="font-mono font-semibold">{{ context.trade.entryPrice.toFixed(5) }}</p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.exit') }}</span>
                <p class="font-mono font-semibold">{{ context.trade.exitPrice.toFixed(5) }}</p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.initial_sl') }} / {{ t('strategies.inspector.final_sl') }}</span>
                <p class="font-mono font-semibold">
                  {{ formatPrice(context.trade.initialSl ?? context.trade.slPrice) }} / {{ formatPrice(context.trade.finalSl) }}
                </p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.tp') }}</span>
                <p class="font-mono font-semibold">{{ formatPrice(context.trade.tpPrice) }}</p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.r_multiple') }}</span>
                <p class="font-mono font-semibold">{{ formatNullableMetric(context.trade.rMultiple, 2, 'R') }}</p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.backtest.net_profit') }}</span>
                <p
                  class="font-mono font-semibold"
                  :class="context.trade.netPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
                >
                  {{ context.trade.netPnl >= 0 ? '+' : '' }}{{ context.trade.netPnl.toFixed(2) }}
                </p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.swap') }}</span>
                <p class="font-mono font-semibold">{{ context.trade.swapUsd.toFixed(2) }}</p>
              </div>
              <div>
                <span class="text-zinc-500">{{ t('strategies.inspector.be_triggered') }}</span>
                <p class="font-mono font-semibold">{{ context.trade.beTriggeredAt ? toDateTimeShort(context.trade.beTriggeredAt) : '—' }}</p>
              </div>
            </div>

            <!-- Lightweight Charts v5 Candlestick Container -->
            <div
              ref="chartContainer"
              class="w-full h-96 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden"
              data-testid="inspector-chart-container"
            />
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ColorType, CandlestickSeries, CrosshairMode, createChart, createSeriesMarkers } from 'lightweight-charts'
import type { IChartApi, SeriesMarker, UTCTimestamp } from 'lightweight-charts'
import { ChevronLeft, ChevronRight, Info, X } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { formatNullableMetric } from '../composables/strategyView'
import type {
  BacktestTrade,
  RepresentativePicks,
  StoreErrorInfo,
  TradeChartContext,
} from '../types'

const props = withDefaults(defineProps<{
  open: boolean
  trades: BacktestTrade[]
  activeTradeNumber: number | null
  representativePicks?: RepresentativePicks | null
  context: TradeChartContext | null
  loading: boolean
  error: StoreErrorInfo | null
  expandedContext?: boolean
}>(), {
  representativePicks: null,
  expandedContext: false,
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select-trade', tradeNumber: number): void
  (e: 'toggle-context'): void
  (e: 'retry'): void
}>()

const { t } = useI18n()
const chartContainer = ref<HTMLElement | null>(null)
let chart: IChartApi | null = null

const currentIndex = computed(() => {
  if (props.activeTradeNumber === null) return -1
  return props.trades.findIndex((tr) => tr.tradeNumber === props.activeTradeNumber)
})

const canPrev = computed(() => currentIndex.value > 0)
const canNext = computed(() => currentIndex.value >= 0 && currentIndex.value < props.trades.length - 1)

const stepTrade = (delta: -1 | 1) => {
  const nextIdx = currentIndex.value + delta
  if (nextIdx >= 0 && nextIdx < props.trades.length) {
    emit('select-trade', props.trades[nextIdx].tradeNumber)
  }
}

const formatPrice = (val: number | null | undefined): string =>
  val === null || val === undefined || !Number.isFinite(val) ? '—' : val.toFixed(5)

const toDateTimeShort = (iso: string): string => iso.replace('T', ' ').slice(0, 16)

const toUnixSec = (iso: string): number => Math.floor(new Date(iso).getTime() / 1000)

const destroyChart = () => {
  if (chart) {
    chart.remove()
    chart = null
  }
}

const renderChart = async () => {
  destroyChart()
  await nextTick()
  const ctx = props.context
  if (!props.open || !chartContainer.value || !ctx || ctx.bars.length === 0) return

  const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  const created = markRaw(
    createChart(chartContainer.value, {
      layout: {
        background: { type: ColorType.Solid, color: dark ? '#09090b' : '#ffffff' },
        textColor: dark ? '#a1a1aa' : '#52525b',
      },
      grid: {
        vertLines: { color: 'rgba(113,113,122,0.18)' },
        horzLines: { color: 'rgba(113,113,122,0.18)' },
      },
      width: chartContainer.value.clientWidth || 640,
      height: 384,
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: { timeVisible: true, secondsVisible: false },
    }),
  )
  chart = created

  const series = created.addSeries(CandlestickSeries, {
    upColor: '#10b981',
    downColor: '#ef4444',
    borderVisible: false,
    wickUpColor: '#10b981',
    wickDownColor: '#ef4444',
  })

  const candleData = ctx.bars
    .map((b) => ({
      time: toUnixSec(b.time) as UTCTimestamp,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close,
    }))
    .filter((b) => Number.isFinite(b.time))

  if (candleData.length === 0) return
  series.setData(candleData)

  const tr = ctx.trade
  series.createPriceLine({
    price: tr.entryPrice,
    color: '#fbbf24',
    lineWidth: 2,
    lineStyle: 0,
    axisLabelVisible: true,
    title: 'ENTRY',
  })

  const initialSl = tr.initialSl ?? tr.slPrice
  if (initialSl !== null) {
    series.createPriceLine({
      price: initialSl,
      color: '#ef4444',
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'INITIAL SL',
    })
  }
  if (tr.finalSl !== null && tr.finalSl !== initialSl) {
    series.createPriceLine({
      price: tr.finalSl,
      color: '#f97316',
      lineWidth: 2,
      lineStyle: 3,
      axisLabelVisible: true,
      title: 'FINAL SL',
    })
  }
  if (tr.tpPrice !== null) {
    series.createPriceLine({
      price: tr.tpPrice,
      color: '#10b981',
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'TP',
    })
  }

  const buy = tr.side.toLowerCase() === 'buy'
  const win = tr.netPnl >= 0
  const markers: SeriesMarker<UTCTimestamp>[] = []

  const entryBar = candleData[ctx.entryBarIndex] ?? candleData[0]
  const exitBar = candleData[ctx.exitBarIndex] ?? candleData[candleData.length - 1]
  if (entryBar) {
    markers.push({
      time: entryBar.time,
      position: buy ? 'belowBar' : 'aboveBar',
      color: '#fbbf24',
      shape: buy ? 'arrowUp' : 'arrowDown',
      text: 'ENTRY',
    })
  }

  if (tr.beTriggeredAt) {
    const beTs = toUnixSec(tr.beTriggeredAt)
    const beBar = candleData.find((c) => c.time >= beTs) ?? entryBar
    if (beBar) {
      markers.push({
        time: beBar.time,
        position: 'inBar',
        color: '#38bdf8',
        shape: 'circle',
        text: 'BE',
      })
    }
  }

  if (exitBar) {
    markers.push({
      time: exitBar.time,
      position: buy ? 'aboveBar' : 'belowBar',
      color: win ? '#10b981' : '#ef4444',
      shape: buy ? 'arrowDown' : 'arrowUp',
      text: tr.exitReason || 'EXIT',
    })
  }

  markers.sort((a, b) => Number(a.time) - Number(b.time))
  createSeriesMarkers(series, markers)
  created.timeScale().fitContent()
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open) {
    emit('close')
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeydown)
  }
  void renderChart()
})

watch(() => [props.open, props.context, props.loading], () => {
  if (!props.open || props.loading || !props.context) {
    destroyChart()
    return
  }
  void renderChart()
})

onBeforeUnmount(() => {
  destroyChart()
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>
