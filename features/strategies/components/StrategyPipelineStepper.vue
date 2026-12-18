<template>
  <ol
    data-testid="strategy-pipeline-stepper"
    :class="[
      'flex flex-wrap items-center',
      compact ? 'gap-1.5 text-[11px]' : 'gap-2 text-xs',
    ]"
  >
    <li
      v-for="(stage, idx) in stages"
      :key="stage.key"
      :data-stage="stage.key"
      :data-completed="String(stage.completed)"
      class="inline-flex items-center gap-1.5"
    >
      <span
        :class="[
          'inline-flex items-center gap-1 rounded-full border font-medium transition-colors',
          compact ? 'px-2 py-0.5' : 'px-2.5 py-1',
          stage.completed
            ? 'border-emerald-500/40 bg-emerald-50/80 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
            : 'border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400',
        ]"
      >
        <CheckCircle2 v-if="stage.completed" class="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <Circle v-else class="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <span>{{ stage.label }}</span>
      </span>
      <ChevronRight
        v-if="idx < stages.length - 1"
        class="w-3.5 h-3.5 text-zinc-400 shrink-0"
        aria-hidden="true"
      />
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, ChevronRight, Circle } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import type { BacktestRunSummary, Deployment } from '../types'

const props = withDefaults(defineProps<{
  built?: boolean
  backtested?: boolean
  demoActive?: boolean
  liveActive?: boolean
  strategyId?: string | null
  runs?: BacktestRunSummary[]
  deployments?: Deployment[]
  compact?: boolean
}>(), {
  built: true,
  backtested: undefined,
  demoActive: undefined,
  liveActive: undefined,
  strategyId: null,
  runs: () => [],
  deployments: () => [],
  compact: false,
})

const { t } = useI18n()

const isBuilt = computed(() => props.built)

const isBacktested = computed(() => {
  if (props.backtested !== undefined) return props.backtested
  return props.runs.some(
    (r) => (!props.strategyId || r.strategyId === props.strategyId) && r.status === 'completed',
  )
})

const isDemoActive = computed(() => {
  if (props.demoActive !== undefined) return props.demoActive
  return props.deployments.some(
    (d) =>
      (!props.strategyId || d.strategyId === props.strategyId) &&
      (d.mode === 'broker_demo' || d.mode === 'live'),
  )
})

const isLiveActive = computed(() => {
  if (props.liveActive !== undefined) return props.liveActive
  return props.deployments.some(
    (d) => (!props.strategyId || d.strategyId === props.strategyId) && d.mode === 'live',
  )
})

const stages = computed(() => [
  { key: 'built', label: t('strategies.pipeline.built'), completed: isBuilt.value },
  { key: 'backtested', label: t('strategies.pipeline.backtested'), completed: isBacktested.value },
  { key: 'mt5_demo', label: t('strategies.pipeline.mt5_demo'), completed: isDemoActive.value },
  { key: 'live', label: t('strategies.pipeline.live'), completed: isLiveActive.value },
])
</script>
