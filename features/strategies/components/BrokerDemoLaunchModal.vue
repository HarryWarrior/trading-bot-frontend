<template>
  <AppModal
    :is-open="isOpen"
    :title="t('strategies.demo_wizard.title')"
    :description="t('strategies.demo_wizard.subtitle')"
    :close-on-backdrop="false"
    max-width="2xl"
    @close="$emit('close')"
  >
    <div v-if="run" class="space-y-4">
      <ol class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <li
          v-for="(label, idx) in stepLabels"
          :key="label"
          :class="[
            'rounded-lg border px-2.5 py-1.5 font-medium text-center transition-colors',
            step === idx + 1
              ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
              : step > idx + 1
                ? 'border-emerald-300/60 bg-zinc-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-zinc-900/50 dark:text-emerald-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400',
          ]"
        >
          {{ label }}
        </li>
      </ol>

      <!-- Step 1: Strategy, Version & Inherited Risk Profile -->
      <div v-if="step === 1" data-testid="wizard-step-1" class="space-y-4">
        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-4 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {{ strategy?.name || run.templateKey || run.strategyId }}
              </p>
              <p class="text-xs text-zinc-500 font-mono">
                {{ run.symbol }} · {{ run.timeframe }} · Run {{ run.id }}
              </p>
            </div>
            <div class="flex items-center gap-1.5">
              <AppBadge variant="info" size="xs">{{ resolvedStrategyKind }}</AppBadge>
              <AppBadge variant="primary" size="xs">v{{ effectiveVersionNumber }}</AppBadge>
            </div>
          </div>
        </div>

        <div
          v-if="needsVersionSave"
          data-testid="version-save-guard"
          class="rounded-xl border border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30 p-4 space-y-3"
        >
          <p class="text-xs font-semibold text-amber-900 dark:text-amber-100">
            {{ t('strategies.demo_wizard.version_guard_title') }}
          </p>
          <p class="text-xs text-amber-800 dark:text-amber-200">
            {{ t('strategies.demo_wizard.version_guard_desc') }}
          </p>
          <AppButton
            size="sm"
            variant="primary"
            data-testid="save-version-continue-btn"
            :loading="submitting"
            @click="handleSaveVersionAndContinue"
          >
            {{ t('strategies.demo_wizard.save_version_prefix') }} v{{ nextVersionNumber }} {{ t('strategies.demo_wizard.and_continue') }}
          </AppButton>
        </div>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
          <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
            {{ t('strategies.demo_wizard.inherited_risk') }}
          </h4>
          <div v-if="effectiveRiskConfig" class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            <div class="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 px-3 py-2">
              <span class="text-zinc-500">SL:</span>
              <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ formatSlSummary(effectiveRiskConfig) }}</span>
            </div>
            <div class="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 px-3 py-2">
              <span class="text-zinc-500">TP:</span>
              <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ formatTpSummary(effectiveRiskConfig) }}</span>
            </div>
            <div class="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 px-3 py-2">
              <span class="text-zinc-500">Sizing:</span>
              <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ formatSizingSummary(effectiveRiskConfig) }}</span>
            </div>
            <div class="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 px-3 py-2">
              <span class="text-zinc-500">BE / Trail:</span>
              <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ formatExitMgmtSummary(effectiveRiskConfig) }}</span>
            </div>
          </div>
          <p v-else class="text-xs text-zinc-500">
            {{ t('strategies.demo_wizard.no_risk_config') }}
          </p>

          <div v-if="effectiveGuards" class="flex flex-wrap gap-3 pt-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
            <span v-if="effectiveGuards.sessionStartUtc !== null && effectiveGuards.sessionEndUtc !== null">
              Session UTC: {{ effectiveGuards.sessionStartUtc }}–{{ effectiveGuards.sessionEndUtc }}
            </span>
            <span v-if="effectiveGuards.maxSpreadPips !== null">
              Max Spread: {{ effectiveGuards.maxSpreadPips }} pips
            </span>
            <span>
              Spread/SL <= {{ effectiveGuards.maxSpreadToSlRatio }}
            </span>
          </div>
        </div>
      </div>

      <!-- Step 2: MT5 Demo Account & Symbol Mapper -->
      <div v-else-if="step === 2" data-testid="wizard-step-2" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AppInput
            v-model="botName"
            data-testid="demo-bot-name-input"
            :label="t('strategies.demo_wizard.bot_name')"
          />
          <AppInput
            v-model="minPaperTrades"
            type="number"
            min="1"
            max="1000"
            data-testid="demo-min-trades-input"
            :label="t('strategies.demo_wizard.min_demo_trades')"
          />
        </div>

        <div v-if="demoAccounts.length === 0">
          <AppEmptyState
            :title="t('strategies.demo_wizard.demo_account_label')"
            :description="t('strategies.demo_wizard.no_demo_accounts')"
          />
        </div>
        <div v-else class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              {{ t('strategies.demo_wizard.demo_account_label') }}
            </label>
            <select
              v-model="selectedAccountRef"
              data-testid="demo-account-select"
              class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              @change="onAccountSelectChange"
            >
              <option v-for="acc in demoAccounts" :key="acc.accountRef" :value="acc.accountRef">
                {{ acc.accountRef }} ({{ acc.status }} · Equity {{ acc.equity.toFixed(2) }})
              </option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AppInput
              :model-value="run.symbol"
              disabled
              :label="t('strategies.demo_wizard.canonical_symbol')"
            />
            <div>
              <AppInput
                v-model="brokerSymbol"
                data-testid="broker-symbol-input"
                :label="t('strategies.demo_wizard.broker_symbol')"
                placeholder="GOLD"
              />
              <div v-if="accountSymbols.length > 0" class="flex flex-wrap gap-1.5 mt-1.5">
                <button
                  v-for="sym in accountSymbols"
                  :key="sym.symbol"
                  type="button"
                  :data-testid="`symbol-chip-${sym.symbol}`"
                  :class="[
                    'rounded border px-2 py-0.5 text-[11px] font-mono transition-colors',
                    brokerSymbol.trim().toUpperCase() === sym.symbol.toUpperCase()
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300',
                  ]"
                  @click="brokerSymbol = sym.symbol"
                >
                  {{ sym.symbol }}
                </button>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
            <p class="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
              {{ t('strategies.demo_wizard.broker_telemetry') }}
            </p>
            <div v-if="matchedSymbolSpec" class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div>
                <span class="text-zinc-500">Contract:</span>
                <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ matchedSymbolSpec.contractSize }}</span>
              </div>
              <div>
                <span class="text-zinc-500">Tick Val:</span>
                <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ matchedSymbolSpec.tickValue }}</span>
              </div>
              <div>
                <span class="text-zinc-500">Spread pts:</span>
                <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ matchedSymbolSpec.spreadPoints }}</span>
              </div>
              <div>
                <span class="text-zinc-500">Vol min/step:</span>
                <span class="ml-1 text-zinc-900 dark:text-zinc-100">{{ matchedSymbolSpec.volumeMin }}/{{ matchedSymbolSpec.volumeStep }}</span>
              </div>
            </div>
            <p v-else class="text-xs text-zinc-500">
              {{ loadingSymbols ? 'Loading...' : t('strategies.demo_wizard.no_symbol_telemetry') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Step 3: Demo Mandate & D2 Min-Lot Override -->
      <div v-else-if="step === 3" data-testid="wizard-step-3" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AppInput
            v-model="maxDailyLossUsd"
            type="number"
            step="any"
            :label="t('strategies.demo_wizard.max_daily_loss')"
          />
          <AppInput
            v-model="maxPositionLots"
            type="number"
            step="0.01"
            :label="t('strategies.demo_wizard.max_position_lots')"
          />
          <AppInput
            v-model="maxOpenPositions"
            type="number"
            min="1"
            :label="t('strategies.demo_wizard.max_open_positions')"
          />
          <AppInput
            v-model="maxConsecutiveLosses"
            type="number"
            min="1"
            :label="t('strategies.demo_wizard.max_consecutive_losses')"
          />
        </div>

        <label class="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
          <input
            v-model="autoPauseOnBreach"
            type="checkbox"
            class="mt-0.5 rounded border-zinc-300 dark:border-zinc-700"
          />
          <span>{{ t('strategies.demo_wizard.auto_pause_breach') }}</span>
        </label>

        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3.5 space-y-1">
          <label class="flex items-start gap-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer">
            <input
              v-model="allowMinLotFloorOverride"
              type="checkbox"
              data-testid="allow-min-lot-override-toggle"
              class="mt-0.5 rounded border-zinc-300 dark:border-zinc-700"
            />
            <span>{{ t('strategies.demo_wizard.allow_min_lot_override') }}</span>
          </label>
          <p class="text-[11px] text-zinc-500 pl-6">
            {{ t('strategies.demo_wizard.allow_min_lot_hint') }}
          </p>
        </div>
      </div>

      <!-- Step 4: 7-Check Live Pre-Flight & Warmup Sync -->
      <div v-else data-testid="wizard-step-4" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
            {{ t('strategies.demo_wizard.preflight_title') }}
          </h4>
          <div class="flex items-center gap-2">
            <span v-if="preflight" class="text-xs font-mono text-zinc-600 dark:text-zinc-300">
              {{ t('strategies.demo_wizard.warmup_progress') }}: {{ preflight.availableBars }} / {{ preflight.requiredWarmupBars }}
            </span>
            <AppButton
              v-if="activeDeploymentId"
              size="xs"
              variant="subtle"
              data-testid="refresh-preflight-btn"
              :loading="loadingPreflight"
              @click="$emit('refresh-preflight', activeDeploymentId)"
            >
              {{ t('strategies.demo_wizard.refresh_preflight') }}
            </AppButton>
          </div>
        </div>

        <div v-if="preflight" class="space-y-2">
          <div
            v-for="chk in preflight.checks"
            :key="chk.key"
            :data-testid="`preflight-check-${chk.key}`"
            :class="[
              'rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs',
              chk.passed
                ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                : 'border-rose-200 bg-rose-50/60 dark:border-rose-900/60 dark:bg-rose-950/20',
            ]"
          >
            <div class="flex items-center gap-2">
              <CheckCircle2 v-if="chk.passed" class="w-4 h-4 text-emerald-500 shrink-0" />
              <AlertTriangle v-else class="w-4 h-4 text-rose-500 shrink-0" />
              <span class="font-medium text-zinc-900 dark:text-zinc-100">{{ chk.label }}</span>
            </div>
            <span class="font-mono text-zinc-600 dark:text-zinc-300">{{ chk.detail }}</span>
          </div>
        </div>

        <div v-if="warmupCheckFailed && activeDeploymentId" class="flex items-center justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 p-3">
          <span class="text-xs text-amber-800 dark:text-amber-200">
            {{ preflight?.blockingReasons[0] || `${preflight?.availableBars ?? 0} / ${preflight?.requiredWarmupBars ?? 0}` }}
          </span>
          <AppButton
            size="xs"
            variant="secondary"
            data-testid="sync-warmup-candles-btn"
            :loading="syncingWarmup"
            @click="$emit('sync-warmup-candles', activeDeploymentId)"
          >
            {{ t('strategies.demo_wizard.sync_warmup_btn') }}
          </AppButton>
        </div>

        <ul
          v-if="preflight && preflight.blockingReasons.length > 0"
          class="list-disc list-inside text-xs text-rose-600 dark:text-rose-400 space-y-0.5"
        >
          <li v-for="reason in preflight.blockingReasons" :key="reason">{{ reason }}</li>
        </ul>
      </div>
    </div>

    <template #footer>
      <AppButton variant="subtle" @click="$emit('close')">
        {{ t('actions.cancel') }}
      </AppButton>
      <AppButton
        v-if="step > 1"
        variant="secondary"
        data-testid="wizard-back-btn"
        @click="step = step - 1"
      >
        {{ t('strategies.demo_wizard.back') }}
      </AppButton>
      <AppButton
        v-if="step < 3"
        variant="primary"
        data-testid="wizard-next-btn"
        :disabled="step === 1 ? needsVersionSave : !canAdvanceFromStep2"
        @click="step = step + 1"
      >
        {{ t('strategies.demo_wizard.next') }}
      </AppButton>
      <AppButton
        v-else-if="step === 3"
        variant="primary"
        data-testid="run-preflight-btn"
        :loading="submitting || loadingPreflight"
        :disabled="!canSubmitMandate"
        @click="handlePreparePreflight"
      >
        {{ t('strategies.demo_wizard.run_preflight') }}
      </AppButton>
      <AppButton
        v-else
        variant="primary"
        data-testid="launch-broker-demo-btn"
        :loading="submitting"
        :disabled="!canLaunch"
        @click="handleLaunchDemo"
      >
        {{ t('strategies.demo_wizard.launch_demo') }}
      </AppButton>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { AlertTriangle, CheckCircle2 } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import type { BridgeAccount, BridgeSymbolSpec } from '~/features/mt5-connection'
import type {
  BacktestRunDetail,
  BacktestRunSummary,
  ExecutionGuards,
  PreflightReport,
  RiskConfig,
  StartBrokerDemoInput,
  StrategyVersion,
  UserStrategy,
} from '../types'

const props = withDefaults(defineProps<{
  isOpen: boolean
  run: BacktestRunSummary | BacktestRunDetail | null
  strategy?: UserStrategy | null
  pinnedVersion?: StrategyVersion | null
  bridgeAccounts: BridgeAccount[]
  bridgeSymbolsByAccount?: Record<string, BridgeSymbolSpec[]>
  activeDeploymentId?: string | null
  preflight?: PreflightReport | null
  submitting?: boolean
  loadingSymbols?: boolean
  loadingPreflight?: boolean
  syncingWarmup?: boolean
  versionSaveRequired?: boolean
}>(), {
  strategy: null,
  pinnedVersion: null,
  bridgeSymbolsByAccount: () => ({}),
  activeDeploymentId: null,
  preflight: null,
  submitting: false,
  loadingSymbols: false,
  loadingPreflight: false,
  syncingWarmup: false,
  versionSaveRequired: false,
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save-version-and-continue', payload: {
    strategyId: string
    params: Record<string, number>
    notes: string | null
    riskConfig: RiskConfig | null
    executionGuards: ExecutionGuards | null
  }): void
  (e: 'load-account-symbols', accountRef: string): void
  (e: 'prepare-preflight', payload: {
    runId: string
    strategyId: string
    strategyVersionId: string
    symbol: string
    timeframe: string
    accountRef: string
    name: string
    brokerSymbol: string
    minPaperTrades: number
    allowMinLotFloorOverride: boolean
    riskConfig: RiskConfig | null
    executionGuards: ExecutionGuards | null
    usedSavedOverrideVersion: boolean
  }): void
  (e: 'refresh-preflight', deploymentId: string): void
  (e: 'sync-warmup-candles', deploymentId: string): void
  (e: 'launch-demo', payload: { deploymentId: string; mandate: StartBrokerDemoInput }): void
}>()

