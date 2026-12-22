<template>
  <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3" data-testid="deployment-positions-table">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
        {{ t('strategies.execution.positions_title') }}
      </h4>
      <span class="text-xs font-mono text-zinc-500">{{ rows.length }}</span>
    </div>

    <AppEmptyState
      v-if="rows.length === 0"
      :title="t('strategies.execution.positions_empty_title')"
      :description="t('strategies.execution.positions_empty_desc')"
    />

    <div v-else class="overflow-x-auto">
      <table class="min-w-full text-xs">
        <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
          <tr>
            <th class="py-2 text-left">{{ t('strategies.execution.pos_ticket') }}</th>
            <th class="py-2 text-left">{{ t('strategies.execution.pos_symbol') }}</th>
            <th class="py-2 text-left">{{ t('strategies.execution.pos_side') }}</th>
            <th class="py-2 text-right">{{ t('strategies.execution.pos_lots') }}</th>
            <th class="py-2 text-right">{{ t('strategies.execution.pos_entry') }}</th>
            <th class="py-2 text-right">{{ t('strategies.execution.pos_initial_sl') }}</th>
            <th class="py-2 text-right">{{ t('strategies.execution.pos_current_sl_tp') }}</th>
            <th class="py-2 text-right">{{ t('strategies.execution.pos_unrealized_pnl') }}</th>
            <th class="py-2 text-left pl-3">{{ t('strategies.execution.pos_protection') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          <tr v-for="pos in rows" :key="pos.positionTicket">
            <td class="py-2 font-mono">#{{ pos.positionTicket }}</td>
            <td class="py-2 font-semibold">{{ pos.symbol }}</td>
            <td class="py-2">
              <AppBadge :variant="pos.side === 'BUY' ? 'success' : 'danger'" size="xs">{{ pos.side }}</AppBadge>
            </td>
            <td class="py-2 text-right font-mono">{{ formatNullableMetric(pos.volumeLots, 2) }}</td>
            <td class="py-2 text-right font-mono">{{ formatNullableMetric(pos.entryPrice, 5) }}</td>
            <td class="py-2 text-right font-mono">{{ formatNullableMetric(pos.initialSl, 5) }}</td>
            <td class="py-2 text-right font-mono">
              {{ formatNullableMetric(pos.currentSl, 5) }} / {{ formatNullableMetric(pos.currentTp, 5) }}
            </td>
            <td
              class="py-2 text-right font-mono font-semibold"
              :class="(pos.unrealizedPnlUsd ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
            >
              {{ formatSignedUsd(pos.unrealizedPnlUsd) }}
            </td>
            <td class="py-2 pl-3">
              <div class="flex flex-wrap items-center gap-1">
                <AppBadge v-if="pos.beTriggered" variant="success" size="xs">
                  {{ t('strategies.execution.badge_be_active') }}
                </AppBadge>
                <AppBadge v-else-if="riskConfig?.beTriggerR !== null && riskConfig?.beTriggerR !== undefined" variant="neutral" size="xs">
                  {{ t('strategies.execution.badge_be_armed') }} ({{ riskConfig.beTriggerR }}R)
                </AppBadge>
                <AppBadge v-if="riskConfig?.trailMode === 'atr'" variant="info" size="xs">
                  {{ t('strategies.execution.badge_atr_trail') }}
                  <span v-if="riskConfig.trailAtrMult !== null"> ({{ riskConfig.trailAtrMult }}x)</span>
                </AppBadge>
                <AppBadge v-else-if="riskConfig?.trailMode === 'r_multiple'" variant="info" size="xs">
                  {{ t('strategies.execution.badge_r_trail') }}
                  <span v-if="riskConfig.trailRMult !== null"> ({{ riskConfig.trailRMult }}R)</span>
                </AppBadge>
                <AppBadge
                  v-if="!pos.beTriggered && (!riskConfig || (riskConfig.beTriggerR === null && riskConfig.trailMode === 'none'))"
                  variant="neutral"
                  size="xs"
                >
                  {{ t('strategies.execution.badge_static_sl') }}
                </AppBadge>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { formatNullableMetric, formatSignedUsd } from '../composables/strategyView'
import type { Deployment } from '../types'

const props = defineProps<{
  deployment: Deployment
}>()

const { t } = useI18n()
const riskConfig = computed(() => props.deployment.riskConfig ?? null)

interface PositionRow {
  positionTicket: number
  symbol: string
  side: string
  volumeLots: number | null
  entryPrice: number
  initialSl: number | null
  currentSl: number | null
  currentTp: number | null
  unrealizedPnlUsd: number | null
  beTriggered: boolean
}

const rows = computed<PositionRow[]>(() => {
  const states = props.deployment.positionStates ?? []
  const openMap = new Map(props.deployment.openPositions.map((p) => [p.positionTicket, p]))
  if (states.length > 0) {
    return states.map((s) => {
      const open = openMap.get(s.positionTicket)
      return {
        positionTicket: s.positionTicket,
        symbol: s.symbol,
        side: s.side,
        volumeLots: s.volumeLots ?? open?.volumeLots ?? null,
        entryPrice: s.entryPrice,
        initialSl: s.initialSl,
        currentSl: s.currentSl,
        currentTp: s.currentTp,
        unrealizedPnlUsd: s.unrealizedPnlUsd ?? null,
        beTriggered: s.beTriggered,
      }
    })
  }
  return props.deployment.openPositions.map((p) => ({
    positionTicket: p.positionTicket,
    symbol: p.symbol,
    side: p.side,
    volumeLots: p.volumeLots,
    entryPrice: p.entryPrice,
    initialSl: p.sl,
    currentSl: p.sl,
    currentTp: p.tp,
    unrealizedPnlUsd: null,
    beTriggered: false,
  }))
})
</script>
