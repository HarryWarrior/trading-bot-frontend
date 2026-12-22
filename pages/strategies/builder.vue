<template>
  <div class="max-w-7xl mx-auto p-6 sm:p-10 space-y-6">
    <header class="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            {{ t('strategies.builder.title') }}
          </h1>
          <AppHelpTooltip v-bind="getTooltipProps('custom_dsl_builder')" @learn-more="openGlossary" />
        </div>
        <p class="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {{ t('strategies.builder.subtitle') }}
        </p>
      </div>
      <NuxtLink to="/strategies">
        <AppButton size="sm" variant="secondary">
          <template #startIcon><ArrowLeft class="w-4 h-4" /></template>
          {{ t('strategies.builder.back_to_strategies') }}
        </AppButton>
      </NuxtLink>
    </header>

    <HelpFirstVisitBanner route-key="strategies" />

    <AppErrorBanner
      v-if="error"
      :message="bannerMessage"
      :code="error.code"
      :status="error.status"
      :request-id="error.requestId"
      dismissible
      @dismiss="clearError"
    />

    <StrategyVersionHistoryBar
      :strategy-id="selectedStrategyId"
      :strategy-name="draftName"
      :selected-version-id="selectedVersionId"
      :versions="versions"
      :is-dirty="isDirty"
      :is-locked="isLocked"
      :locked-reason="lockedReason"
      :locking="locking"
      :promotion-readiness="promotionReadiness"
      :checking-promotion="checkingPromotion"
      :exporting="exporting"
      :copied="copiedJson"
      :active-sha256="lastValidation?.definitionSha256 ?? activeVersion?.definitionSha256 ?? null"
      @select-version="selectVersion"
      @check-promotion="checkPromotionReadiness()"
      @new-blank="onNewBlank"
      @export-json="onExportJson"
      @copy-json="onCopyJson"
      @import-json="onImportJson"
      @toggle-lock="onToggleLock"
    />

    <StrategyBlueprintGallery
      :blueprints="catalog?.blueprints ?? []"
      :selected-key="draftBlueprintKey"
      :is-dirty="isDirty"
      :loading="loadingCatalog"
      @clone="cloneBlueprint"
    />

    <AppSkeleton v-if="loadingStrategy" height="h-64" />

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <!-- Left 2/3: Strategy Definition Editor -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Strategy Metadata -->
        <div class="dub-card p-5 space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AppInput
              :model-value="draftName"
              size="sm"
              :label="t('strategies.builder.strategy_name')"
              @update:model-value="setDraftName($event)"
            />
            <AppInput
              :model-value="draftDescription"
              size="sm"
              :label="t('strategies.builder.strategy_desc')"
              @update:model-value="setDraftDescription($event)"
            />
            <div class="space-y-1">
              <label class="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {{ t('strategies.builder.base_timeframe') }}
              </label>
              <select
                :value="draftDefinition.baseTimeframe"
                data-testid="builder-base-timeframe-select"
                class="w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                @change="onBaseTimeframeChange(($event.target as HTMLSelectElement).value as DslTimeframe)"
              >
                <option v-for="tf in timeframeOptions" :key="tf" :value="tf">{{ tf }}</option>
              </select>
            </div>
          </div>

          <AppInput
            :model-value="draftDefinition.supportedSymbols.join(', ')"
            size="sm"
            :label="t('strategies.builder.supported_symbols')"
            placeholder="EURUSD, GBPUSD"
            @update:model-value="onSupportedSymbolsChange($event)"
          />
        </div>

        <!-- Indicators -->
        <StrategyIndicatorList
          :indicators="draftDefinition.indicators"
          :base-timeframe="draftDefinition.baseTimeframe"
          :catalog-indicators="catalog?.indicators ?? []"
          :max-indicators="limits.maxIndicators"
          :errors-by-path="errorsByPath"
          @update:indicators="onIndicatorsUpdate"
        />

        <!-- Causal Rules -->
        <div class="dub-card p-5 space-y-4">
          <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {{ t('strategies.builder.rules_title') }}
          </h2>

          <StrategyRuleGroupEditor
            :node="draftDefinition.rules.longEntry"
            path="rules.long_entry"
            :title="t('strategies.builder.long_entry')"
            :indicators="draftDefinition.indicators"
            :max-depth="limits.maxAstDepth"
            :total-nodes="astStats.nodeCount"
            :max-nodes="limits.maxAstNodes"
            :max-lookback-offset="limits.maxLookbackOffset"
            :errors-by-path="errorsByPath"
            optional
            @update:node="onRuleBranchUpdate('longEntry', $event)"
          />

          <StrategyRuleGroupEditor
            :node="draftDefinition.rules.shortEntry"
            path="rules.short_entry"
            :title="t('strategies.builder.short_entry')"
            :indicators="draftDefinition.indicators"
            :max-depth="limits.maxAstDepth"
            :total-nodes="astStats.nodeCount"
            :max-nodes="limits.maxAstNodes"
            :max-lookback-offset="limits.maxLookbackOffset"
            :errors-by-path="errorsByPath"
            optional
            @update:node="onRuleBranchUpdate('shortEntry', $event)"
          />

          <StrategyRuleGroupEditor
            :node="draftDefinition.rules.longExit"
            path="rules.long_exit"
            :title="t('strategies.builder.long_exit')"
            :indicators="draftDefinition.indicators"
            :max-depth="limits.maxAstDepth"
            :total-nodes="astStats.nodeCount"
            :max-nodes="limits.maxAstNodes"
            :max-lookback-offset="limits.maxLookbackOffset"
            :errors-by-path="errorsByPath"
            optional
            @update:node="onRuleBranchUpdate('longExit', $event)"
          />

          <StrategyRuleGroupEditor
            :node="draftDefinition.rules.shortExit"
            path="rules.short_exit"
            :title="t('strategies.builder.short_exit')"
            :indicators="draftDefinition.indicators"
            :max-depth="limits.maxAstDepth"
            :total-nodes="astStats.nodeCount"
            :max-nodes="limits.maxAstNodes"
            :max-lookback-offset="limits.maxLookbackOffset"
            :errors-by-path="errorsByPath"
            optional
            @update:node="onRuleBranchUpdate('shortExit', $event)"
          />
        </div>

        <!-- Risk & Execution Guards -->
        <StrategyRiskAndGuardsPanel
          :risk-config="draftRiskConfig"
          :execution-guards="draftExecutionGuards"
          :conflict-policy="draftDefinition.conflictPolicy"
          @update:risk-config="updateDraftRiskConfig"
          @update:execution-guards="updateDraftExecutionGuards"
        />
      </div>

      <!-- Right 1/3: Sticky Rule Preview & Actions -->
      <div>
        <StrategyRulePreviewCard
          :validation="lastValidation"
          :validating="validating"
          :saving="saving"
          :launching-backtest="launchingBacktest"
          :is-dirty="isDirty"
          :is-locked="isLocked"
          :locked-reason="lockedReason"
          :next-version-number="nextVersionNumber"
          :node-count="astStats.nodeCount"
          :ast-depth="astStats.astDepth"
          :max-nodes="limits.maxAstNodes"
          :max-depth="limits.maxAstDepth"
          :supported-symbols="draftDefinition.supportedSymbols"
          :base-timeframe="draftDefinition.baseTimeframe"
          :has-valid-rules="hasValidRules"
          @validate="validateNow"
          @save-version="saveVersion"
          @launch-backtest="onLaunchBacktest"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { navigateTo, useRoute } from '#app'