const { t } = useI18n()

const step = ref(1)
const botName = ref('')
const minPaperTrades = ref('20')
const selectedAccountRef = ref('')
const brokerSymbol = ref('')
const maxDailyLossUsd = ref('250')
const maxPositionLots = ref('0.50')
const maxOpenPositions = ref('2')
const maxConsecutiveLosses = ref('4')
const autoPauseOnBreach = ref(true)
const allowMinLotFloorOverride = ref(false)
const usedSavedOverrideVersion = ref(false)

const stepLabels = computed(() => [
  t('strategies.demo_wizard.step_1'),
  t('strategies.demo_wizard.step_2'),
  t('strategies.demo_wizard.step_3'),
  t('strategies.demo_wizard.step_4'),
])

const runDetail = computed<BacktestRunDetail | null>(() => {
  if (!props.run) return null
  return 'params' in props.run ? props.run : null
})

const resolvedStrategyKind = computed(() =>
  props.run?.strategyKind ?? props.strategy?.kind ?? (props.run?.templateKey ? 'template' : 'custom_dsl'),
)

const effectiveVersionNumber = computed(() =>
  props.pinnedVersion?.versionNumber ?? props.strategy?.activeVersion ?? 1,
)

const nextVersionNumber = computed(() => effectiveVersionNumber.value + 1)

