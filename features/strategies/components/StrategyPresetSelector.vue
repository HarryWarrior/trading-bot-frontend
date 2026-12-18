<template>
  <div class="grid grid-cols-1 md:grid-cols-3 gap-3" data-testid="strategy-preset-selector">
    <button
      v-for="tpl in catalog"
      :key="tpl.key"
      type="button"
      :data-testid="`preset-card-${tpl.key}`"
      :class="[
        'p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
        selectedKey === tpl.key
          ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-500'
          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900/40',
      ]"
      @click="$emit('select', tpl)"
    >
      <div class="flex items-start justify-between gap-2 mb-1.5">
        <span class="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
          {{ tpl.name }}
        </span>
        <AppBadge :variant="resolveMarketRegimeVariant(tpl.marketRegime)" size="xs">
          {{ t(`strategies.catalog.regime_${tpl.marketRegime}`) }}
        </AppBadge>
      </div>
      <p class="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 mb-2.5">
        {{ tpl.description }}
      </p>
      <div class="flex flex-wrap items-center gap-1.5">
        <AppBadge variant="neutral" size="xs">{{ tpl.key }}</AppBadge>
        <AppBadge
          v-if="tpl.recommendedRiskConfig?.targetRr !== null && tpl.recommendedRiskConfig?.targetRr !== undefined"
          variant="success"
          size="xs"
        >
          {{ tpl.recommendedRiskConfig.targetRr.toFixed(1) }}R
        </AppBadge>
        <AppBadge v-if="tpl.recommendedRiskConfig" variant="neutral" size="xs">
          SL: {{ tpl.recommendedRiskConfig.slMode === 'pips' ? t('strategies.rigor.sl_mode_pips') : t('strategies.rigor.sl_mode_atr') }}
        </AppBadge>
      </div>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'
import { resolveMarketRegimeVariant } from '../composables/strategyView'
import type { StrategyTemplate } from '../types'

defineProps<{
  catalog: StrategyTemplate[]
  selectedKey?: string | null
}>()

defineEmits<{
  (e: 'select', template: StrategyTemplate): void
}>()

const { t } = useI18n()
</script>
