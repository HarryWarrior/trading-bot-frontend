<template>
  <div class="dub-card p-6 space-y-4">
    <!-- Header: Title + Tooltip & Delta -->
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 text-caption font-medium text-zinc-500 dark:text-zinc-400">
        <span>{{ title }}</span>
        <AppTooltip v-if="tooltip" :text="tooltip" :title="title">
          <Info
            class="w-3.5 h-3.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
            aria-hidden="true"
          />
        </AppTooltip>
      </div>

      <!-- Delta Indicator / Badge -->
      <div v-if="delta !== undefined">
        <AppBadge
          :variant="isPositiveDelta ? 'success' : 'danger'"
          size="xs"
        >
          <template #startIcon>
            <ArrowUpRight v-if="isPositiveDelta" class="w-3 h-3" aria-hidden="true" />
            <ArrowDownRight v-else class="w-3 h-3" aria-hidden="true" />
          </template>
          <span class="tabular-nums-mono">{{ deltaFormatted }}</span>
        </AppBadge>
      </div>
      <div v-else-if="$slots.badge">
        <slot name="badge" />
      </div>
    </div>

    <!-- Value Display & Subtitle (transitions.dev: t-number-pop + tabular-nums) -->
    <div class="flex items-baseline justify-between gap-2">
      <div
        :key="String(value)"
        class="t-number-pop text-kpi tabular-nums-mono"
        :class="valueClass || 'text-zinc-950 dark:text-zinc-50'"
      >
        {{ value }}
      </div>
      <div v-if="subtitle" class="text-caption text-zinc-500 dark:text-zinc-400 shrink-0">
        {{ subtitle }}
      </div>
    </div>

    <!-- Footer or Sparkline Slot -->
    <div v-if="$slots.footer" class="pt-4 border-t border-zinc-200/70 dark:border-white/[0.08]">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownRight, ArrowUpRight, Info } from 'lucide-vue-next'
import AppTooltip from './AppTooltip.vue'
import AppBadge from './AppBadge.vue'

const props = withDefaults(defineProps<{
  title: string
  value: string | number
  delta?: number | string
  isPositive?: boolean
  tooltip?: string
  subtitle?: string
  /** Overrides the value text colour (e.g. green/red by sign). */
  valueClass?: string
}>(), {
  tooltip: '',
  valueClass: '',
  subtitle: ''
})

const isPositiveDelta = computed(() => {
  if (props.isPositive !== undefined) return props.isPositive
  if (typeof props.delta === 'number') return props.delta >= 0
  if (typeof props.delta === 'string') return !props.delta.startsWith('-')
  return true
})

const deltaFormatted = computed(() => {
  if (props.delta === undefined) return ''
  if (typeof props.delta === 'number') {
    const sign = props.delta > 0 ? '+' : ''
    return `${sign}${props.delta.toFixed(1)}%`
  }
  return props.delta
})
</script>
