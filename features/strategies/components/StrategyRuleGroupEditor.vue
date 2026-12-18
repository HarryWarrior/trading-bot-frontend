<template>
  <div
    :data-testid="`rule-group-${path}`"
    class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3.5 space-y-3"
  >
    <!-- Header Bar -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">{{ title }}</span>
        <AppBadge v-if="node" variant="neutral" size="xs">
          {{ t('strategies.builder.depth_budget') }} {{ depth }} / {{ maxDepth }}
        </AppBadge>
        <AppBadge v-if="node" variant="neutral" size="xs">
          {{ t('strategies.builder.nodes_budget') }} {{ totalNodes }} / {{ maxNodes }}
        </AppBadge>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <template v-if="node && (node.op === 'AND' || node.op === 'OR' || node.op === 'NOT')">
          <select
            :value="node.op"
            class="h-7 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
            @change="switchCombinator(($event.target as HTMLSelectElement).value as 'AND' | 'OR' | 'NOT')"
          >
            <option value="AND">{{ t('strategies.builder.group_all') }}</option>
            <option value="OR">{{ t('strategies.builder.group_any') }}</option>
            <option value="NOT">{{ t('strategies.builder.group_not') }}</option>
          </select>
        </template>

        <AppButton v-if="canMoveUp" size="xs" variant="subtle" @click="$emit('move-up')">
          <ArrowUp class="w-3.5 h-3.5" />
        </AppButton>
        <AppButton v-if="canMoveDown" size="xs" variant="subtle" @click="$emit('move-down')">
          <ArrowDown class="w-3.5 h-3.5" />
        </AppButton>
        <AppButton
          v-if="optional && node !== null"
          size="xs"
          variant="subtle"
          @click="$emit('update:node', null)"
        >
          {{ t('strategies.builder.remove_rule_branch') }}
        </AppButton>
        <AppButton
          v-else-if="!optional && depth > 1"
          size="xs"
          variant="subtle"
          @click="$emit('remove')"
        >
          <Trash2 class="w-3.5 h-3.5 text-rose-500" />
        </AppButton>
      </div>
    </div>

    <!-- Empty Branch -->
    <div v-if="node === null" class="flex flex-wrap items-center justify-between gap-2 py-2">
      <span class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('strategies.builder.empty_branch') }}</span>
      <AppButton size="xs" variant="secondary" @click="initBranch">
        <template #startIcon><Plus class="w-3.5 h-3.5" /></template>
        {{ t('strategies.builder.add_rule_branch') }}
      </AppButton>
    </div>

    <!-- Combinator Group (AND / OR) -->
    <div v-else-if="node.op === 'AND' || node.op === 'OR'" class="space-y-2.5 pl-2 border-l-2 border-emerald-500/40">
      <template v-for="(child, idx) in node.children" :key="`${path}-child-${idx}`">
        <StrategyRuleGroupEditor
          v-if="child.op === 'AND' || child.op === 'OR' || child.op === 'NOT'"
          :node="child"
          :path="`${path}.children[${idx}]`"
          :title="child.op === 'NOT' ? t('strategies.builder.group_not') : (child.op === 'OR' ? t('strategies.builder.group_any') : t('strategies.builder.group_all'))"
          :indicators="indicators"
          :depth="depth + 1"
          :max-depth="maxDepth"
          :total-nodes="totalNodes"
          :max-nodes="maxNodes"
          :max-lookback-offset="maxLookbackOffset"
          :errors-by-path="errorsByPath"
          :can-move-up="idx > 0"
          :can-move-down="idx < node.children.length - 1"
          @update:node="updateChild(idx, $event)"
          @move-up="moveChild(idx, idx - 1)"
          @move-down="moveChild(idx, idx + 1)"
          @remove="removeChild(idx)"
        />
        <StrategyConditionRow
          v-else
          :node="child"
          :path="`${path}.children[${idx}]`"
          :indicators="indicators"
          :max-lookback-offset="maxLookbackOffset"
          :errors-by-path="errorsByPath"
          :can-move-up="idx > 0"
          :can-move-down="idx < node.children.length - 1"
          @update:node="updateChild(idx, $event)"
          @move-up="moveChild(idx, idx - 1)"
          @move-down="moveChild(idx, idx + 1)"
          @remove="removeChild(idx)"
        />
      </template>

      <div class="flex flex-wrap items-center gap-2 pt-1">
        <AppButton
          size="xs"
          variant="secondary"
          :disabled="totalNodes >= maxNodes || node.children.length >= 16"
          @click="addLeafChild"
        >
          <template #startIcon><Plus class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.add_condition') }}
        </AppButton>
        <AppButton
          size="xs"
          variant="subtle"
          :disabled="depth >= maxDepth || totalNodes >= maxNodes || node.children.length >= 16"
          @click="addGroupChild"
        >
          <template #startIcon><FolderPlus class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.add_group') }}
        </AppButton>
        <span v-if="depth >= maxDepth || totalNodes >= maxNodes" class="text-[11px] text-amber-600 dark:text-amber-400">
          {{ t('strategies.builder.limit_reached') }}
        </span>
      </div>
    </div>

    <!-- NOT Group -->
    <div v-else-if="node.op === 'NOT'" class="space-y-2 pl-2 border-l-2 border-amber-500/50">
      <StrategyRuleGroupEditor
        v-if="node.child.op === 'AND' || node.child.op === 'OR' || node.child.op === 'NOT'"
        :node="node.child"
        :path="`${path}.child`"
        :title="node.child.op"
        :indicators="indicators"
        :depth="depth + 1"
        :max-depth="maxDepth"
        :total-nodes="totalNodes"
        :max-nodes="maxNodes"
        :max-lookback-offset="maxLookbackOffset"
        :errors-by-path="errorsByPath"
        @update:node="updateNotChild($event)"
      />
      <StrategyConditionRow
        v-else
        :node="node.child"
        :path="`${path}.child`"
        :indicators="indicators"
        :max-lookback-offset="maxLookbackOffset"
        :errors-by-path="errorsByPath"
        @update:node="updateNotChild($event)"
        @remove="() => {}"
      />
    </div>

    <!-- Root Leaf Predicate -->
    <StrategyConditionRow
      v-else
      :node="node"
      :path="path"
      :indicators="indicators"
      :max-lookback-offset="maxLookbackOffset"
      :errors-by-path="errorsByPath"
      @update:node="emit('update:node', $event)"
      @remove="optional ? emit('update:node', null) : emit('remove')"
    />

    <!-- Branch-level errors -->
    <div v-if="groupErrors.length > 0" class="space-y-0.5">
      <p
        v-for="err in groupErrors"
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
import { ArrowDown, ArrowUp, FolderPlus, Plus, Trash2 } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { createEmptyConditionNode } from '../composables/builderAst'
import type { ConditionNode, DslValidationIssue, IndicatorSpec } from '../types'
import StrategyConditionRow from './StrategyConditionRow.vue'