const effectiveRiskConfig = computed<RiskConfig | null>(
  () => runDetail.value?.riskConfig ?? props.pinnedVersion?.riskConfig ?? null,
)

const effectiveGuards = computed<ExecutionGuards | null>(
  () => runDetail.value?.executionGuards ?? props.pinnedVersion?.executionGuards ?? null,
)

const hasParamDrift = computed(() => {
  const runParams = runDetail.value?.params
  const verParams = props.pinnedVersion?.params
  if (!runParams || !verParams) return false
  const runKeys = Object.keys(runParams)
  const verKeys = Object.keys(verParams)
  if (runKeys.length === 0) return false
  if (runKeys.length !== verKeys.length) return true
  return runKeys.some((k) => Number(runParams[k]) !== Number(verParams[k]))
})

const needsVersionSave = computed(() =>
  Boolean(props.versionSaveRequired || (!usedSavedOverrideVersion.value && hasParamDrift.value)),
)

const demoAccounts = computed(() =>
  props.bridgeAccounts.filter((a) => a.tradeMode === 'demo'),
)

const accountSymbols = computed<BridgeSymbolSpec[]>(() =>
  selectedAccountRef.value ? (props.bridgeSymbolsByAccount[selectedAccountRef.value] ?? []) : [],
)

const matchedSymbolSpec = computed<BridgeSymbolSpec | null>(() => {
  const target = brokerSymbol.value.trim().toUpperCase()
  if (!target) return null
  return accountSymbols.value.find((s) => s.symbol.toUpperCase() === target) ?? null
})