import { ArrowLeft } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import {
  DSL_TIMEFRAMES,
  buildStrategyExportFilename,
  downloadJsonFile,
  serializeStrategyConfigExport,
  useStrategyBuilder,
} from '~/features/strategies'
import type {
  BuilderQuickBacktestParams,
  ConditionNode,
  DslTimeframe,
  IndicatorSpec,
  StrategyRules,
} from '~/features/strategies'

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const route = useRoute()
useHead({ title: 'Custom Strategy Builder' })

const {
  catalog,
  draftName,
  draftDescription,
  draftBlueprintKey,
  draftDefinition,
  draftRiskConfig,
  draftExecutionGuards,
  selectedStrategyId,
  selectedVersionId,
  versions,
  isLocked,
  lockedReason,
  isDirty,
  lastValidation,
  promotionReadiness,
  loadingCatalog,
  loadingStrategy,
  validating,
  saving,
  locking,
  exporting,
  checkingPromotion,
  launchingBacktest,
  error,
  astStats,
  limits,
  errorsByPath,
  activeVersion,
  nextVersionNumber,
  validateNow,
  clearError,
  loadCatalog,
  loadStrategy,
  selectVersion,
  cloneBlueprint,
  resetToBlank,
  setDraftName,
  setDraftDescription,
  updateDraftDefinition,
  updateDraftRiskConfig,
  updateDraftExecutionGuards,
  saveVersion,
  setStrategyLock,
  checkPromotionReadiness,
  launchBacktest,
  exportCurrentConfig,
  importConfigFromJson,
} = useStrategyBuilder({ autoValidate: true })

