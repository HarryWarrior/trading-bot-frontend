<template>
  <div class="dub-card p-5 space-y-4" data-testid="strategy-risk-guards-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Shield class="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
        <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.builder.risk_title') }}
        </h2>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-xs text-zinc-500 dark:text-zinc-400">
          {{ t('strategies.builder.conflict_policy_label') }}:
        </span>
        <AppBadge variant="neutral" size="xs">
          {{ t('strategies.builder.conflict_policy_skip') }}
        </AppBadge>
      </div>
    </div>

    <!-- Stop Loss / Take Profit / Sizing -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div class="space-y-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3">
        <div class="flex items-center gap-1.5">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.sl_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('sl_mode')" @learn-more="openGlossary" />
        </div>
        <select
          :value="riskConfig.slMode"
          class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
          @change="onSlModeChange(($event.target as HTMLSelectElement).value as RiskConfig['slMode'])"
        >
          <option value="atr_multiple">{{ t('strategies.rigor.sl_mode_atr') }}</option>
          <option value="pips">{{ t('strategies.rigor.sl_mode_pips') }}</option>
        </select>
        <AppInput
          v-if="riskConfig.slMode === 'atr_multiple'"
          :model-value="riskConfig.slAtrMult ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.sl_atr_mult')"
          @update:model-value="updateRisk({ slAtrMult: toNullableNumber($event) })"
        />
        <AppInput
          v-else
          :model-value="riskConfig.slPips ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.sl_pips')"
          @update:model-value="updateRisk({ slPips: toNullableNumber($event) })"
        />
      </div>

      <div class="space-y-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3">
        <div class="flex items-center gap-1.5">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.tp_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('target_rr')" @learn-more="openGlossary" />
        </div>
        <select
          :value="riskConfig.tpMode"
          class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
          @change="onTpModeChange(($event.target as HTMLSelectElement).value as RiskConfig['tpMode'])"
        >
          <option value="rr_multiple">{{ t('strategies.rigor.tp_mode_rr') }}</option>
          <option value="atr_multiple">{{ t('strategies.rigor.tp_mode_atr') }}</option>
          <option value="pips">{{ t('strategies.rigor.tp_mode_pips') }}</option>
        </select>
        <AppInput
          v-if="riskConfig.tpMode === 'rr_multiple'"
          :model-value="riskConfig.targetRr ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.target_rr')"
          @update:model-value="updateRisk({ targetRr: toNullableNumber($event) })"
        />
        <AppInput
          v-else-if="riskConfig.tpMode === 'atr_multiple'"
          :model-value="riskConfig.tpAtrMult ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.tp_atr_mult')"
          @update:model-value="updateRisk({ tpAtrMult: toNullableNumber($event) })"
        />
        <AppInput
          v-else
          :model-value="riskConfig.tpPips ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.tp_pips')"
          @update:model-value="updateRisk({ tpPips: toNullableNumber($event) })"
        />
      </div>

      <div class="space-y-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3">
        <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {{ t('strategies.rigor.sizing_mode') }}
        </label>
        <select
          :value="riskConfig.sizingMode"
          class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
          @change="onSizingModeChange(($event.target as HTMLSelectElement).value as RiskConfig['sizingMode'])"
        >
          <option value="fixed_lots">{{ t('strategies.rigor.sizing_fixed_lots') }}</option>
          <option value="risk_pct_equity">{{ t('strategies.rigor.sizing_risk_pct') }}</option>
          <option value="risk_usd_fixed">{{ t('strategies.rigor.sizing_risk_usd') }}</option>
        </select>
        <AppInput
          v-if="riskConfig.sizingMode === 'fixed_lots'"
          :model-value="riskConfig.fixedLots ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.fixed_lots')"
          @update:model-value="updateRisk({ fixedLots: toNullableNumber($event) })"
        />
        <AppInput
          v-else-if="riskConfig.sizingMode === 'risk_pct_equity'"
          :model-value="riskConfig.riskPct ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.risk_pct')"
          @update:model-value="updateRisk({ riskPct: toNullableNumber($event) })"
        />
        <AppInput
          v-else
          :model-value="riskConfig.riskUsd ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.risk_usd')"
          @update:model-value="updateRisk({ riskUsd: toNullableNumber($event) })"
        />
      </div>
    </div>

    <!-- Trade Management -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
      <div>
        <div class="flex items-center gap-1 mb-1">
          <span class="text-xs font-medium text-zinc-700 dark:text-zinc-300">{{ t('strategies.rigor.be_trigger_r') }}</span>
          <AppHelpTooltip v-bind="getTooltipProps('be_trigger_r')" @learn-more="openGlossary" />
        </div>
        <AppInput
          :model-value="riskConfig.beTriggerR ?? ''"
          type="number"
          step="any"
          size="sm"
          placeholder="1.0"
          @update:model-value="updateRisk({ beTriggerR: toNullableNumber($event) })"
        />
      </div>
      <AppInput
        :model-value="riskConfig.beOffsetPips"
        type="number"
        step="any"
        size="sm"
        :label="t('strategies.rigor.be_offset_pips')"
        @update:model-value="updateRisk({ beOffsetPips: Math.max(0, Number($event) || 0) })"
      />
      <div class="space-y-1">
        <div class="flex items-center gap-1">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.trail_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('trail_mode')" @learn-more="openGlossary" />
        </div>
        <select
          :value="riskConfig.trailMode"
          class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
          @change="onTrailModeChange(($event.target as HTMLSelectElement).value as RiskConfig['trailMode'])"
        >
          <option value="none">{{ t('strategies.rigor.trail_none') }}</option>
          <option value="atr">{{ t('strategies.rigor.trail_atr') }}</option>
          <option value="r_multiple">{{ t('strategies.rigor.trail_r_multiple') }}</option>
        </select>
      </div>
      <div v-if="riskConfig.trailMode !== 'none'">
        <AppInput
          v-if="riskConfig.trailMode === 'atr'"
          :model-value="riskConfig.trailAtrMult ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.trail_atr_mult')"
          @update:model-value="updateRisk({ trailAtrMult: toNullableNumber($event) })"
        />
        <AppInput
          v-else
          :model-value="riskConfig.trailRMult ?? ''"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.trail_r_mult')"
          @update:model-value="updateRisk({ trailRMult: toNullableNumber($event) })"
        />
      </div>
    </div>

    <!-- Execution Guards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
      <AppInput
        :model-value="executionGuards.sessionStartUtc ?? ''"
        type="number"
        step="1"
        size="sm"
        placeholder="0..23"
        :label="t('strategies.rigor.session_start_utc')"
        @update:model-value="updateGuards({ sessionStartUtc: toNullableHour($event) })"
      />
      <AppInput
        :model-value="executionGuards.sessionEndUtc ?? ''"
        type="number"
        step="1"
        size="sm"
        placeholder="0..23"
        :label="t('strategies.rigor.session_end_utc')"
        @update:model-value="updateGuards({ sessionEndUtc: toNullableHour($event) })"
      />
      <AppInput
        :model-value="executionGuards.maxSpreadPips ?? ''"
        type="number"
        step="any"
        size="sm"
        placeholder="2.5"
        :label="t('strategies.rigor.max_spread_pips')"
        @update:model-value="updateGuards({ maxSpreadPips: toNullableNumber($event) })"
      />
      <div class="space-y-1">
        <div class="flex items-center justify-between gap-1">
          <div class="flex items-center gap-1">
            <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {{ t('strategies.rigor.max_spread_to_sl_ratio') }}
            </label>
            <AppHelpTooltip v-bind="getTooltipProps('max_spread_to_sl_ratio')" @learn-more="openGlossary" />
          </div>
          <span class="text-[11px] font-mono text-zinc-500">{{ executionGuards.maxSpreadToSlRatio.toFixed(2) }}</span>
        </div>
        <input
          :value="executionGuards.maxSpreadToSlRatio"
          type="number"
          min="0.01"
          max="0.25"
          step="0.01"
          class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
          @input="onSpreadRatioInput(($event.target as HTMLInputElement).value)"
        />
        <AppBadge
          v-if="executionGuards.maxSpreadToSlRatio > 0.15"
          variant="warning"
          size="xs"
          data-testid="builder-spread-ratio-warning"
        >
          {{ t('strategies.rigor.spread_ratio_warning') }}
        </AppBadge>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Shield } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { ExecutionGuards, RiskConfig } from '../types'

