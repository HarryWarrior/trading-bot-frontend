<template>
  <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3" data-testid="backtest-cost-sensitivity-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
        {{ t('strategies.cost.title') }}
      </h4>
      <div v-if="report" class="flex flex-wrap items-center gap-1.5">
        <AppBadge variant="neutral" size="xs">
          {{ t('strategies.cost.drag_at_1x') }}: {{ report.costDragPpAt1x.toFixed(2) }} pp
        </AppBadge>
        <AppBadge
          :variant="report.breakevenFrictionMultiplier !== null && report.breakevenFrictionMultiplier >= 1.5 ? 'success' : 'warning'"
          size="xs"
          data-testid="breakeven-multiplier-badge"
        >
          {{ t('strategies.cost.breakeven_mult') }}: {{ formatNullableMetric(report.breakevenFrictionMultiplier, 2, 'x') }}
        </AppBadge>
      </div>
    </div>

    <AppSkeleton v-if="loading" height="h-32" />
    <AppEmptyState
      v-else-if="!report || report.points.length === 0"
      :title="t('strategies.cost.empty_title')"
      :description="t('strategies.cost.empty_desc')"
    />
    <div v-else class="overflow-x-auto">
      <table class="min-w-full text-xs">
        <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
          <tr>
            <th class="py-2 text-left">{{ t('strategies.cost.multiplier') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.comm_bps') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.spread_pips') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.return_pct') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.net_pnl') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.sharpe') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.drag_pp') }}</th>
            <th class="py-2 text-right">{{ t('strategies.cost.trades') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          <tr v-for="pt in report.points" :key="pt.multiplier" data-testid="cost-sensitivity-row">
            <td class="py-2 font-mono font-semibold">{{ pt.multiplier.toFixed(1) }}x</td>
            <td class="py-2 text-right font-mono">{{ pt.effectiveCommissionBps.toFixed(2) }}</td>
            <td class="py-2 text-right font-mono">{{ pt.effectiveSpreadPips.toFixed(2) }}</td>
            <td
              class="py-2 text-right font-mono"
              :class="pt.returnPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
            >
              {{ pt.returnPct >= 0 ? '+' : '' }}{{ pt.returnPct.toFixed(2) }}%
            </td>
            <td class="py-2 text-right font-mono">{{ pt.netPnlUsd.toFixed(2) }}</td>
            <td class="py-2 text-right font-mono">{{ pt.sharpeRatio.toFixed(2) }}</td>
            <td class="py-2 text-right font-mono">{{ pt.costDragPp.toFixed(2) }}</td>
            <td class="py-2 text-right font-mono">{{ pt.nTrades }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { formatNullableMetric } from '../composables/strategyView'
import type { RunCostSensitivity } from '../types'

const props = withDefaults(defineProps<{
  costSensitivity: RunCostSensitivity | null
  loading?: boolean
}>(), {
  loading: false,
})

const { t } = useI18n()
const report = computed(() => props.costSensitivity?.costSensitivity ?? null)
</script>