const suggestBrokerSymbol = (canonical: string, list: BridgeSymbolSpec[]): string => {
  const upper = canonical.trim().toUpperCase()
  if (!upper) return ''
  const exact = list.find((s) => s.symbol.toUpperCase() === upper)
  if (exact) return exact.symbol
  const prefix = list.find((s) => s.symbol.toUpperCase().startsWith(upper) || upper.startsWith(s.symbol.toUpperCase()))
  return prefix?.symbol ?? upper
}

watch(
  () => [props.isOpen, props.run?.id] as const,
  ([open]) => {
    if (!open || !props.run) return
    step.value = 1
    usedSavedOverrideVersion.value = false
    botName.value = `${props.strategy?.name || props.run.templateKey || 'Bot'} · ${props.run.symbol} ${props.run.timeframe} Demo`
    minPaperTrades.value = '20'
    allowMinLotFloorOverride.value = false
    autoPauseOnBreach.value = true
    maxDailyLossUsd.value = '250'
    maxPositionLots.value = '0.50'
    maxOpenPositions.value = '2'
    maxConsecutiveLosses.value = '4'
    const firstDemo = demoAccounts.value[0]?.accountRef ?? ''
    selectedAccountRef.value = firstDemo
    brokerSymbol.value = suggestBrokerSymbol(
      props.run.symbol,
      firstDemo ? (props.bridgeSymbolsByAccount[firstDemo] ?? []) : [],
    )
    if (firstDemo) {
      emit('load-account-symbols', firstDemo)
    }
  },
  { immediate: true },
)

