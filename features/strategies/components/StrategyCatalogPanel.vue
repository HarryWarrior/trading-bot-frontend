<template>
  <div class="space-y-6">
    <div data-help-id="strategies-catalog" class="dub-card p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5">
            <h2 class="text-section-title text-zinc-950 dark:text-zinc-50">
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

    <div class="dub-card p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-card-title text-zinc-950 dark:text-zinc-50">
            {{ t('strategies.catalog.user_strategies_title') }}
          </h3>
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="catalog-filter-all"
              :class="[
                'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                filterMode === 'all'
                  ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                  : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500',
              ]"
              @click="filterMode = 'all'"
            >
              {{ t('strategies.catalog.filter_all') }} ({{ strategies.length }})
            </button>
            <button
              type="button"
              data-testid="catalog-filter-favorites"
              :class="[
                'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                filterMode === 'favorites'
                  ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100'
                  : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-amber-500',
              ]"
              @click="filterMode = 'favorites'"
            >
              {{ t('strategies.catalog.filter_favorites') }} ★ ({{ favoriteCount }})
            </button>
            <button
              type="button"
              data-testid="catalog-filter-locked"
              :class="[
                'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                filterMode === 'locked'
                  ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                  : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-600',
              ]"
              @click="filterMode = 'locked'"
            >
              {{ t('strategies.catalog.filter_locked') }} ({{ lockedCount }})
            </button>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <AppButton
            size="xs"
            variant="secondary"
            data-testid="catalog-import-json-btn"
            :disabled="runningAction"
            @click="openImportModal"
          >
            <template #startIcon><Upload class="w-3.5 h-3.5" /></template>
            {{ t('strategies.catalog.import_json') }}
          </AppButton>
          <NuxtLink to="/strategies/builder" data-testid="new-custom-strategy-link">
            <AppButton size="xs" variant="primary">
              {{ t('strategies.catalog.new_custom_strategy') }}
            </AppButton>
          </NuxtLink>
        </div>
      </div>
      <AppSkeleton v-if="loadingWorkspace" class="h-24 w-full" />
      <AppEmptyState
        v-else-if="strategies.length === 0"
        :title="t('strategies.catalog.empty_title')"
        :description="t('strategies.catalog.empty_desc')"
      />
      <AppEmptyState
        v-else-if="filteredStrategies.length === 0"
        data-testid="catalog-filtered-empty"
        :title="t('strategies.catalog.empty_filtered_title')"
        :description="t('strategies.catalog.empty_filtered_desc')"
      />
      <div v-else class="divide-y divide-zinc-200/60 dark:divide-white/[0.06]">
        <div
          v-for="s in filteredStrategies"
          :key="s.id"
          :data-testid="`strategy-row-${s.id}`"
          class="py-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer rounded-xl px-2 -mx-2 hover:bg-zinc-100/50 dark:hover:bg-white/[0.03] transition-colors duration-150"
          @click="$emit('select-strategy', s.id)"
        >
          <div class="flex items-start gap-3 min-w-0">
            <button
              type="button"
              :data-testid="`toggle-strategy-favorite-${s.id}`"
              :aria-pressed="Boolean(s.isFavorite)"
              :aria-label="s.isFavorite ? t('strategies.catalog.unfavorite') : t('strategies.catalog.favorite')"
              class="mt-1 text-base leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
              :class="s.isFavorite ? 'text-amber-500 hover:text-amber-600' : 'text-zinc-400 hover:text-amber-500'"
              @click.stop="$emit('toggle-strategy-favorite', { strategyId: s.id, isFavorite: !s.isFavorite })"
            >
              {{ s.isFavorite ? '★' : '☆' }}
            </button>
            <StrategyChartVisual
              variant="compact"
              class="hidden sm:block mt-0.5"
              :archetype="resolveStrategyArchetype(s)"
              :outcome="resolveStrategyOutcome(s.id)"
            />
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-medium text-zinc-900 dark:text-zinc-100">{{ s.name }}</p>
                <AppBadge v-if="s.kind === 'custom_dsl'" variant="info" size="xs">
                  {{ t('strategies.catalog.custom_dsl_badge') }}
                </AppBadge>
                <AppBadge
                  v-if="s.isLocked"
                  variant="success"
                  size="xs"
                  :data-testid="`strategy-locked-badge-${s.id}`"
                  :title="s.lockedReason || ''"
                >
                  <Lock class="w-3 h-3 mr-1 inline" />
                  {{ t('strategies.catalog.locked_badge') }}
                </AppBadge>
              </div>
              <p class="text-xs text-zinc-500 dark:text-zinc-400">
                {{ s.kind === 'custom_dsl' ? (s.blueprintKey || 'custom_dsl') : s.templateKey }}
                <span v-if="s.isLocked && s.lockedReason" class="ml-1.5 text-emerald-700 dark:text-emerald-400">
                  · {{ s.lockedReason }}
                </span>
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
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <AppButton
              size="xs"
              :variant="s.isLocked ? 'subtle' : 'secondary'"
              :data-testid="`toggle-strategy-lock-${s.id}`"
              :disabled="runningAction"
              @click.stop="onToggleLock(s)"
            >
              <template #startIcon>
                <Unlock v-if="s.isLocked" class="w-3.5 h-3.5" />
                <Lock v-else class="w-3.5 h-3.5" />
              </template>
              {{ s.isLocked ? t('strategies.catalog.unlock_btn') : t('strategies.catalog.lock_btn') }}
            </AppButton>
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

    <AppModal
      :is-open="importModalOpen"
      :title="t('strategies.catalog.import_modal_title')"
      :description="t('strategies.catalog.import_modal_desc')"
      max-width="lg"
      @close="importModalOpen = false"
    >
      <div class="space-y-4">
        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.builder.import_file_label') }}
          </label>
          <input
            type="file"
            accept=".json,application/json"
            data-testid="catalog-import-file-input"
            class="block w-full text-xs text-zinc-600 dark:text-zinc-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-zinc-200 dark:file:border-zinc-700 file:text-xs file:font-medium file:bg-zinc-50 dark:file:bg-zinc-900 file:text-zinc-700 dark:file:text-zinc-200 hover:file:bg-zinc-100"
            @change="onImportFileChange"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {{ t('strategies.builder.import_paste_label') }}
          </label>
          <textarea
            v-model="importJsonText"
            rows="10"
            data-testid="catalog-import-textarea"
            :placeholder="t('strategies.builder.import_paste_placeholder')"
            class="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
      </div>

      <template #footer>
        <AppButton size="sm" variant="subtle" @click="importModalOpen = false">
          {{ t('actions.cancel') }}
        </AppButton>
        <AppButton
          size="sm"
          variant="primary"
          data-testid="catalog-import-apply-btn"
          :loading="runningAction"
          :disabled="!importJsonText.trim()"
          @click="applyImportedJson"
        >
          {{ t('strategies.catalog.import_apply_btn') }}
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Download, Lock, Unlock, Upload } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { BacktestRunSummary, Deployment, StrategyTemplate, UserStrategy } from '../types'
import StrategyPresetSelector from './StrategyPresetSelector.vue'
import StrategyPipelineStepper from './StrategyPipelineStepper.vue'
import StrategyChartVisual, { type ChartArchetype, type ChartOutcome } from './StrategyChartVisual.vue'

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
  (e: 'toggle-strategy-favorite', payload: { strategyId: string; isFavorite: boolean }): void
  (e: 'toggle-strategy-lock', payload: { strategyId: string; isLocked: boolean; reason?: string | null }): void
  (e: 'import-strategy-json', rawJson: string): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const selectedTemplateKey = ref('ema_atr_trend')
