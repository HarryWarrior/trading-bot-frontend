<template>
  <div class="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="strategy-preset-selector">
    <button
      v-for="tpl in catalog"
      :key="tpl.key"
      type="button"
      :data-testid="`preset-card-${tpl.key}`"
      :class="[
        't-press group p-4 rounded-2xl border text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 space-y-3',
        selectedKey === tpl.key
          ? 'glass-elevated border-emerald-500/80 dark:border-emerald-400/70 ring-1 ring-emerald-500/20'
          : 'glass-surface hover:border-zinc-300 dark:hover:border-white/[0.16]',
      ]"
      @click="$emit('select', tpl)"
    >
      <!-- Trading Chart Archetype Preview -->
      <StrategyChartVisual
        variant="card"
        :archetype="resolveArchetype(tpl)"
      />

      <div class="space-y-2">
        <div class="flex items-start justify-between gap-2">
          <span class="text-card-title text-zinc-950 dark:text-zinc-50 leading-snug">
            {{ tpl.name }}
          </span>
          <AppBadge :variant="resolveMarketRegimeVariant(tpl.marketRegime)" size="xs">
            {{ t(`strategies.catalog.regime_${tpl.marketRegime}`) }}
          </AppBadge>
        </div>
        <p class="text-caption text-zinc-500 dark:text-zinc-400 line-clamp-2">
          {{ tpl.description }}
        </p>
        <div class="flex flex-wrap items-center gap-1.5 pt-1">
          <AppBadge variant="neutral" size="xs">{{ tpl.key }}</AppBadge>
          <AppBadge
            v-if="tpl.recommendedRiskConfig?.targetRr !== null && tpl.recommendedRiskConfig?.targetRr !== undefined"
            variant="success"
            size="xs"
          >
            <span class="tabular-nums-mono">{{ tpl.recommendedRiskConfig.targetRr.toFixed(1) }}R</span>
          </AppBadge>
          <AppBadge v-if="tpl.recommendedRiskConfig" variant="neutral" size="xs">
            SL: {{ tpl.recommendedRiskConfig.slMode === 'pips' ? t('strategies.rigor.sl_mode_pips') : t('strategies.rigor.sl_mode_atr') }}
          </AppBadge>
        </div>
      </div>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'
import { resolveMarketRegimeVariant } from '../composables/strategyView'
import type { StrategyTemplate } from '../types'
import StrategyChartVisual, { type ChartArchetype } from './StrategyChartVisual.vue'

defineProps<{
  catalog: StrategyTemplate[]
  selectedKey?: string | null
}>()

defineEmits<{
  (e: 'select', template: StrategyTemplate): void
}>()

const { t } = useI18n()

const resolveArchetype = (tpl: StrategyTemplate): ChartArchetype => {
  if (tpl.marketRegime === 'range' || tpl.key.includes('rsi')) return 'mean_reversion'
  if (tpl.marketRegime === 'session_breakout' || tpl.key.includes('breakout')) return 'breakout'
  return 'trend'
}
</script>
