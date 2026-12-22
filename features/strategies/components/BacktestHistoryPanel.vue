<template>
  <div class="dub-card p-5 space-y-4" data-testid="backtest-history-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {{ t('strategies.history.title') }}
      </h3>
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-testid="history-filter-all"
          :class="[
            'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
            filterMode === 'all'
              ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
              : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500',
          ]"
          @click="filterMode = 'all'"
        >
          {{ t('strategies.history.filter_all') }} ({{ runs.length }})
        </button>
        <button
          type="button"
          data-testid="history-filter-favorites"
          :class="[
            'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
            filterMode === 'favorites'
              ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100'
              : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-amber-500',
          ]"
          @click="filterMode = 'favorites'"
        >
          {{ t('strategies.history.filter_favorites') }} ★ ({{ favoriteCount }})
        </button>
      </div>
    </div>

    <AppEmptyState
      v-if="runs.length === 0"
      :title="t('strategies.backtest.empty_title')"
      :description="t('strategies.backtest.empty_desc')"
    />
    <AppEmptyState
      v-else-if="filteredRuns.length === 0"
      data-testid="history-favorites-empty"
      :title="t('strategies.history.empty_favorites_title')"
      :description="t('strategies.history.empty_favorites_desc')"
    />
    <div v-else class="space-y-2.5">
      <div
        v-for="r in filteredRuns"
        :key="r.id"
        :data-testid="`history-run-${r.id}`"
        :class="[
          'rounded-xl border p-3.5 transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3',
          r.id === selectedRunId
            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30 hover:border-zinc-300 dark:hover:border-zinc-700',
        ]"
      >
        <div class="flex items-start gap-2.5 min-w-0">
          <button
            type="button"
            :data-testid="`toggle-favorite-${r.id}`"
            :aria-pressed="r.isFavorite"
            :aria-label="r.isFavorite ? t('strategies.history.unfavorite') : t('strategies.history.favorite')"
            class="mt-0.5 text-base leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
            :class="r.isFavorite ? 'text-amber-500 hover:text-amber-600' : 'text-zinc-400 hover:text-amber-500'"
            @click.stop="$emit('toggle-favorite', { runId: r.id, isFavorite: !r.isFavorite })"
          >
            {{ r.isFavorite ? '★' : '☆' }}
          </button>

          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="text-xs font-semibold text-zinc-900 dark:text-zinc-100"
                :data-testid="`history-strategy-label-${r.id}`"
              >
                {{ r.symbol }} · {{ r.timeframe }} · {{ resolveStrategyName(r) }}
              </span>
              <AppBadge
                :variant="validationModeVariant(r.validationMode)"
                size="xs"
                :data-testid="`history-validation-mode-${r.id}`"
              >
                {{ validationModeLabel(r.validationMode) }}
              </AppBadge>
              <span class="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                {{ t('strategies.history.data_range') }}: {{ formatRunDateRange(r) }}
              </span>
              <span
                :data-testid="`history-executed-at-${r.id}`"
                class="text-[11px] font-mono text-zinc-500 dark:text-zinc-400"
              >
                {{ t('strategies.history.executed_at') }}: {{ formatRunExecutionTime(r.completedAt ?? r.createdAt) }}
              </span>
              <AppBadge :variant="statusVariant(r.status)" size="xs">
                {{ r.status }}
              </AppBadge>
            </div>

            <div
              v-if="r.metrics"
              class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-600 dark:text-zinc-300 font-mono"
            >
              <span>{{ r.metrics.totalTrades }} {{ t('strategies.history.trades_label') }}</span>
              <span>{{ t('strategies.backtest.win_rate') }}: {{ r.metrics.winRatePct.toFixed(1) }}%</span>
              <span :class="r.metrics.netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'">
                {{ r.metrics.netProfit >= 0 ? '+' : '' }}{{ r.metrics.netProfit.toFixed(2) }}
              </span>
              <span :data-testid="`history-max-dd-${r.id}`">
                {{ t('strategies.history.max_dd_label') }}: {{ r.metrics.maxDrawdownPct.toFixed(2) }}%
              </span>
              <span>{{ t('strategies.cost.sharpe') }}: {{ r.metrics.sharpeRatio.toFixed(2) }}</span>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <AppButton
            v-if="r.status === 'completed'"
            size="xs"
            variant="primary"
            :data-testid="`deploy-demo-${r.id}`"
            @click="$emit('deploy-demo', r)"
          >
            {{ t('strategies.pipeline.deploy_to_demo') }}
          </AppButton>
          <AppButton
            size="xs"
            :variant="r.id === selectedRunId ? 'primary' : 'secondary'"
            :data-testid="`open-results-${r.id}`"
            @click="$emit('inspect-run', r.id)"
          >
            {{ t('strategies.history.open_results') }}
          </AppButton>
          <AppButton
            size="xs"
            variant="subtle"
            :data-testid="`restore-params-${r.id}`"
            @click="$emit('restore-run-params', r.id)"
          >
            {{ t('strategies.history.restore_params') }}
          </AppButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { formatRunExecutionTime, toDateOnly } from '../composables/strategyView'
import type { BacktestRunSummary, UserStrategy, ValidationMode } from '../types'

const props = withDefaults(defineProps<{
  runs: BacktestRunSummary[]
  strategies?: UserStrategy[]
  selectedRunId?: string | null
}>(), {
  strategies: () => [],
  selectedRunId: null,
})

defineEmits<{
  (e: 'inspect-run', runId: string): void
  (e: 'restore-run-params', runId: string): void
  (e: 'toggle-favorite', payload: { runId: string; isFavorite: boolean }): void
  (e: 'deploy-demo', run: BacktestRunSummary): void
}>()

const { t } = useI18n()
const filterMode = ref<'all' | 'favorites'>('all')

const favoriteCount = computed(() => props.runs.filter((r) => r.isFavorite).length)

const filteredRuns = computed(() => {
  const base =
    filterMode.value === 'favorites'
      ? props.runs.filter((r) => r.isFavorite)
      : props.runs
  return base.slice().sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)))
})

const strategyNameMap = computed(() => {
  const map = new Map<string, string>()
  for (const s of props.strategies) {
    map.set(s.id, s.name)
  }
  return map
})

const resolveStrategyName = (run: BacktestRunSummary): string =>
  strategyNameMap.value.get(run.strategyId) || run.templateKey || run.strategyKind || 'custom_dsl'

const validationModeLabel = (mode: ValidationMode | string | undefined): string => {
  if (mode === 'walk_forward') return t('strategies.history.mode_walk_forward')
  if (mode === 'is_oos_split' || mode === 'train_val_oos') return t('strategies.history.mode_is_oos')
  return t('strategies.history.mode_single')
}

const validationModeVariant = (mode: ValidationMode | string | undefined): 'success' | 'info' | 'neutral' => {
  if (mode === 'walk_forward') return 'success'
  if (mode === 'is_oos_split' || mode === 'train_val_oos') return 'info'
  return 'neutral'
}

const statusVariant = (status: string): 'success' | 'danger' | 'warning' | 'neutral' => {
  if (status === 'completed') return 'success'
  if (status === 'failed') return 'danger'
  if (status === 'running' || status === 'queued' || status === 'pending') return 'warning'
  return 'neutral'
}

const formatRunDateRange = (run: BacktestRunSummary): string => {
  const start = toDateOnly(run.startDate)
  const end = toDateOnly(run.endDate)
  if (start && end) return `${start} → ${end}`
  if (start) return `${start} →`
  if (end) return `→ ${end}`
  return t('strategies.history.all_dates')
}
</script>
