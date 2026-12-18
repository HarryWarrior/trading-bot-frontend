<template>
  <div class="dub-card p-5 space-y-4" data-testid="strategy-indicator-list">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <Activity class="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
        <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.builder.indicators_title') }}
        </h2>
        <AppBadge variant="neutral" size="xs">{{ indicators.length }} / {{ maxIndicators }}</AppBadge>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select
          v-model="selectedNewType"
          data-testid="new-indicator-type-select"
          class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
        >
          <option v-for="tp in INDICATOR_TYPES" :key="tp" :value="tp">{{ tp }}</option>
        </select>
        <AppButton
          size="xs"
          variant="primary"
          data-testid="add-indicator-btn"
          :disabled="indicators.length >= maxIndicators"
          @click="addIndicator"
        >
          <template #startIcon><Plus class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.add_indicator') }}
        </AppButton>
      </div>
    </div>

    <AppEmptyState
      v-if="indicators.length === 0"
      :title="t('strategies.builder.indicators_empty')"
      :description="t('strategies.builder.indicators_empty_desc')"
    />

    <div v-else class="space-y-3">
      <div
        v-for="(ind, idx) in indicators"
        :key="`${ind.type}-${idx}`"
        :data-testid="`indicator-row-${idx}`"
        :class="[
          'rounded-xl border p-3.5 space-y-3',
          hasRowError(idx)
            ? 'border-rose-400 bg-rose-50/40 dark:border-rose-700 dark:bg-rose-950/20'
            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40',
        ]"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <AppBadge variant="primary" size="xs">{{ ind.type }}</AppBadge>
            <AppHelpTooltip
              v-bind="getTooltipProps(helpTopicFor(ind.type))"
              @learn-more="openGlossary"
            />
            <span class="text-[11px] text-zinc-500 dark:text-zinc-400">
              {{ t('strategies.builder.indicator_outputs') }}: {{ outputsFor(ind.type).join(', ') }}
            </span>
          </div>
          <AppButton
            size="xs"
            variant="danger"
            :data-testid="`remove-indicator-${idx}`"
            @click="removeIndicator(idx)"
          >
            <template #startIcon><Trash2 class="w-3.5 h-3.5" /></template>
            {{ t('strategies.builder.remove_node') }}
          </AppButton>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <AppInput
            :model-value="ind.id"
            size="sm"
            :label="t('strategies.builder.indicator_id')"
            @update:model-value="updateId(idx, $event)"
          />

          <template v-if="ind.type === 'EMA' || ind.type === 'SMA'">
            <AppInput
              :model-value="ind.params.period ?? 20"
              type="number"
              size="sm"
              :min="2"
              :max="500"
              step="1"
              label="Period (2..500)"
              @update:model-value="updateIntParam(idx, 'period', $event, 2, 500, 20)"
            />
            <div class="space-y-1">
              <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Source</label>
              <select
                :value="ind.params.source ?? 'close'"
                class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                @change="updateStringParam(idx, 'source', ($event.target as HTMLSelectElement).value)"
              >
                <option value="close">close</option>
                <option value="open">open</option>
                <option value="high">high</option>
                <option value="low">low</option>
              </select>
            </div>
          </template>

          <template v-else-if="ind.type === 'RSI'">
            <AppInput
              :model-value="ind.params.period ?? 14"
              type="number"
              size="sm"
              :min="2"
              :max="100"
              step="1"
              label="Period (2..100)"
              @update:model-value="updateIntParam(idx, 'period', $event, 2, 100, 14)"
            />
            <div class="space-y-1">
              <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Source</label>
              <select
                :value="ind.params.source ?? 'close'"
                class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                @change="updateStringParam(idx, 'source', ($event.target as HTMLSelectElement).value)"
              >
                <option value="close">close</option>
                <option value="hlc3">hlc3</option>
              </select>
            </div>
          </template>

          <template v-else-if="ind.type === 'ATR' || ind.type === 'ADX'">
            <AppInput
              :model-value="ind.params.period ?? 14"
              type="number"
              size="sm"
              :min="2"
              :max="100"
              step="1"
              label="Period (2..100)"
              @update:model-value="updateIntParam(idx, 'period', $event, 2, 100, 14)"
            />
          </template>

          <template v-else-if="ind.type === 'BollingerBands'">
            <AppInput
              :model-value="ind.params.period ?? 20"
              type="number"
              size="sm"
              :min="5"
              :max="200"
              step="1"
              label="Period (5..200)"
              @update:model-value="updateIntParam(idx, 'period', $event, 5, 200, 20)"
            />
            <AppInput
              :model-value="ind.params.stdDev ?? 2.0"
              type="number"
              size="sm"
              :min="0.5"
              :max="5"
              step="0.1"
              label="Std Dev (0.5..5.0)"
              @update:model-value="updateFloatParam(idx, 'stdDev', $event, 0.5, 5.0, 2.0)"
            />
          </template>

          <template v-else-if="ind.type === 'DonchianChannel'">
            <AppInput
              :model-value="ind.params.period ?? 20"
              type="number"
              size="sm"
              :min="2"
              :max="200"
              step="1"
              label="Period (2..200)"
              @update:model-value="updateIntParam(idx, 'period', $event, 2, 200, 20)"
            />
          </template>

          <template v-else-if="ind.type === 'MACD'">
            <AppInput
              :model-value="ind.params.fastPeriod ?? 12"
              type="number"
              size="sm"
              :min="2"
              :max="100"
              step="1"
              label="Fast Period (2..100)"
              @update:model-value="updateIntParam(idx, 'fastPeriod', $event, 2, 100, 12)"
            />
            <AppInput
              :model-value="ind.params.slowPeriod ?? 26"
              type="number"
              size="sm"
              :min="5"
              :max="250"
              step="1"
              label="Slow Period (5..250)"
              @update:model-value="updateIntParam(idx, 'slowPeriod', $event, 5, 250, 26)"
            />
            <AppInput
              :model-value="ind.params.signalPeriod ?? 9"
              type="number"
              size="sm"
              :min="2"
              :max="50"
              step="1"
              label="Signal Period (2..50)"
              @update:model-value="updateIntParam(idx, 'signalPeriod', $event, 2, 50, 9)"
            />
          </template>

          <template v-else-if="ind.type === 'SessionRangeBox'">
            <AppInput
              :model-value="ind.params.sessionStartUtc ?? 0"
              type="number"
              size="sm"
              :min="0"
              :max="23"
              step="1"
              :label="t('strategies.builder.session_start')"
              @update:model-value="updateIntParam(idx, 'sessionStartUtc', $event, 0, 23, 0)"
            />
            <AppInput
              :model-value="ind.params.sessionEndUtc ?? 7"
              type="number"
              size="sm"
              :min="0"
              :max="23"
              step="1"
              :label="t('strategies.builder.session_end')"
              @update:model-value="updateIntParam(idx, 'sessionEndUtc', $event, 0, 23, 7)"
            />
          </template>

          <template v-else-if="ind.type === 'HigherTimeframeEMA'">
            <div class="space-y-1">
              <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">HTF</label>
              <select
                :value="String(ind.params.htf ?? 'H4')"
                class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                @change="updateStringParam(idx, 'htf', ($event.target as HTMLSelectElement).value)"
              >
                <option
                  v-for="tf in HTF_OPTIONS"
                  :key="tf"
                  :value="tf"
                  :disabled="!isHigherTimeframeValid(tf, baseTimeframe)"
                >
                  {{ tf }}
                </option>
              </select>
            </div>
            <AppInput
              :model-value="ind.params.period ?? 50"
              type="number"
              size="sm"
              :min="2"
              :max="200"
              step="1"
              label="Period (2..200)"
              @update:model-value="updateIntParam(idx, 'period', $event, 2, 200, 50)"
            />
          </template>

          <template v-else-if="ind.type === 'SwingPivotStructure'">
            <AppInput
              :model-value="ind.params.leftBars ?? 5"
              type="number"
              size="sm"
              :min="3"
              :max="20"
              step="1"
              :label="t('strategies.builder.param_left_bars')"
              @update:model-value="updateIntParam(idx, 'leftBars', $event, 3, 20, 5)"
            />
            <AppInput
              :model-value="ind.params.rightLag ?? 3"
              type="number"
              size="sm"
              :min="2"
              :max="10"
              step="1"
              :label="t('strategies.builder.param_right_lag')"
              @update:model-value="updateIntParam(idx, 'rightLag', $event, 2, 10, 3)"
            />
          </template>

          <template v-else-if="ind.type === 'FairValueGap'">
            <AppInput
              :model-value="ind.params.minBodyAtr ?? 0.75"
              type="number"
              size="sm"
              :min="0.2"
              :max="3.0"
              step="0.05"
              :label="t('strategies.builder.param_min_body_atr')"
              @update:model-value="updateFloatParam(idx, 'minBodyAtr', $event, 0.2, 3.0, 0.75)"
            />
            <AppInput
              :model-value="ind.params.maxAgeBars ?? 30"
              type="number"
              size="sm"
              :min="5"
              :max="100"
              step="1"
              :label="t('strategies.builder.param_max_age_bars')"
              @update:model-value="updateIntParam(idx, 'maxAgeBars', $event, 5, 100, 30)"
            />
            <AppInput
              :model-value="ind.params.atrPeriod ?? 14"
              type="number"
              size="sm"
              :min="5"
              :max="50"
              step="1"
              :label="t('strategies.builder.param_atr_period')"
              @update:model-value="updateIntParam(idx, 'atrPeriod', $event, 5, 50, 14)"
            />
          </template>

          <template v-else-if="ind.type === 'SessionVWAP'">
            <AppInput
              :model-value="ind.params.sessionStartUtc ?? 0"
              type="number"
              size="sm"
              :min="0"
              :max="23"
              step="1"
              :label="t('strategies.builder.session_start')"
              @update:model-value="updateIntParam(idx, 'sessionStartUtc', $event, 0, 23, 0)"
            />
          </template>

          <template v-else-if="ind.type === 'AtrPercentileRegime'">
            <AppInput
              :model-value="ind.params.atrPeriod ?? 14"
              type="number"
              size="sm"
              :min="5"
              :max="50"
              step="1"
              :label="t('strategies.builder.param_atr_period')"
              @update:model-value="updateIntParam(idx, 'atrPeriod', $event, 5, 50, 14)"
            />
            <AppInput
              :model-value="ind.params.rankWindow ?? 100"
              type="number"
              size="sm"
              :min="20"
              :max="500"
              step="1"
              :label="t('strategies.builder.param_rank_window')"
              @update:model-value="updateIntParam(idx, 'rankWindow', $event, 20, 500, 100)"
            />
          </template>
        </div>

        <!-- Inline local safety guards & backend path errors -->
        <div v-if="rowWarnings(ind).length > 0 || rowErrors(idx).length > 0" class="space-y-1">
          <p
            v-for="msg in rowWarnings(ind)"
            :key="msg"
            class="text-xs text-rose-600 dark:text-rose-400 font-medium"
          >
            {{ msg }}
          </p>
          <p
            v-for="err in rowErrors(idx)"
            :key="`${err.path}-${err.code}`"
            class="text-xs text-rose-600 dark:text-rose-400 font-medium"
          >
            <span class="font-mono text-[11px]">{{ err.path }}:</span> {{ err.message }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Activity, Plus, Trash2 } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { isHelpTopicId, useContextualHelp } from '~/features/help'
