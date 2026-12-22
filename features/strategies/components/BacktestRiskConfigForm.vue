<template>
  <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-4 space-y-4" data-testid="backtest-risk-config-form">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <SlidersHorizontal class="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
        <h3 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
          {{ t('strategies.rigor.title') }}
        </h3>
      </div>
      <AppBadge v-if="presetName" variant="info" size="xs" data-testid="preset-applied-badge">
        {{ t('strategies.rigor.preset_applied') }}: {{ presetName }}
      </AppBadge>
    </div>

    <!-- Risk & Sizing Row -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div class="space-y-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950/40 p-3">
        <div class="flex items-center gap-1.5">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.sl_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('sl_mode')" @learn-more="openGlossary" />
        </div>
        <select
          :value="riskConfig.slMode"
          data-testid="risk-sl-mode"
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

      <div class="space-y-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950/40 p-3">
        <div class="flex items-center gap-1.5">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.tp_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('target_rr')" @learn-more="openGlossary" />
        </div>
        <select
          :value="riskConfig.tpMode"
          data-testid="risk-tp-mode"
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

      <div class="space-y-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950/40 p-3">
        <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {{ t('strategies.rigor.sizing_mode') }}
        </label>
        <select
          :value="riskConfig.sizingMode"
          data-testid="risk-sizing-mode"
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

    <!-- Trade Management & Execution Guards -->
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
      <div>
        <AppInput
          :model-value="riskConfig.beOffsetPips"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.be_offset_pips')"
          @update:model-value="updateRisk({ beOffsetPips: Math.max(0, Number($event) || 0) })"
        />
      </div>
      <div class="space-y-1">
        <div class="flex items-center gap-1">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.trail_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('trail_mode')" @learn-more="openGlossary" />
        </div>
        <select
          :value="riskConfig.trailMode"
          data-testid="risk-trail-mode"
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

    <!-- Session & Spread Guards -->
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
          data-testid="spread-sl-ratio-input"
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
          data-testid="spread-ratio-warning"
        >
          {{ t('strategies.rigor.spread_ratio_warning') }}
        </AppBadge>
      </div>
    </div>

    <!-- Validation & Benchmarks -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
      <div class="space-y-1">
        <div class="flex items-center gap-1">
          <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.rigor.validation_mode') }}
          </label>
          <AppHelpTooltip v-bind="getTooltipProps('is_oos_split')" @learn-more="openGlossary" />
        </div>
        <select
          :value="validationConfig.validationMode"
          data-testid="validation-mode-select"
          class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
          @change="updateValidation({ validationMode: ($event.target as HTMLSelectElement).value as ValidationConfig['validationMode'] })"
        >
          <option value="single">{{ t('strategies.rigor.val_single') }}</option>
          <option value="is_oos_split">{{ t('strategies.rigor.val_is_oos') }}</option>
          <option value="train_val_test">{{ t('strategies.rigor.val_train_val_test') }}</option>
          <option value="walk_forward">{{ t('strategies.rigor.val_walk_forward') }}</option>
        </select>
      </div>

      <div v-if="validationConfig.validationMode === 'is_oos_split' || validationConfig.validationMode === 'train_val_test'">
        <AppInput
          :model-value="validationConfig.oosRatio"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.oos_ratio')"
          @update:model-value="updateValidation({ oosRatio: clampNumber(Number($event) || 0.3, 0.1, 0.5) })"
        />
      </div>

      <div v-if="validationConfig.validationMode === 'train_val_test'">
        <AppInput
          :model-value="validationConfig.valRatio"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.rigor.val_ratio')"
          @update:model-value="updateValidation({ valRatio: clampNumber(Number($event) || 0.15, 0.05, 0.4) })"
        />
      </div>

      <div v-if="validationConfig.validationMode === 'walk_forward'">
        <AppInput
          :model-value="validationConfig.walkForwardFolds"
          type="number"
          step="1"
          size="sm"
          :label="t('strategies.rigor.walk_forward_folds')"
          @update:model-value="updateValidation({ walkForwardFolds: Math.round(clampNumber(Number($event) || 4, 2, 12)) })"
        />
      </div>

      <div>
        <div class="flex items-center gap-1 mb-1">
          <span class="text-xs font-medium text-zinc-700 dark:text-zinc-300">{{ t('strategies.rigor.embargo_bars') }}</span>
          <AppHelpTooltip v-bind="getTooltipProps('embargo_bars')" @learn-more="openGlossary" />
        </div>
        <AppInput
          :model-value="validationConfig.embargoBars"
          type="number"
          step="1"
          size="sm"
          @update:model-value="updateValidation({ embargoBars: Math.max(0, Math.round(Number($event) || 0)) })"
        />
      </div>

      <div class="space-y-1">
        <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {{ t('strategies.rigor.missing_fill_policy') }}
        </label>
        <select
          :value="validationConfig.missingFillPolicy"
          class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
          @change="updateValidation({ missingFillPolicy: ($event.target as HTMLSelectElement).value as ValidationConfig['missingFillPolicy'] })"
        >
          <option value="none">{{ t('strategies.rigor.fill_none') }}</option>
          <option value="ffill">{{ t('strategies.rigor.fill_ffill') }}</option>
        </select>
      </div>

      <AppInput
        :model-value="validationConfig.benchmarkConfig.randomTrials"
        type="number"
        step="1"
        size="sm"
        :label="t('strategies.rigor.random_trials')"
        @update:model-value="updateValidation({
          benchmarkConfig: {
            ...validationConfig.benchmarkConfig,
            randomTrials: Math.round(clampNumber(Number($event) || 200, 50, 500)),
          },
        })"
      />

      <AppInput
        :model-value="validationConfig.costSweepMultipliers.join(', ')"
        type="text"
        size="sm"
        :label="t('strategies.rigor.cost_sweep_multipliers')"
        @update:model-value="onCostSweepInput"
      />
    </div>

    <!-- Optional SymbolSpec Overrides -->
    <details class="pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
      <summary class="text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer">
        {{ t('strategies.rigor.symbol_spec_toggle') }}
      </summary>
      <div class="mt-3 grid grid-cols-2 md:grid-cols-6 gap-2.5">
        <AppInput
          :model-value="symbolSpec?.pipSize ?? ''"
          type="number"
          step="any"
          size="sm"
          placeholder="0.0001"
          :label="t('strategies.rigor.pip_size')"
          @update:model-value="updateSymbolSpec({ pipSize: toNullableNumber($event) })"
        />
        <AppInput
          :model-value="symbolSpec?.lotStep ?? ''"
          type="number"
          step="any"
          size="sm"
          placeholder="0.01"
          :label="t('strategies.rigor.lot_step')"
          @update:model-value="updateSymbolSpec({ lotStep: toNullableNumber($event) })"
        />
        <AppInput
          :model-value="symbolSpec?.minLot ?? ''"
          type="number"
          step="any"
          size="sm"
          placeholder="0.01"
          :label="t('strategies.rigor.min_lot')"
          @update:model-value="updateSymbolSpec({ minLot: toNullableNumber($event) })"
        />
        <AppInput
          :model-value="symbolSpec?.swapLongPerLotNight ?? ''"
          type="number"
          step="any"
          size="sm"
          placeholder="-4.5"
          :label="t('strategies.rigor.swap_long')"
          @update:model-value="updateSymbolSpec({ swapLongPerLotNight: toNullableNumber($event) })"
        />
        <AppInput
          :model-value="symbolSpec?.swapShortPerLotNight ?? ''"
          type="number"
          step="any"
          size="sm"
          placeholder="1.2"
          :label="t('strategies.rigor.swap_short')"
          @update:model-value="updateSymbolSpec({ swapShortPerLotNight: toNullableNumber($event) })"
        />
        <AppInput
          :model-value="symbolSpec?.rolloverHourUtc ?? 21"
          type="number"
          step="1"
          size="sm"
          :label="t('strategies.rigor.rollover_hour')"
          @update:model-value="updateSymbolSpec({ rolloverHourUtc: Math.round(clampNumber(Number($event) || 21, 0, 23)) })"
        />
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { SlidersHorizontal } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type {
  ExecutionGuards,
  RiskConfig,
  SymbolSpecOverride,
  ValidationConfig,
} from '../types'