const copiedJson = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

const timeframeOptions = computed(() =>
  catalog.value?.timeframes?.length ? catalog.value.timeframes : [...DSL_TIMEFRAMES],
)

const hasValidRules = computed(() =>
  Boolean(draftDefinition.value.rules.longEntry || draftDefinition.value.rules.shortEntry),
)

const bannerMessage = computed(() => {
  if (!error.value) return ''
  const base = t('strategies.builder.error_generic')
  if (error.value.status !== null && error.value.status >= 500) return base
  return error.value.message ? `${base} (${error.value.message})` : base
})

const onBaseTimeframeChange = (tf: DslTimeframe) => {
  updateDraftDefinition({ ...draftDefinition.value, baseTimeframe: tf })
}

const onSupportedSymbolsChange = (raw: string) => {
  const symbols = raw
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
  updateDraftDefinition({
    ...draftDefinition.value,
    supportedSymbols: symbols.length > 0 ? symbols : ['EURUSD'],
  })
}

const onIndicatorsUpdate = (indicators: IndicatorSpec[]) => {
  updateDraftDefinition({ ...draftDefinition.value, indicators })
}

const onRuleBranchUpdate = (branch: keyof StrategyRules, node: ConditionNode | null) => {
  updateDraftDefinition({
    ...draftDefinition.value,
    rules: {
      ...draftDefinition.value.rules,
      [branch]: node,
    },
  })
}

const onNewBlank = () => {
  resetToBlank()
  void validateNow()
}

const onLaunchBacktest = async (params: BuilderQuickBacktestParams) => {
  const run = await launchBacktest(params)
  if (run) {
    await navigateTo({ path: '/strategies', query: { tab: 'backtest', runId: run.id } })
  }
}

const onExportJson = async () => {
  const exp = await exportCurrentConfig()
  if (exp) {
    downloadJsonFile(buildStrategyExportFilename(exp), serializeStrategyConfigExport(exp))
  }
}

const onCopyJson = async () => {
  const exp = await exportCurrentConfig()
  if (!exp || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return
  await navigator.clipboard.writeText(serializeStrategyConfigExport(exp))
  copiedJson.value = true
  if (copyTimer !== null) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copiedJson.value = false
    copyTimer = null
  }, 2000)
}

const onImportJson = async (rawJson: string) => {
  await importConfigFromJson(rawJson)
}

const onToggleLock = async (payload: { isLocked: boolean; reason?: string | null }) => {
  await setStrategyLock(payload.isLocked, payload.reason)
}

onBeforeUnmount(() => {
  if (copyTimer !== null) {
    clearTimeout(copyTimer)
    copyTimer = null
  }
})

onMounted(async () => {
  await loadCatalog()
  const strategyId = typeof route.query.strategyId === 'string' ? route.query.strategyId : ''
  const versionId = typeof route.query.versionId === 'string' ? route.query.versionId : ''
  const blueprint = typeof route.query.blueprint === 'string' ? route.query.blueprint : ''

  if (strategyId) {
    await loadStrategy(strategyId, versionId || null)
  } else if (blueprint) {
    await cloneBlueprint(blueprint)
  } else {
    await validateNow()
  }
})
</script>