watch(
  () => props.versionSaveRequired,
  (required) => {
    if (required) {
      step.value = 1
    }
  },
)

const onAccountSelectChange = () => {
  if (!selectedAccountRef.value) return
  emit('load-account-symbols', selectedAccountRef.value)
  if (props.run) {
    brokerSymbol.value = suggestBrokerSymbol(props.run.symbol, accountSymbols.value)
  }
}

const canAdvanceFromStep2 = computed(() =>
  Boolean(selectedAccountRef.value && brokerSymbol.value.trim() && botName.value.trim()),
)

const canSubmitMandate = computed(() =>
  Number(maxDailyLossUsd.value) > 0 &&
  Number(maxPositionLots.value) > 0 &&
  Number(maxOpenPositions.value) >= 1 &&
  Number(maxConsecutiveLosses.value) >= 1,
)

const warmupCheckFailed = computed(() => {
  if (!props.preflight) return false
  const check = props.preflight.checks.find((c) => c.key === 'warmup_bars_ready')
  return check?.passed === false || props.preflight.availableBars < props.preflight.requiredWarmupBars
})

const canLaunch = computed(() =>
  Boolean(
    props.activeDeploymentId &&
    props.preflight?.ready &&
    props.preflight.checks.length >= 7 &&
    props.preflight.checks.every((c) => c.passed) &&
    !props.submitting,
  ),
)

