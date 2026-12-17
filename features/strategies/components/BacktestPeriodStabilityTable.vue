<template>
  <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3" data-testid="backtest-period-stability-table">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
        {{ t('strategies.stability.title') }}
      </h4>
      <div v-if="periodStability" class="flex flex-wrap items-center gap-1.5">
        <AppBadge variant="neutral" size="xs">
          {{ t('strategies.stability.overfit_ratio') }}: {{ formatNullableMetric(periodStability.overfittingRatio, 2) }}
        </AppBadge>
        <AppBadge
          :variant="(periodStability.deflatedSharpeRatio ?? 0) >= 0.5 ? 'success' : 'neutral'"
          size="xs"
        >
          {{ t('strategies.stability.dsr') }}: {{ formatNullableMetric(periodStability.deflatedSharpeRatio, 2) }}
        </AppBadge>
        <AppBadge variant="neutral" size="xs">
          {{ t('strategies.stability.effective_trials') }}: {{ periodStability.effectiveTrialsCount }}
        </AppBadge>
        <AppBadge v-if="periodStability.bootstrapCi95" variant="info" size="xs">
          {{ t('strategies.stability.bootstrap_ci') }}: [{{ periodStability.bootstrapCi95.returnPctLow.toFixed(1) }}%, {{ periodStability.bootstrapCi95.returnPctHigh.toFixed(1) }}%]
        </AppBadge>
      </div>
    </div>

    <div
      v-if="periodStability?.overfitWarning"
      role="alert"
      data-testid="overfit-warning-banner"
      class="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2"
    >
      <AlertTriangle class="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
      <span>{{ t('strategies.stability.overfit_warning') }}</span>
    </div>

    <AppSkeleton v-if="loading" height="h-32" />
    <AppEmptyState
      v-else-if="!periodStability || periodStability.periods.length === 0"
      :title="t('strategies.stability.empty_title')"
      :description="t('strategies.stability.empty_desc')"
    />
    <div v-else class="overflow-x-auto">
      <table class="min-w-full text-xs">
        <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
          <tr>
            <th class="py-2 text-left">{{ t('strategies.stability.period') }}</th>
            <th class="py-2 text-left">{{ t('strategies.stability.window') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.bars') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.return_pct') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.bh_pct') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.vs_bh_pp') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.sharpe') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.max_dd') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.trades') }}</th>
            <th class="py-2 text-right">{{ t('strategies.stability.exposure') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          <tr v-for="row in periodStability.periods" :key="row.label" data-testid="period-stability-row">
            <td class="py-2 font-semibold">{{ row.label }}</td>
            <td class="py-2 font-mono text-zinc-500">{{ toDateOnly(row.startUtc) }} → {{ toDateOnly(row.endUtc) }}</td>
            <td class="py-2 text-right font-mono">{{ row.barsCount }}</td>
            <td
              class="py-2 text-right font-mono"
              :class="row.returnPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
            >
              {{ row.returnPct >= 0 ? '+' : '' }}{{ row.returnPct.toFixed(2) }}%
            </td>
            <td class="py-2 text-right font-mono">{{ row.bhReturnPct.toFixed(2) }}%</td>
            <td
              class="py-2 text-right font-mono"
              :class="row.deltaVsBhPp >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
            >
              {{ row.deltaVsBhPp >= 0 ? '+' : '' }}{{ row.deltaVsBhPp.toFixed(2) }}
            </td>
            <td class="py-2 text-right font-mono">{{ row.sharpeRatio.toFixed(2) }}</td>
            <td class="py-2 text-right font-mono">{{ row.maxDrawdownPct.toFixed(2) }}%</td>
            <td class="py-2 text-right font-mono">{{ row.nTrades }}</td>
            <td class="py-2 text-right font-mono">{{ row.exposurePct.toFixed(1) }}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlertTriangle } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { formatNullableMetric, toDateOnly } from '../composables/strategyView'
import type { PeriodStabilityReport } from '../types'

withDefaults(defineProps<{
  periodStability: PeriodStabilityReport | null
  loading?: boolean
}>(), {
  loading: false,
})

const { t } = useI18n()
</script>
