<template>
  <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3" data-testid="deployment-parity-card">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
          {{ t('strategies.parity.title') }}
        </h4>
        <AppHelpTooltip v-bind="getTooltipProps('parity_drift')" @learn-more="openGlossary" />
      </div>
      <div class="flex items-center gap-2">
        <AppBadge v-if="parity" :variant="driftBadgeVariant" size="xs" data-testid="parity-status-badge">
          {{ driftBadgeLabel }}
        </AppBadge>
        <AppBadge v-if="parity && !parity.sufficientSample" variant="neutral" size="xs">
          {{ t('strategies.parity.insufficient_sample') }}
        </AppBadge>
        <AppButton
          size="xs"
          variant="subtle"
          data-testid="refresh-parity-btn"
          :loading="loading"
          @click="$emit('refresh')"
        >
          {{ parity ? t('strategies.parity.refresh_btn') : t('strategies.parity.load_btn') }}
        </AppButton>
      </div>
    </div>

    <div
      v-if="parity && parity.unpricedClosuresCount > 0"
      data-testid="parity-unpriced-closures-warning"
      class="rounded-lg border border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-100"
    >
      {{ t('strategies.parity.unpriced_closures_label') }}:
      <span class="font-mono font-semibold">{{ parity.unpricedClosuresCount }}</span>
      — {{ t('strategies.parity.unpriced_closures_hint') }}
    </div>

    <div v-if="parity" class="overflow-x-auto">
      <table class="min-w-full text-xs">
        <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
          <tr>
            <th class="py-2 text-left">{{ t('strategies.parity.metric') }}</th>
            <th class="py-2 text-right">{{ t('strategies.parity.baseline') }}</th>
            <th class="py-2 text-right">{{ t('strategies.parity.actual') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70 font-mono">
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.trades') }}</td>
            <td class="py-1.5 text-right">{{ parity.baseline ? parity.baseline.trades : '—' }}</td>
            <td class="py-1.5 text-right">{{ parity.actual ? parity.actual.trades : '—' }}</td>
          </tr>
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.win_rate') }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.baseline?.winRatePct, 2, '%', false) }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.actual?.winRatePct, 2, '%', hasZeroDemoTrades) }}</td>
          </tr>
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.avg_r') }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.baseline?.avgR, 2, 'R', false) }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.actual?.avgR, 2, 'R', hasZeroDemoTrades) }}</td>
          </tr>
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.avg_spread') }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.baseline?.avgSpreadPoints, 1, '', false) }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.actual?.avgSpreadPoints, 1, '', hasZeroDemoTrades) }}</td>
          </tr>
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.avg_slippage') }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.baseline?.avgSlippagePoints, 1, '', false) }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.actual?.avgSlippagePoints, 1, '', hasZeroDemoTrades) }}</td>
          </tr>
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.return_pct') }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.baseline?.returnPct, 2, '%', false) }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.actual?.returnPct, 2, '%', hasZeroDemoTrades) }}</td>
          </tr>
          <tr>
            <td class="py-1.5 font-sans text-zinc-700 dark:text-zinc-300">{{ t('strategies.parity.max_dd_pct') }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.baseline?.maxDrawdownPct, 2, '%', false) }}</td>
            <td class="py-1.5 text-right">{{ formatActualOrDash(parity.actual?.maxDrawdownPct, 2, '%', hasZeroDemoTrades) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import { formatNullableMetric } from '../composables/strategyView'
import type { ParityDriftReport } from '../types'

const props = withDefaults(defineProps<{
  parity: ParityDriftReport | null
  loading?: boolean
}>(), {
  loading: false,
})

defineEmits<{
  (e: 'refresh'): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()

const hasZeroDemoTrades = computed(() => !props.parity?.actual || props.parity.actual.trades === 0)

const formatActualOrDash = (
  val: number | null | undefined,
  digits: number,
  suffix: string,
  forceDash: boolean,
): string => {
  if (forceDash) return '—'
  return formatNullableMetric(val, digits, suffix)
}

const driftBadgeVariant = computed<'success' | 'warning' | 'danger'>(() => {
  if (props.parity?.status === 'high_drift') return 'danger'
  if (props.parity?.status === 'mild_drift') return 'warning'
  return 'success'
})

const driftBadgeLabel = computed(() => {
  if (props.parity?.status === 'high_drift') return t('strategies.parity.status_high_drift')
  if (props.parity?.status === 'mild_drift') return t('strategies.parity.status_mild_drift')
  return t('strategies.parity.status_in_sync')
})
</script>