const props = withDefaults(defineProps<{
  riskConfig: RiskConfig
  executionGuards: ExecutionGuards
  conflictPolicy?: 'skip'
}>(), {
  conflictPolicy: 'skip',
})

const emit = defineEmits<{
  (e: 'update:riskConfig', value: RiskConfig): void
  (e: 'update:executionGuards', value: ExecutionGuards): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()

const clampNumber = (val: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, val))

const toNullableNumber = (raw: string): number | null => {
  const trimmed = String(raw).trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

const toNullableHour = (raw: string): number | null => {
  const num = toNullableNumber(raw)
  if (num === null) return null
  return Math.round(clampNumber(num, 0, 23))
}

const updateRisk = (patch: Partial<RiskConfig>) => {
  emit('update:riskConfig', { ...props.riskConfig, ...patch })
}

const updateGuards = (patch: Partial<ExecutionGuards>) => {
  emit('update:executionGuards', { ...props.executionGuards, ...patch })
}

const onSlModeChange = (mode: RiskConfig['slMode']) => {
  updateRisk({
    slMode: mode,
    slAtrMult: mode === 'atr_multiple' ? (props.riskConfig.slAtrMult ?? 1.5) : null,
    slPips: mode === 'pips' ? (props.riskConfig.slPips ?? 20) : null,
  })
}

const onTpModeChange = (mode: RiskConfig['tpMode']) => {
  updateRisk({
    tpMode: mode,
    targetRr: mode === 'rr_multiple' ? (props.riskConfig.targetRr ?? 2.0) : null,
    tpAtrMult: mode === 'atr_multiple' ? (props.riskConfig.tpAtrMult ?? 3.0) : null,
    tpPips: mode === 'pips' ? (props.riskConfig.tpPips ?? 40) : null,
  })
}

const onSizingModeChange = (mode: RiskConfig['sizingMode']) => {
  updateRisk({
    sizingMode: mode,
    fixedLots: mode === 'fixed_lots' ? (props.riskConfig.fixedLots ?? 0.1) : null,
    riskPct: mode === 'risk_pct_equity' ? (props.riskConfig.riskPct ?? 1.0) : null,
    riskUsd: mode === 'risk_usd_fixed' ? (props.riskConfig.riskUsd ?? 50) : null,
  })
}

const onTrailModeChange = (mode: RiskConfig['trailMode']) => {
  updateRisk({
    trailMode: mode,
    trailAtrMult: mode === 'atr' ? (props.riskConfig.trailAtrMult ?? 1.5) : null,
    trailRMult: mode === 'r_multiple' ? (props.riskConfig.trailRMult ?? 1.0) : null,
  })
}

const onSpreadRatioInput = (raw: string) => {
  const num = Number(raw)
  const bounded = Number.isFinite(num) ? clampNumber(num, 0.01, 0.25) : 0.15
  updateGuards({ maxSpreadToSlRatio: bounded })
}
</script>
