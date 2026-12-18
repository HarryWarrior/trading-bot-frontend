<template>
  <div class="space-y-6">
    <div data-help-id="strategies-catalog" class="dub-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5">
            <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {{ t('strategies.catalog.title') }}
            </h2>
            <AppHelpTooltip v-bind="getTooltipProps('quantifiability_score')" @learn-more="openGlossary" />
          </div>
          <p class="text-xs text-zinc-500 dark:text-zinc-400">
            {{ t('strategies.catalog.causality_note') }}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <div class="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>SL</span>
            <AppHelpTooltip v-bind="getTooltipProps('sl_mode')" @learn-more="openGlossary" />
            <span>· R:R</span>
            <AppHelpTooltip v-bind="getTooltipProps('target_rr')" @learn-more="openGlossary" />
            <span>· BE</span>
            <AppHelpTooltip v-bind="getTooltipProps('be_trigger_r')" @learn-more="openGlossary" />
            <span>· Trail</span>
            <AppHelpTooltip v-bind="getTooltipProps('trail_mode')" @learn-more="openGlossary" />
            <span>· Spread</span>
            <AppHelpTooltip v-bind="getTooltipProps('max_spread_to_sl_ratio')" @learn-more="openGlossary" />
          </div>
          <AppBadge variant="info" size="xs">{{ catalog.length }} templates</AppBadge>
        </div>
      </div>

      <StrategyPresetSelector
        :catalog="catalog"
        :selected-key="selectedTemplateKey"
        @select="selectTemplate"
      />

      <form class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800" @submit.prevent="submitStrategy">
        <AppInput
          v-model="strategyName"
          :label="t('strategies.catalog.name_label')"
          placeholder="EURUSD Trend M15"
        />
        <AppInput
          v-model="selectedTemplateKey"
          :label="t('strategies.catalog.template_label')"
          disabled
        />
        <div class="flex items-end">
          <AppButton type="submit" variant="primary" :loading="runningAction" :disabled="!strategyName.trim()">
            {{ t('strategies.catalog.create') }}
          </AppButton>
        </div>
      </form>
    </div>

    <div class="dub-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.catalog.user_strategies_title') }}
        </h3>
        <NuxtLink to="/strategies/builder" data-testid="new-custom-strategy-link">
          <AppButton size="xs" variant="primary">
            {{ t('strategies.catalog.new_custom_strategy') }}
          </AppButton>
        </NuxtLink>
      </div>
      <AppSkeleton v-if="loadingWorkspace" class="h-24 w-full" />
      <AppEmptyState
        v-else-if="strategies.length === 0"
        :title="t('strategies.catalog.empty_title')"
        :description="t('strategies.catalog.empty_desc')"
      />
      <div v-else class="divide-y divide-zinc-100 dark:divide-zinc-800">
        <div
          v-for="s in strategies"
          :key="s.id"
          class="py-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer"
          @click="$emit('select-strategy', s.id)"
        >
          <div>
            <div class="flex items-center gap-2">
              <p class="text-sm font-medium text-zinc-900 dark:text-zinc-100">{{ s.name }}</p>
              <AppBadge v-if="s.kind === 'custom_dsl'" variant="info" size="xs">
                {{ t('strategies.catalog.custom_dsl_badge') }}
              </AppBadge>
            </div>
            <p class="text-xs text-zinc-500 dark:text-zinc-400">
              {{ s.kind === 'custom_dsl' ? (s.blueprintKey || 'custom_dsl') : s.templateKey }}
            </p>
            <div class="mt-1.5">
              <StrategyPipelineStepper
                compact
                :strategy-id="s.id"
                :runs="runs"
                :deployments="deployments"
              />
            </div>
          </div>
          <div class="flex items-center gap-2">
            <NuxtLink
              v-if="s.kind === 'custom_dsl'"
              :to="`/strategies/builder?strategyId=${encodeURIComponent(s.id)}${s.activeVersionId ? `&versionId=${encodeURIComponent(s.activeVersionId)}` : ''}`"
              :data-testid="`open-in-builder-${s.id}`"
              @click.stop
            >
              <AppButton size="xs" variant="secondary">
                {{ t('strategies.catalog.open_in_builder') }}
              </AppButton>
            </NuxtLink>
            <AppButton
              size="xs"
              variant="secondary"
              :data-testid="`export-strategy-${s.id}`"
              :loading="exportingStrategyId === s.id"
              @click.stop="$emit('export-strategy', s.id)"
            >
              <template #startIcon><Download class="w-3.5 h-3.5" /></template>
              {{ t('strategies.catalog.export_json') }}
            </AppButton>
            <AppBadge variant="primary" size="xs">
              {{ t('strategies.catalog.active_version') }} v{{ s.activeVersion }}
            </AppBadge>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Download } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { BacktestRunSummary, Deployment, StrategyTemplate, UserStrategy } from '../types'
import StrategyPresetSelector from './StrategyPresetSelector.vue'
import StrategyPipelineStepper from './StrategyPipelineStepper.vue'

const props = withDefaults(defineProps<{
  catalog: StrategyTemplate[]
  strategies: UserStrategy[]
  runs?: BacktestRunSummary[]
  deployments?: Deployment[]
  loadingWorkspace: boolean
  runningAction: boolean
  exportingStrategyId?: string | null
}>(), {
  runs: () => [],
  deployments: () => [],
  exportingStrategyId: null,
})

const emit = defineEmits<{
  (e: 'create-strategy', payload: { name: string; templateKey: string; params: Record<string, number> }): void
  (e: 'select-strategy', strategyId: string): void
  (e: 'export-strategy', strategyId: string): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const selectedTemplateKey = ref('ema_atr_trend')
const strategyName = ref('')
const paramValues = ref<Record<string, number>>({})

const selectTemplate = (tpl: StrategyTemplate) => {
  selectedTemplateKey.value = tpl.key
  paramValues.value = { ...tpl.defaultParams }
}

watch(
  () => props.catalog,
  (list) => {
    if (list.length > 0 && !selectedTemplateKey.value) {
      selectTemplate(list[0])
    } else {
      const match = list.find((c) => c.key === selectedTemplateKey.value)
      if (match && Object.keys(paramValues.value).length === 0) {
        paramValues.value = { ...match.defaultParams }
      }
    }
  },
  { immediate: true },
)

const submitStrategy = () => {
  if (!strategyName.value.trim()) return
  emit('create-strategy', {
    name: strategyName.value.trim(),
    templateKey: selectedTemplateKey.value,
    params: { ...paramValues.value },
  })
  strategyName.value = ''
}
</script>