import {
  DEFAULT_INDICATOR_OUTPUTS,
  INDICATOR_HELP_TOPICS,
  createDefaultIndicatorParams,
  createUniqueIndicatorId,
  isHigherTimeframeValid,
} from '../composables/builderAst'
import {
  INDICATOR_TYPES,
  type BuilderIndicatorSpec,
  type DslTimeframe,
  type DslValidationIssue,
  type IndicatorSpec,
  type IndicatorType,
} from '../types'

const HTF_OPTIONS: readonly DslTimeframe[] = ['M15', 'M30', 'H1', 'H4', 'D1']

const props = withDefaults(defineProps<{
  indicators: IndicatorSpec[]
  baseTimeframe: DslTimeframe
  catalogIndicators?: BuilderIndicatorSpec[]
  maxIndicators?: number
  errorsByPath?: Record<string, DslValidationIssue[]>
}>(), {
  catalogIndicators: () => [],
  maxIndicators: 12,
  errorsByPath: () => ({}),
})

const emit = defineEmits<{
  (e: 'update:indicators', value: IndicatorSpec[]): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const selectedNewType = ref<IndicatorType>('EMA')

const helpTopicFor = (type: IndicatorType): string => {
  const cat = props.catalogIndicators.find((c) => c.type === type)
  if (cat?.helpTopicId && isHelpTopicId(cat.helpTopicId)) {
    return cat.helpTopicId
  }
  return INDICATOR_HELP_TOPICS[type] || 'custom_dsl_builder'
}

const outputsFor = (type: IndicatorType): string[] => {
  const cat = props.catalogIndicators.find((c) => c.type === type)
  return cat?.outputs?.length ? cat.outputs : (DEFAULT_INDICATOR_OUTPUTS[type] ?? ['value'])
}

const addIndicator = () => {
  if (props.indicators.length >= props.maxIndicators) return
  const next: IndicatorSpec = {
    id: createUniqueIndicatorId(selectedNewType.value, props.indicators),
    type: selectedNewType.value,
    params: createDefaultIndicatorParams(selectedNewType.value, props.baseTimeframe),
  }
  emit('update:indicators', [...props.indicators, next])
}

const removeIndicator = (idx: number) => {
  emit('update:indicators', props.indicators.filter((_, i) => i !== idx))
}

const updateIndicator = (idx: number, patch: Partial<IndicatorSpec>) => {
  const next = props.indicators.map((item, i) => (i === idx ? { ...item, ...patch } : item))
  emit('update:indicators', next)
}

const updateId = (idx: number, raw: string) => {
  const sanitized = raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32)
  updateIndicator(idx, { id: sanitized })
}