const strategyName = ref('')
const paramValues = ref<Record<string, number>>({})
const filterMode = ref<'all' | 'favorites' | 'locked'>('all')
const importModalOpen = ref(false)
const importJsonText = ref('')

const favoriteCount = computed(() => props.strategies.filter((s) => Boolean(s.isFavorite)).length)
const lockedCount = computed(() => props.strategies.filter((s) => Boolean(s.isLocked)).length)
const filteredStrategies = computed(() => {
  const base =
    filterMode.value === 'favorites'
      ? props.strategies.filter((s) => Boolean(s.isFavorite))
      : filterMode.value === 'locked'
        ? props.strategies.filter((s) => Boolean(s.isLocked))
        : props.strategies
  return base.slice().sort((a, b) => {
    const favDiff = Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))
    if (favDiff !== 0) return favDiff
    return Number(Boolean(b.isLocked)) - Number(Boolean(a.isLocked))
  })
})

const onToggleLock = (s: UserStrategy) => {
  const nextLocked = !s.isLocked
  emit('toggle-strategy-lock', {
    strategyId: s.id,
    isLocked: nextLocked,
    reason: nextLocked ? t('strategies.catalog.lock_default_reason') : null,
  })
}

const resolveStrategyArchetype = (s: UserStrategy): ChartArchetype => {
  if (s.kind === 'custom_dsl') return 'custom_dsl'
  const key = (s.templateKey || '').toLowerCase()
  if (key.includes('rsi') || key.includes('mean')) return 'mean_reversion'
  if (key.includes('breakout') || key.includes('london')) return 'breakout'
  return 'trend'
}

const resolveStrategyOutcome = (strategyId: string): ChartOutcome => {
  const latest = props.runs.find((r) => r.strategyId === strategyId && r.status === 'completed')
  if (!latest) return 'neutral'
  const netProfit = latest.metrics?.netProfit
  if (typeof netProfit !== 'number') return 'neutral'
  if (netProfit > 0) return 'positive'
  if (netProfit < 0) return 'negative'
  return 'neutral'
}

const openImportModal = () => {
  importJsonText.value = ''
  importModalOpen.value = true
}

const onImportFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement | null
  const file = input?.files?.[0]
  if (!file) return
  importJsonText.value = await file.text()
}

const applyImportedJson = () => {
  if (!importJsonText.value.trim()) return
  emit('import-strategy-json', importJsonText.value)
  importModalOpen.value = false
}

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
