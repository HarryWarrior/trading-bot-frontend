<template>
  <div
    :data-testid="`condition-row-${path}`"
    :class="[
      'rounded-lg border p-3 space-y-2.5 transition-colors',
      matchingErrors.length > 0
        ? 'border-rose-400 bg-rose-50/40 dark:border-rose-700 dark:bg-rose-950/20'
        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/50',
    ]"
  >
    <!-- Header Row: Operator + Move / Remove -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <select
          :value="node.op"
          :data-testid="`op-select-${path}`"
          class="h-7 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 text-xs font-medium text-zinc-900 dark:text-zinc-100"
          @change="onOpChange(($event.target as HTMLSelectElement).value as ConditionOp)"
        >
          <option value="PRICE_RELATION">PRICE_RELATION</option>
          <option value="GT">GT (&gt;)</option>
          <option value="LT">LT (&lt;)</option>
          <option value="CROSSES_ABOVE">CROSSES_ABOVE</option>
          <option value="CROSSES_BELOW">CROSSES_BELOW</option>
          <option value="BETWEEN">BETWEEN</option>
          <option value="IN_SESSION_UTC">IN_SESSION_UTC</option>
        </select>

        <AppHelpTooltip
          v-if="node.op === 'CROSSES_ABOVE' || node.op === 'CROSSES_BELOW'"
          v-bind="getTooltipProps('crosses_above')"
          @learn-more="openGlossary"
        />
        <AppHelpTooltip
          v-else-if="node.op === 'PRICE_RELATION'"
          v-bind="getTooltipProps('price_relation')"
          @learn-more="openGlossary"
        />
      </div>

      <div class="flex items-center gap-1">
        <AppButton
          v-if="canMoveUp"
          size="xs"
          variant="subtle"
          :aria-label="t('strategies.builder.move_up')"
          @click="$emit('move-up')"
        >
          <ArrowUp class="w-3.5 h-3.5" />
        </AppButton>
        <AppButton
          v-if="canMoveDown"
          size="xs"
          variant="subtle"
          :aria-label="t('strategies.builder.move_down')"
          @click="$emit('move-down')"
        >
          <ArrowDown class="w-3.5 h-3.5" />
        </AppButton>
        <AppButton
          size="xs"
          variant="subtle"
          :aria-label="t('strategies.builder.remove_node')"
          @click="$emit('remove')"
        >
          <Trash2 class="w-3.5 h-3.5 text-rose-500" />
        </AppButton>
      </div>
    </div>

    <!-- IN_SESSION_UTC -->
    <div v-if="node.op === 'IN_SESSION_UTC'" class="grid grid-cols-2 gap-2 max-w-xs">
      <AppInput
        :model-value="node.startHourUtc"
        type="number"
        size="sm"
        :min="0"
        :max="23"
        step="1"
        :label="t('strategies.builder.session_start')"
        @update:model-value="emit('update:node', { ...node, startHourUtc: clampInt($event, 0, 23, 7) })"
      />
      <AppInput
        :model-value="node.endHourUtc"
        type="number"
        size="sm"
        :min="0"
        :max="23"
        step="1"
        :label="t('strategies.builder.session_end')"
        @update:model-value="emit('update:node', { ...node, endHourUtc: clampInt($event, 0, 23, 16) })"
      />
    </div>

    <!-- PRICE_RELATION -->
    <div v-else-if="node.op === 'PRICE_RELATION'" class="space-y-2">
      <div class="flex flex-wrap items-center gap-2">
        <select
          :value="node.priceField"
          class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
          @change="emit('update:node', { ...node, priceField: ($event.target as HTMLSelectElement).value as PriceField })"
        >
          <option value="open">open</option>
          <option value="high">high</option>
          <option value="low">low</option>
          <option value="close">close</option>
        </select>

        <div class="flex items-center gap-1">
          <span class="text-[11px] text-zinc-500">[{{ t('strategies.builder.offset_label') }}</span>
          <input
            :value="node.priceOffset"
            type="number"
            min="0"
            :max="maxLookbackOffset"
            step="1"
            class="w-14 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            @input="emit('update:node', { ...node, priceOffset: clampInt(($event.target as HTMLInputElement).value, 0, maxLookbackOffset, 0) })"
          />
          <span class="text-[11px] text-zinc-500">]</span>
          <AppHelpTooltip v-bind="getTooltipProps('lookback_offset')" @learn-more="openGlossary" />
        </div>

        <select
          :value="node.comparator"
          class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
          @change="emit('update:node', { ...node, comparator: ($event.target as HTMLSelectElement).value as PriceComparator })"
        >
          <option value="GT">&gt; (GT)</option>
          <option value="LT">&lt; (LT)</option>
          <option value="GTE">&gt;= (GTE)</option>
          <option value="LTE">&lt;= (LTE)</option>
        </select>
      </div>

      <!-- Target Operand -->
      <div class="pl-2 border-l-2 border-zinc-200 dark:border-zinc-700">
        <div class="flex flex-wrap items-center gap-2">
          <select
            :value="node.target.kind"
            class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
            @change="emit('update:node', { ...node, target: switchOperandKind(($event.target as HTMLSelectElement).value as Operand['kind']) })"
          >
            <option value="indicator">{{ t('strategies.builder.operand_kind_indicator') }}</option>
            <option value="price">{{ t('strategies.builder.operand_kind_price') }}</option>
            <option value="constant">{{ t('strategies.builder.operand_kind_constant') }}</option>
          </select>

          <template v-if="node.target.kind === 'indicator'">
            <select
              :value="node.target.indicatorId"
              class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
              @change="emit('update:node', { ...node, target: changeIndicatorId(node.target, ($event.target as HTMLSelectElement).value) })"
            >
              <option v-for="ind in indicators" :key="ind.id" :value="ind.id">{{ ind.id }} ({{ ind.type }})</option>
            </select>
            <select
              :value="node.target.output"
              class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
              @change="emit('update:node', { ...node, target: { ...node.target, output: ($event.target as HTMLSelectElement).value } })"
            >
              <option v-for="out in outputsForId(node.target.indicatorId)" :key="out" :value="out">{{ out }}</option>
            </select>
            <input
              :value="node.target.offset"
              type="number"
              min="0"
              :max="maxLookbackOffset"
              step="1"
              class="w-14 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              @input="emit('update:node', { ...node, target: { ...node.target, offset: clampInt(($event.target as HTMLInputElement).value, 0, maxLookbackOffset, 0) } })"
            />
          </template>

          <template v-else-if="node.target.kind === 'price'">
            <select
              :value="node.target.field"
              class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
              @change="emit('update:node', { ...node, target: { ...node.target, field: ($event.target as HTMLSelectElement).value as PriceField } })"
            >
              <option value="open">open</option>
              <option value="high">high</option>
              <option value="low">low</option>
              <option value="close">close</option>
            </select>
            <input
              :value="node.target.offset"
              type="number"
              min="0"
              :max="maxLookbackOffset"
              step="1"
              class="w-14 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              @input="emit('update:node', { ...node, target: { ...node.target, offset: clampInt(($event.target as HTMLInputElement).value, 0, maxLookbackOffset, 0) } })"
            />
          </template>

          <template v-else>
            <input
              :value="node.target.value"
              type="number"
              step="any"
              class="w-24 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              @input="emit('update:node', { ...node, target: { ...node.target, value: toFinite(($event.target as HTMLInputElement).value, 0) } })"
            />
          </template>

          <!-- Optional ATR Offset on target -->
          <button
            v-if="atrIndicators.length > 0"
            type="button"
            class="text-[11px] px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500"
            @click="emit('update:node', { ...node, target: toggleAtr(node.target) })"
          >
            {{ node.target.atrAdjustment ? `ATR: ${node.target.atrAdjustment.multiplier}` : `+ ${t('strategies.builder.atr_adjust_toggle')}` }}
          </button>
          <AppHelpTooltip v-if="atrIndicators.length > 0" v-bind="getTooltipProps('atr_adjustment')" @learn-more="openGlossary" />
        </div>

        <div v-if="node.target.atrAdjustment && atrIndicators.length > 0" class="mt-1.5 flex flex-wrap items-center gap-2">
          <select
            :value="node.target.atrAdjustment.atrIndicatorId"
            class="h-7 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs"
            @change="emit('update:node', { ...node, target: { ...node.target, atrAdjustment: { ...node.target.atrAdjustment, atrIndicatorId: ($event.target as HTMLSelectElement).value } } })"
          >
            <option v-for="a in atrIndicators" :key="a.id" :value="a.id">{{ a.id }}</option>
          </select>
          <input
            :value="node.target.atrAdjustment.multiplier"
            type="number"
            min="-5"
            max="5"
            step="0.1"
            class="w-20 h-7 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono"
            @input="emit('update:node', { ...node, target: { ...node.target, atrAdjustment: { ...node.target.atrAdjustment, multiplier: clampFloat(($event.target as HTMLInputElement).value, -5, 5, 0.5) } } })"
          />
        </div>
      </div>
    </div>

    <!-- Binary Comparisons & BETWEEN -->
    <div v-else-if="node.op === 'GT' || node.op === 'LT' || node.op === 'CROSSES_ABOVE' || node.op === 'CROSSES_BELOW' || node.op === 'BETWEEN'" class="space-y-2">
      <div
        v-for="slot in operandSlots(node)"
        :key="slot.key"
        class="flex flex-wrap items-center gap-2 pl-2 border-l-2 border-zinc-200 dark:border-zinc-700"
      >
        <span class="w-12 text-[11px] font-semibold uppercase text-zinc-500">{{ slot.label }}</span>
        <select
          :value="slot.operand.kind"
          class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
          @change="updateSlotOperand(slot.key, switchOperandKind(($event.target as HTMLSelectElement).value as Operand['kind']))"
        >
          <option value="indicator">{{ t('strategies.builder.operand_kind_indicator') }}</option>
          <option value="price">{{ t('strategies.builder.operand_kind_price') }}</option>
          <option value="constant">{{ t('strategies.builder.operand_kind_constant') }}</option>
        </select>

        <template v-if="slot.operand.kind === 'indicator'">
          <select
            :value="slot.operand.indicatorId"
            class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
            @change="updateSlotOperand(slot.key, changeIndicatorId(slot.operand, ($event.target as HTMLSelectElement).value))"
          >
            <option v-for="ind in indicators" :key="ind.id" :value="ind.id">{{ ind.id }}</option>
          </select>
          <select
            :value="slot.operand.output"
            class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
            @change="updateSlotOperand(slot.key, { ...slot.operand, output: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="out in outputsForId(slot.operand.indicatorId)" :key="out" :value="out">{{ out }}</option>
          </select>
          <input
            :value="slot.operand.offset"
            type="number"
            min="0"
            :max="maxLookbackOffset"
            step="1"
            class="w-14 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            @input="updateSlotOperand(slot.key, { ...slot.operand, offset: clampInt(($event.target as HTMLInputElement).value, 0, maxLookbackOffset, 0) })"
          />
        </template>

        <template v-else-if="slot.operand.kind === 'price'">
          <select
            :value="slot.operand.field"
            class="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-900 dark:text-zinc-100"
            @change="updateSlotOperand(slot.key, { ...slot.operand, field: ($event.target as HTMLSelectElement).value as PriceField })"
          >
            <option value="open">open</option>
            <option value="high">high</option>
            <option value="low">low</option>
            <option value="close">close</option>
          </select>
          <input
            :value="slot.operand.offset"
            type="number"
            min="0"
            :max="maxLookbackOffset"
            step="1"
            class="w-14 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            @input="updateSlotOperand(slot.key, { ...slot.operand, offset: clampInt(($event.target as HTMLInputElement).value, 0, maxLookbackOffset, 0) })"
          />
        </template>

        <template v-else>
          <input
            :value="slot.operand.value"
            type="number"
            step="any"
            class="w-24 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            @input="updateSlotOperand(slot.key, { ...slot.operand, value: toFinite(($event.target as HTMLInputElement).value, 0) })"
          />
        </template>
      </div>
    </div>

    <!-- Inline Backend Path Errors -->
    <div v-if="matchingErrors.length > 0" class="space-y-0.5 pt-1">
      <p
        v-for="err in matchingErrors"
        :key="`${err.path}-${err.code}`"
        class="text-xs text-rose-600 dark:text-rose-400 font-medium"
      >
        <span class="font-mono text-[11px]">{{ err.path }}:</span> {{ err.message }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import {
  DEFAULT_INDICATOR_OUTPUTS,
  createEmptyConditionNode,
  createEmptyOperand,
} from '../composables/builderAst'
import type {
  BetweenConditionNode,
  BinaryComparisonNode,
  ConditionNode,
  ConditionOp,
  DslValidationIssue,
  IndicatorSpec,
  Operand,
  PriceComparator,
  PriceField,
} from '../types'

const props = withDefaults(defineProps<{
  node: ConditionNode
  path: string
  indicators: IndicatorSpec[]
  maxLookbackOffset?: number
  errorsByPath?: Record<string, DslValidationIssue[]>
  canMoveUp?: boolean
  canMoveDown?: boolean
}>(), {
  maxLookbackOffset: 50,
  errorsByPath: () => ({}),
  canMoveUp: false,
  canMoveDown: false,
})

const emit = defineEmits<{
  (e: 'update:node', value: ConditionNode): void
  (e: 'move-up'): void
  (e: 'move-down'): void
  (e: 'remove'): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()

const atrIndicators = computed(() => props.indicators.filter((i) => i.type === 'ATR'))

const matchingErrors = computed<DslValidationIssue[]>(() => {
  const out: DslValidationIssue[] = []
  for (const [errPath, list] of Object.entries(props.errorsByPath)) {
    if (errPath === props.path || errPath.startsWith(`${props.path}.`)) {
      out.push(...list)
    }
  }
  return out
})

const outputsForId = (id: string): string[] => {
  const ind = props.indicators.find((i) => i.id === id)
  if (!ind) return ['value']
  return DEFAULT_INDICATOR_OUTPUTS[ind.type] ?? ['value']
}

const clampInt = (raw: string, min: number, max: number, fallback: number): number => {
  const n = parseInt(raw, 10)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

const clampFloat = (raw: string, min: number, max: number, fallback: number): number => {
  const n = parseFloat(raw)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

const toFinite = (raw: string, fallback: number): number => {
  const n = parseFloat(raw)
  return Number.isFinite(n) ? n : fallback
}

const switchOperandKind = (kind: Operand['kind']): Operand =>
  createEmptyOperand(kind, props.indicators)

const changeIndicatorId = (op: Operand, nextId: string): Operand => {
  if (op.kind !== 'indicator') return op
  const outputs = outputsForId(nextId)
  return {
    ...op,
    indicatorId: nextId,
    output: outputs.includes(op.output) ? op.output : (outputs[0] ?? 'value'),
  }
}

const toggleAtr = (op: Operand): Operand => {
  if (op.atrAdjustment) return { ...op, atrAdjustment: null }
  const firstAtr = atrIndicators.value[0]
  if (!firstAtr) return op
  return {
    ...op,
    atrAdjustment: { atrIndicatorId: firstAtr.id, multiplier: 0.5 },
  }
}

const onOpChange = (nextOp: ConditionOp) => {
  emit('update:node', createEmptyConditionNode(nextOp, props.indicators))
}

const operandSlots = (node: BinaryComparisonNode | BetweenConditionNode): {
  key: 'left' | 'right' | 'target' | 'min' | 'max'
  label: string
  operand: Operand
}[] => {
  if (node.op === 'BETWEEN') {
    return [
      { key: 'target', label: 'Target', operand: node.target },
      { key: 'min', label: 'Min', operand: node.min },
      { key: 'max', label: 'Max', operand: node.max },
    ]
  }
  return [
    { key: 'left', label: 'Left', operand: node.left },
    { key: 'right', label: 'Right', operand: node.right },
  ]
}

const updateSlotOperand = (
  slotKey: 'left' | 'right' | 'target' | 'min' | 'max',
  nextOperand: Operand,
) => {
  if (props.node.op === 'BETWEEN') {
    if (slotKey === 'target' || slotKey === 'min' || slotKey === 'max') {
      emit('update:node', { ...props.node, [slotKey]: nextOperand })
    }
    return
  }
  if (
    props.node.op === 'GT' ||
    props.node.op === 'LT' ||
    props.node.op === 'CROSSES_ABOVE' ||
    props.node.op === 'CROSSES_BELOW'
  ) {
    if (slotKey === 'left' || slotKey === 'right') {
      emit('update:node', { ...props.node, [slotKey]: nextOperand })
    }
  }
}
</script>