const updateIntParam = (
  idx: number,
  key: string,
  raw: string,
  min: number,
  max: number,
  fallback: number,
) => {
  const num = parseInt(raw, 10)
  const clamped = Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback
  const cur = props.indicators[idx]
  updateIndicator(idx, { params: { ...cur.params, [key]: clamped } })
}

const updateFloatParam = (
  idx: number,
  key: string,
  raw: string,
  min: number,
  max: number,
  fallback: number,
) => {
  const num = parseFloat(raw)
  const clamped = Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback
  const cur = props.indicators[idx]
  updateIndicator(idx, { params: { ...cur.params, [key]: clamped } })
}

const updateStringParam = (idx: number, key: string, val: string) => {
  const cur = props.indicators[idx]
  updateIndicator(idx, { params: { ...cur.params, [key]: val } })
}

const rowWarnings = (ind: IndicatorSpec): string[] => {
  const list: string[] = []
  if (ind.type === 'HigherTimeframeEMA') {
    if (!isHigherTimeframeValid(String(ind.params.htf ?? ''), props.baseTimeframe)) {
      list.push(t('strategies.builder.htf_guard_error'))
    }
  }
  if (ind.type === 'SessionRangeBox') {
    if (props.baseTimeframe === 'D1') {
      list.push(t('strategies.builder.session_d1_error'))
    }
    if (Number(ind.params.sessionStartUtc) === Number(ind.params.sessionEndUtc)) {
      list.push(t('strategies.builder.session_equal_error'))
    }
  }
  if (ind.type === 'SessionVWAP') {
    if (props.baseTimeframe === 'D1') {
      list.push(t('strategies.builder.session_vwap_d1_error'))
    }
  }
  return list
}

const rowErrors = (idx: number): DslValidationIssue[] => {
  const prefix = `indicators[${idx}]`
  const out: DslValidationIssue[] = []
  for (const [path, list] of Object.entries(props.errorsByPath)) {
    if (path === prefix || path.startsWith(`${prefix}.`)) {
      out.push(...list)
    }
  }
  return out
}

const hasRowError = (idx: number): boolean =>
  rowWarnings(props.indicators[idx]).length > 0 || rowErrors(idx).length > 0
</script>
