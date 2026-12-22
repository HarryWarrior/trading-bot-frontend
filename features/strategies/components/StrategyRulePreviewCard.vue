<template>
  <aside class="dub-card p-5 space-y-4 lg:sticky lg:top-6" data-testid="strategy-rule-preview-card">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        {{ t('strategies.builder.preview_title') }}
      </h2>
      <AppBadge v-if="validating" variant="info" size="xs">
        {{ t('strategies.builder.validating') }}
      </AppBadge>
      <AppBadge
        v-else-if="validation"
        :variant="validation.valid ? 'success' : 'danger'"
        size="xs"
        data-testid="builder-validation-badge"
      >
        {{ validation.valid ? t('strategies.builder.valid_badge') : t('strategies.builder.invalid_badge') }}
      </AppBadge>
    </div>

    <!-- Warmup & AST Budget Badges -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs">
        <span class="text-zinc-500 dark:text-zinc-400">{{ t('strategies.builder.warmup_bars') }}:</span>
        <span class="font-mono font-semibold text-zinc-900 dark:text-zinc-100" data-testid="warmup-bars-value">
          {{ validation?.warmupBars ?? warmupBars }}
        </span>
        <AppHelpTooltip v-bind="getTooltipProps('warmup_bars')" @learn-more="openGlossary" />
      </div>

      <AppBadge :variant="nodeCount > maxNodes ? 'danger' : 'neutral'" size="xs">
        {{ t('strategies.builder.nodes_budget') }} {{ validation?.nodeCount ?? nodeCount }} / {{ maxNodes }}
      </AppBadge>
      <AppBadge :variant="astDepth > maxDepth ? 'danger' : 'neutral'" size="xs">
        {{ t('strategies.builder.depth_budget') }} {{ validation?.astDepth ?? astDepth }} / {{ maxDepth }}
      </AppBadge>
    </div>

    <!-- Live Deterministic EN/ES Rule Summary -->
    <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5 text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
      {{ localizedSummary || t('strategies.builder.rule_summary_empty') }}
    </div>

    <!-- Warnings -->
    <div
      v-if="validation && validation.warnings.length > 0"
      class="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-1"
    >
      <p class="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
        {{ t('strategies.builder.warnings_title') }}
      </p>
      <ul class="list-disc list-inside text-xs text-amber-800 dark:text-amber-200 space-y-0.5">
        <li v-for="w in validation.warnings" :key="w">{{ w }}</li>
      </ul>
    </div>

    <!-- Errors -->
    <div
      v-if="validation && validation.errors.length > 0"
      class="rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 p-3 space-y-1"
      data-testid="builder-ast-errors"
    >
      <p class="text-[11px] font-semibold uppercase tracking-wide text-rose-800 dark:text-rose-200">
        {{ t('strategies.builder.errors_title') }} ({{ validation.errors.length }})
      </p>
      <ul class="space-y-1 text-xs text-rose-800 dark:text-rose-200">
        <li v-for="err in validation.errors" :key="`${err.path}-${err.code}`">
          <span class="font-mono text-[11px] font-semibold">{{ err.path }}</span>: {{ err.message }}
        </li>
      </ul>
    </div>

    <!-- Actions -->
    <div class="space-y-2.5 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
      <AppInput
        v-model="versionNotes"
        size="sm"
        :placeholder="t('strategies.builder.version_notes')"
      />

      <div
        v-if="isLocked"
        data-testid="builder-locked-readonly-notice"
        class="rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-2.5 text-xs text-emerald-900 dark:text-emerald-200"
      >
        <p>{{ t('strategies.builder.locked_readonly_notice') }}</p>
        <p v-if="lockedReason" class="mt-1 text-[11px] opacity-80">{{ lockedReason }}</p>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <AppButton
          size="sm"
          variant="secondary"
          data-testid="builder-validate-btn"
          :loading="validating"
          @click="$emit('validate')"
        >
          <template #startIcon><CheckCircle2 class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.validate_btn') }}
        </AppButton>

        <AppButton
          size="sm"
          variant="primary"
          data-testid="builder-save-version-btn"
          :loading="saving"
          :disabled="!hasValidRules || isLocked"
          @click="handleSave"
        >
          <template #startIcon><Save class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.save_version_btn') }} v{{ nextVersionNumber }}
        </AppButton>
      </div>

      <AppButton
        size="sm"
        variant="success"
        block
        data-testid="builder-test-backtester-btn"
        :loading="launchingBacktest"
        :disabled="!hasValidRules"
        @click="openQuickLaunch"
      >
        <template #startIcon><Play class="w-3.5 h-3.5" /></template>
        {{ t('strategies.builder.test_backtester_btn') }}
      </AppButton>
    </div>

    <!-- 2-Click Backtester Quick-Launch Modal -->
    <AppModal
      :is-open="quickLaunchOpen"
      :title="t('strategies.builder.quick_launch_title')"
      :description="t('strategies.builder.quick_launch_desc')"
      @close="quickLaunchOpen = false"
    >
      <div class="space-y-3">
        <p
          v-if="isDirty"
          class="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-200"
        >
          {{ t('strategies.builder.quick_launch_autosave') }}
        </p>

        <div class="grid grid-cols-2 gap-3">
          <AppInput
            v-model="launchSymbol"
            size="sm"
            :label="t('strategies.builder.quick_launch_symbol')"
          />
          <AppInput
            v-model="launchTimeframe"
            size="sm"
            :label="t('strategies.builder.quick_launch_timeframe')"
          />
        </div>
        <AppInput
          v-model="launchBalance"
          type="number"
          step="any"
          size="sm"
          :label="t('strategies.builder.quick_launch_balance')"
        />
        <div class="grid grid-cols-2 gap-3">
          <AppInput
            v-model="launchStartDate"
            type="date"
            size="sm"
            :label="t('strategies.builder.quick_launch_start')"
          />
          <AppInput
            v-model="launchEndDate"
            type="date"
            size="sm"
            :label="t('strategies.builder.quick_launch_end')"
          />
        </div>
      </div>

      <template #footer>
        <AppButton size="sm" variant="subtle" @click="quickLaunchOpen = false">
          {{ t('actions.cancel') }}
        </AppButton>
        <AppButton
          size="sm"
          variant="primary"
          data-testid="quick-launch-confirm-btn"
          :loading="launchingBacktest"
          @click="confirmQuickLaunch"
        >
          {{ t('strategies.builder.quick_launch_confirm') }}
        </AppButton>
      </template>
    </AppModal>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { CheckCircle2, Play, Save } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { BuilderQuickBacktestParams } from '../stores/strategyBuilder'