const handleSaveVersionAndContinue = () => {
  if (!props.run) return
  usedSavedOverrideVersion.value = true
  emit('save-version-and-continue', {
    strategyId: props.run.strategyId,
    params: { ...(runDetail.value?.params ?? {}) },
    notes: `Saved override from backtest ${props.run.id}`,
    riskConfig: effectiveRiskConfig.value,
    executionGuards: effectiveGuards.value,
  })
}

const handlePreparePreflight = () => {
  if (!props.run || !canSubmitMandate.value) return
  step.value = 4
  emit('prepare-preflight', {
    runId: props.run.id,
    strategyId: props.run.strategyId,
    strategyVersionId: props.pinnedVersion?.id ?? props.run.strategyVersionId,
    symbol: props.run.symbol,
    timeframe: props.run.timeframe,
    accountRef: selectedAccountRef.value,
    name: botName.value.trim(),
    brokerSymbol: brokerSymbol.value.trim(),
    minPaperTrades: Math.max(1, Number(minPaperTrades.value) || 20),
    allowMinLotFloorOverride: allowMinLotFloorOverride.value,
    riskConfig: effectiveRiskConfig.value,
    executionGuards: effectiveGuards.value,
    usedSavedOverrideVersion: usedSavedOverrideVersion.value,
  })
}

const handleLaunchDemo = () => {
  if (!props.activeDeploymentId || !canLaunch.value) return
  emit('launch-demo', {
    deploymentId: props.activeDeploymentId,
    mandate: {
      maxDailyLossUsd: Number(maxDailyLossUsd.value),
      maxPositionLots: Number(maxPositionLots.value),
      maxOpenPositions: Number(maxOpenPositions.value),
      maxConsecutiveLosses: Number(maxConsecutiveLosses.value),
      autoPauseOnBreach: autoPauseOnBreach.value,
      allowMinLotFloorOverride: allowMinLotFloorOverride.value,
    },
  })
}

const formatSlSummary = (rc: RiskConfig): string =>
  rc.slMode === 'pips' ? `${rc.slMode} (${rc.slPips ?? '—'} pips)` : `${rc.slMode} (${rc.slAtrMult ?? '—'}x ATR)`

const formatTpSummary = (rc: RiskConfig): string => {
  if (rc.tpMode === 'pips') return `${rc.tpMode} (${rc.tpPips ?? '—'} pips)`
  if (rc.tpMode === 'atr_multiple') return `${rc.tpMode} (${rc.tpAtrMult ?? '—'}x ATR)`
  return `${rc.tpMode} (${rc.targetRr ?? '—'}R)`
}

const formatSizingSummary = (rc: RiskConfig): string => {
  if (rc.sizingMode === 'risk_pct_equity') return `${rc.sizingMode} (${rc.riskPct ?? '—'}%)`
  if (rc.sizingMode === 'risk_usd_fixed') return `${rc.sizingMode} ($${rc.riskUsd ?? '—'})`
  return `${rc.sizingMode} (${rc.fixedLots ?? '—'} lots)`
}

const formatExitMgmtSummary = (rc: RiskConfig): string => {
  const be = rc.beTriggerR !== null ? `BE @ ${rc.beTriggerR}R (+${rc.beOffsetPips}p)` : 'BE off'
  let trail = 'Trail none'
  if (rc.trailMode === 'atr') trail = `ATR trail (${rc.trailAtrMult ?? '—'}x)`
  else if (rc.trailMode === 'r_multiple') trail = `R trail (${rc.trailRMult ?? '—'}R)`
  return `${be} · ${trail}`
}
</script>