defineOptions({ name: 'StrategyRuleGroupEditor' })

const props = withDefaults(defineProps<{
  node: ConditionNode | null
  path: string
  title: string
  indicators: IndicatorSpec[]
  depth?: number
  maxDepth?: number
  totalNodes?: number
  maxNodes?: number
  maxLookbackOffset?: number
  errorsByPath?: Record<string, DslValidationIssue[]>
  optional?: boolean
  canMoveUp?: boolean
  canMoveDown?: boolean
}>(), {
  depth: 1,
  maxDepth: 6,
  totalNodes: 0,
  maxNodes: 64,
  maxLookbackOffset: 50,
  errorsByPath: () => ({}),
  optional: false,
  canMoveUp: false,
  canMoveDown: false,
})

const emit = defineEmits<{
  (e: 'update:node', value: ConditionNode | null): void
  (e: 'move-up'): void
  (e: 'move-down'): void
  (e: 'remove'): void
}>()

const { t } = useI18n()

const groupErrors = computed<DslValidationIssue[]>(() => props.errorsByPath[props.path] ?? [])

const initBranch = () => {
  emit('update:node', createEmptyConditionNode('AND', props.indicators))
}

const switchCombinator = (nextOp: 'AND' | 'OR' | 'NOT') => {
  const cur = props.node
  if (!cur) return
  if (nextOp === 'NOT') {
    const child =
      cur.op === 'AND' || cur.op === 'OR'
        ? (cur.children[0] ?? createEmptyConditionNode('PRICE_RELATION', props.indicators))
        : cur.op === 'NOT'
          ? cur.child
          : cur
    emit('update:node', { op: 'NOT', child })
    return
  }
  const children =
    cur.op === 'AND' || cur.op === 'OR'
      ? cur.children
      : cur.op === 'NOT'
        ? [cur.child]
        : [cur]
  emit('update:node', { op: nextOp, children })
}

const updateChild = (idx: number, nextChild: ConditionNode | null) => {
  if (!props.node || (props.node.op !== 'AND' && props.node.op !== 'OR') || !nextChild) return
  const children = props.node.children.map((c, i) => (i === idx ? nextChild : c))
  emit('update:node', { ...props.node, children })
}

const moveChild = (fromIdx: number, toIdx: number) => {
  if (!props.node || (props.node.op !== 'AND' && props.node.op !== 'OR')) return
  if (toIdx < 0 || toIdx >= props.node.children.length) return
  const copy = [...props.node.children]
  const [item] = copy.splice(fromIdx, 1)
  copy.splice(toIdx, 0, item)
  emit('update:node', { ...props.node, children: copy })
}

const removeChild = (idx: number) => {
  if (!props.node || (props.node.op !== 'AND' && props.node.op !== 'OR')) return
  if (props.node.children.length <= 1) {
    if (props.optional) {
      emit('update:node', null)
    }
    return
  }
  emit('update:node', {
    ...props.node,
    children: props.node.children.filter((_, i) => i !== idx),
  })
}

const addLeafChild = () => {
  if (!props.node || (props.node.op !== 'AND' && props.node.op !== 'OR')) return
  const leaf = createEmptyConditionNode('PRICE_RELATION', props.indicators)
  emit('update:node', { ...props.node, children: [...props.node.children, leaf] })
}

const addGroupChild = () => {
  if (!props.node || (props.node.op !== 'AND' && props.node.op !== 'OR')) return
  const group = createEmptyConditionNode('OR', props.indicators)
  emit('update:node', { ...props.node, children: [...props.node.children, group] })
}

const updateNotChild = (nextChild: ConditionNode | null) => {
  if (!props.node || props.node.op !== 'NOT' || !nextChild) return
  emit('update:node', { op: 'NOT', child: nextChild })
}
</script>