import type { DslTimeframe, StrategyDslValidation } from '../types'

const props = withDefaults(defineProps<{
  validation: StrategyDslValidation | null
  validating: boolean
  saving: boolean
  launchingBacktest: boolean
  isDirty: boolean
  nextVersionNumber: number
  warmupBars?: number
  nodeCount: number
  astDepth: number
  maxNodes: number
  maxDepth: number
  supportedSymbols: string[]
  baseTimeframe: DslTimeframe
  hasValidRules: boolean
  isLocked?: boolean
  lockedReason?: string | null
}>(), {
  warmupBars: 0,
  isLocked: false,
  lockedReason: null,
})

const emit = defineEmits<{
  (e: 'validate'): void
  (e: 'save-version', notes: string | null): void
  (e: 'launch-backtest', payload: BuilderQuickBacktestParams): void
}>()

const { t, locale } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()

const versionNotes = ref('')
const quickLaunchOpen = ref(false)
const launchSymbol = ref('EURUSD')
const launchTimeframe = ref<string>('M15')
const launchBalance = ref('10000')
const launchStartDate = ref('')
const launchEndDate = ref('')

const localizedSummary = computed(() => {
  if (!props.validation) return ''
  return locale.value === 'es'
    ? (props.validation.ruleSummaryEs || props.validation.ruleSummaryEn)
    : (props.validation.ruleSummaryEn || props.validation.ruleSummaryEs)
})

const handleSave = () => {
  emit('save-version', versionNotes.value.trim() || null)
  versionNotes.value = ''
}

const openQuickLaunch = () => {
  launchSymbol.value = props.supportedSymbols[0] || 'EURUSD'
  launchTimeframe.value = props.baseTimeframe || 'M15'
  quickLaunchOpen.value = true
}

const confirmQuickLaunch = () => {
  emit('launch-backtest', {
    symbol: launchSymbol.value.trim().toUpperCase() || 'EURUSD',
    timeframe: launchTimeframe.value.trim().toUpperCase() || props.baseTimeframe,
    initialBalance: Number(launchBalance.value) || 10000,
    startDate: launchStartDate.value.trim() || null,
    endDate: launchEndDate.value.trim() || null,
  })
  quickLaunchOpen.value = false
}
</script>
