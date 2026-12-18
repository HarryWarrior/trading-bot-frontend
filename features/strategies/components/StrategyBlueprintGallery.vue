<template>
  <div class="dub-card p-5 space-y-4" data-testid="strategy-blueprint-gallery">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <div class="flex items-center gap-1.5">
          <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {{ t('strategies.builder.blueprints_title') }}
          </h2>
          <AppHelpTooltip v-bind="getTooltipProps('custom_dsl_builder')" @learn-more="openGlossary" />
        </div>
        <p class="text-xs text-zinc-500 dark:text-zinc-400">
          {{ t('strategies.builder.blueprints_subtitle') }}
        </p>
      </div>
      <AppBadge variant="info" size="xs">{{ blueprints.length }} blueprints</AppBadge>
    </div>

    <AppSkeleton v-if="loading" height="h-32" />
    <AppEmptyState
      v-else-if="blueprints.length === 0"
      :title="t('strategies.catalog.empty_title')"
      :description="t('strategies.catalog.empty_desc')"
    />
    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      <div
        v-for="bp in blueprints"
        :key="bp.key"
        :data-testid="`blueprint-card-${bp.key}`"
        :class="[
          'rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors',
          selectedKey === bp.key
            ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40',
        ]"
      >
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <AppBadge :variant="resolveMarketRegimeVariant(bp.marketRegime)" size="xs">
              {{ regimeLabel(bp.marketRegime) }}
            </AppBadge>
            <AppBadge variant="neutral" size="xs">
              {{ t('strategies.builder.recommended_tf') }}: {{ bp.recommendedTimeframe }}
            </AppBadge>
          </div>
          <div>
            <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{{ bp.name }}</h3>
            <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{{ bp.description }}</p>
          </div>
          <div class="flex flex-wrap gap-1">
            <AppBadge v-for="sym in bp.recommendedSymbols" :key="sym" variant="neutral" size="xs">
              {{ sym }}
            </AppBadge>
          </div>
          <p v-if="bp.rationale" class="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
            <span class="font-semibold">{{ t('strategies.builder.rationale_label') }}:</span> {{ bp.rationale }}
          </p>
        </div>

        <div class="pt-2 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2">
          <span v-if="bp.riskConfig" class="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            {{ bp.riskConfig.targetRr ? `${bp.riskConfig.targetRr}R` : bp.riskConfig.tpMode }}
            <template v-if="bp.riskConfig.beTriggerR"> · BE {{ bp.riskConfig.beTriggerR }}R</template>
          </span>
          <AppButton
            size="xs"
            variant="secondary"
            :data-testid="`clone-blueprint-${bp.key}`"
            @click="requestClone(bp.key)"
          >
            <template #startIcon><Copy class="w-3.5 h-3.5" /></template>
            {{ t('strategies.builder.clone_blueprint') }}
          </AppButton>
        </div>
      </div>
    </div>

    <AppModal
      :is-open="pendingCloneKey !== null"
      :title="t('strategies.builder.confirm_clone_title')"
      :description="t('strategies.builder.confirm_clone_desc')"
      @close="pendingCloneKey = null"
    >
      <template #footer>
        <AppButton size="sm" variant="subtle" @click="pendingCloneKey = null">
          {{ t('actions.cancel') }}
        </AppButton>
        <AppButton size="sm" variant="primary" data-testid="confirm-clone-btn" @click="confirmClone">
          {{ t('strategies.builder.confirm_clone_btn') }}
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Copy } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import { resolveMarketRegimeVariant } from '../composables/strategyView'
import type { StarterBlueprint } from '../types'

const props = withDefaults(defineProps<{
  blueprints: StarterBlueprint[]
  selectedKey?: string | null
  isDirty?: boolean
  loading?: boolean
}>(), {
  selectedKey: null,
  isDirty: false,
  loading: false,
})

const emit = defineEmits<{
  (e: 'clone', key: string): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const pendingCloneKey = ref<string | null>(null)

const regimeLabel = (regime: string): string => {
  if (regime === 'range') return t('strategies.catalog.regime_range')
  if (regime === 'session_breakout') return t('strategies.catalog.regime_session_breakout')
  if (regime === 'trend') return t('strategies.catalog.regime_trend')
  return regime
}

const requestClone = (key: string) => {
  if (props.isDirty) {
    pendingCloneKey.value = key
    return
  }
  emit('clone', key)
}

const confirmClone = () => {
  if (!pendingCloneKey.value) return
  emit('clone', pendingCloneKey.value)
  pendingCloneKey.value = null
}
</script>