const props = withDefaults(defineProps<{
  riskConfig: RiskConfig
  executionGuards: ExecutionGuards
  validationConfig: ValidationConfig
  symbolSpec?: SymbolSpecOverride | null
  presetName?: string | null
}>(), {
  symbolSpec: null,
  presetName: null,
})

const emit = defineEmits<{
  (e: 'update:riskConfig', value: RiskConfig): void
  (e: 'update:executionGuards', value: ExecutionGuards): void
  (e: 'update:validationConfig', value: ValidationConfig): void
  (e: 'update:symbolSpec', value: SymbolSpecOverride | null): void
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

const updateGuards = (patch: Partial<ExecutionGuards>) => {
  emit('update:executionGuards', { ...props.executionGuards, ...patch })
}

const onSpreadRatioInput = (raw: string) => {
  const num = Number(raw)
  const bounded = Number.isFinite(num) ? clampNumber(num, 0.01, 0.25) : 0.15
  updateGuards({ maxSpreadToSlRatio: bounded })
}

const updateValidation = (patch: Partial<ValidationConfig>) => {
  emit('update:validationConfig', { ...props.validationConfig, ...patch })
}

const onCostSweepInput = (raw: string) => {
  const parsed = raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0)
  if (parsed.length > 0) {
    updateValidation({ costSweepMultipliers: parsed })
  }
}

const updateSymbolSpec = (patch: Partial<SymbolSpecOverride>) => {
  const base: SymbolSpecOverride = props.symbolSpec ?? {
    pipSize: null,
    tickSize: null,
    lotStep: null,
    minLot: null,
    maxLot: null,
    contractSize: null,
    swapLongPerLotNight: null,
    swapShortPerLotNight: null,
    tripleSwapWeekday: 2,
    rolloverHourUtc: 21,
  }
  emit('update:symbolSpec', { ...base, ...patch })
}
</script>
