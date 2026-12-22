<template>
  <AppModal
    :is-open="isOpen"
    :title="t('strategies.live_wizard.title')"
    :description="t('strategies.live_wizard.subtitle')"
    :close-on-backdrop="false"
    max-width="2xl"
    @close="$emit('close')"
  >
    <div v-if="deployment" class="space-y-4">
      <ol class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <li
          v-for="(label, idx) in stepLabels"
          :key="label"
          :class="[
            'rounded-lg border px-2.5 py-1.5 font-medium text-center transition-colors',
            step === idx + 1
              ? 'border-rose-500 bg-rose-50/80 text-rose-900 dark:bg-rose-950/40 dark:text-rose-100'
              : step > idx + 1
                ? 'border-emerald-300/60 bg-zinc-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-zinc-900/50 dark:text-emerald-300'
                : 'border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400',
          ]"
        >
          {{ label }}
        </li>
      </ol>

      <!-- Step 1: Target Real Account & Broker Symbol Mapping -->
      <div v-if="step === 1" data-testid="live-wizard-step-1" class="space-y-4">
        <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-4 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {{ deployment.name }}
              </p>
              <p class="text-xs text-zinc-500 font-mono">
                {{ canonicalSymbol }} · {{ deployment.timeframe }} · {{ t('strategies.live_wizard.source_demo') }}: {{ sourceDemoAccountRef }}
              </p>
            </div>
            <div class="flex items-center gap-1.5">
              <AppBadge variant="primary" size="xs">{{ t('strategies.execution.mode_broker_demo') }}</AppBadge>
              <AppBadge variant="neutral" size="xs">
                {{ deployment.paperTradesCount }} / {{ deployment.minPaperTrades }}
              </AppBadge>
            </div>
          </div>
        </div>

        <div v-if="eligibleRealAccounts.length === 0">
          <AppEmptyState
            :title="t('strategies.live_wizard.real_account_label')"
            :description="t('strategies.live_wizard.no_real_accounts')"
          />
        </div>
        <div v-else class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              {{ t('strategies.live_wizard.real_account_label') }}
            </label>
            <select
              v-model="targetAccountRef"
              data-testid="live-account-select"
              class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              @change="onAccountSelectChange"
            >
              <option v-for="acc in eligibleRealAccounts" :key="acc.accountRef" :value="acc.accountRef">
                {{ acc.accountRef }} ({{ acc.status }} · Equity {{ acc.equity.toFixed(2) }} · real{{ acc.allowRealExecution ? ' · unlocked' : ' · locked' }})
              </option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AppInput
              :model-value="canonicalSymbol"
              disabled
              :label="t('strategies.live_wizard.canonical_symbol')"
            />
            <div>
              <AppInput
                v-model="targetBrokerSymbol"
                data-testid="live-broker-symbol-input"
                :label="t('strategies.live_wizard.broker_symbol')"
                placeholder="GOLD.pro"
              />
              <div v-if="accountSymbols.length > 0" class="flex flex-wrap gap-1.5 mt-1.5">
                <button
                  v-for="sym in accountSymbols"
                  :key="sym.symbol"
                  type="button"
                  :data-testid="`live-symbol-chip-${sym.symbol}`"
                  :class="[
                    'rounded border px-2 py-0.5 text-[11px] font-mono transition-colors',
                    targetBrokerSymbol.trim().toUpperCase() === sym.symbol.toUpperCase()
                      ? 'border-rose-500 bg-rose-50/70 text-rose-900 dark:bg-rose-950/30 dark:text-rose-100'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300',
                  ]"
                  @click="targetBrokerSymbol = sym.symbol"
                >
                  {{ sym.symbol }}
                </button>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
            <p class="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
              {{ t('strategies.live_wizard.broker_telemetry') }}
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
              {{ loadingSymbols ? 'Loading...' : t('strategies.live_wizard.no_symbol_telemetry') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Step 2: Live Risk Mandate (NO allowMinLotFloorOverride on real accounts) -->
      <div v-else-if="step === 2" data-testid="live-wizard-step-2" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AppInput
            v-model="maxDailyLossUsd"
            type="number"
            step="any"
            min="1"
            data-testid="live-max-daily-loss-input"
            :label="t('strategies.live_wizard.max_daily_loss')"
          />
          <AppInput
            v-model="maxPositionLots"
            type="number"
            step="0.01"
            min="0.01"
            data-testid="live-max-position-lots-input"
            :label="t('strategies.live_wizard.max_position_lots')"
          />
          <AppInput
            v-model="maxOpenPositions"
            type="number"
            min="1"
            max="50"
            data-testid="live-max-open-positions-input"
            :label="t('strategies.live_wizard.max_open_positions')"
          />
          <AppInput
            v-model="maxConsecutiveLosses"
            type="number"
            min="1"
            max="50"
            data-testid="live-max-consecutive-losses-input"
            :label="t('strategies.live_wizard.max_consecutive_losses')"
          />
          <AppInput
            v-model="validDays"
            type="number"
            min="1"
            max="365"
            data-testid="live-valid-days-input"
            :label="t('strategies.live_wizard.valid_days')"
          />
        </div>

        <div class="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-100 space-y-1.5">
          <div class="flex items-center gap-1.5 font-semibold">
            <span>{{ t('strategies.live_wizard.no_auto_resume_title') }}</span>
            <AppHelpTooltip v-bind="getTooltipProps('no_auto_resume')" @learn-more="openGlossary" />
          </div>
          <p>{{ t('strategies.live_wizard.no_auto_resume_desc') }}</p>
        </div>

        <div
          data-testid="live-min-lot-override-disabled-note"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3.5 text-xs text-zinc-600 dark:text-zinc-300"
        >
          {{ t('strategies.live_wizard.min_lot_override_forbidden') }}
        </div>
      </div>

      <!-- Step 3: 8-Check Live Pre-Flight -->
      <div v-else-if="step === 3" data-testid="live-wizard-step-3" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
              {{ t('strategies.live_wizard.preflight_title') }}
            </h4>
            <AppHelpTooltip v-bind="getTooltipProps('allow_real_execution')" @learn-more="openGlossary" />
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-mono text-zinc-600 dark:text-zinc-300">
              {{ t('strategies.live_wizard.sample_progress') }}: {{ deployment.paperTradesCount }} / {{ deployment.minPaperTrades }}
            </span>
            <AppButton
              size="xs"
              variant="subtle"
              data-testid="refresh-live-preflight-btn"
              :loading="loadingPreflight"
              @click="emitLoadPreflight"
            >
              {{ t('strategies.live_wizard.refresh_preflight') }}
            </AppButton>
          </div>
        </div>

        <div
          v-if="unpricedClosuresCount > 0"
          data-testid="live-preflight-unpriced-warning"
          class="rounded-lg border border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-100"
        >
          {{ t('strategies.parity.unpriced_closures_label') }}: <span class="font-mono font-semibold">{{ unpricedClosuresCount }}</span>
        </div>

        <div v-if="livePreflight" class="space-y-2">
          <div
            v-for="chk in livePreflight.checks"
            :key="chk.key"
            :data-testid="`live-preflight-check-${chk.key}`"
            :class="[
              'rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs',
              chk.passed
                ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                : 'border-rose-200 bg-rose-50/60 dark:border-rose-900/60 dark:bg-rose-950/20',
            ]"
          >
            <div class="space-y-0.5">
              <div class="flex items-center gap-2">
                <CheckCircle2 v-if="chk.passed" class="w-4 h-4 text-emerald-500 shrink-0" />
                <AlertTriangle v-else class="w-4 h-4 text-rose-500 shrink-0" />
                <span class="font-medium text-zinc-900 dark:text-zinc-100">{{ chk.label }}</span>
              </div>
              <p v-if="chk.key === 'ea_real_execution_unlocked'" class="pl-6 text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                AllowRealAccountExecution = true
              </p>
              <p v-else-if="chk.key === 'demo_gate_and_parity_passed'" class="pl-6 text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                {{ deployment.paperTradesCount }} / {{ deployment.minPaperTrades }} · unpriced_closures_count={{ unpricedClosuresCount }}
              </p>
            </div>
            <span class="font-mono text-zinc-600 dark:text-zinc-300">{{ chk.detail }}</span>
          </div>
        </div>
        <p v-else class="text-xs text-zinc-500">
          {{ loadingPreflight ? 'Loading...' : t('strategies.live_wizard.preflight_loading_hint') }}
        </p>

        <div v-if="warmupCheckFailed" class="flex items-center justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 p-3">
          <span class="text-xs text-amber-800 dark:text-amber-200">
            {{ livePreflight?.blockingReasons[0] || `${livePreflight?.availableBars ?? 0} / ${livePreflight?.requiredWarmupBars ?? 0}` }}
          </span>
          <AppButton
            size="xs"
            variant="secondary"
            data-testid="live-sync-warmup-btn"
            :loading="syncingWarmup"
            @click="$emit('sync-warmup-candles', deployment.id)"
          >
            {{ t('strategies.live_wizard.sync_warmup_btn') }}
          </AppButton>
        </div>

        <ul
          v-if="livePreflight && livePreflight.blockingReasons.length > 0"
          class="list-disc list-inside text-xs text-rose-600 dark:text-rose-400 space-y-0.5"
        >
          <li v-for="reason in livePreflight.blockingReasons" :key="reason">{{ reason }}</li>
        </ul>
      </div>

      <!-- Step 4: Versioned Legal Risk Disclaimer & LIVE <targetAccountRef> Consent -->
      <div v-else data-testid="live-wizard-step-4" class="space-y-4">
        <div
          v-if="disclaimerVersionMismatch"
          data-testid="disclaimer-mismatch-banner"
          class="rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-100"
        >
          <span>{{ t('strategies.live_wizard.disclaimer_mismatch_banner') }}</span>
          <AppButton size="xs" variant="secondary" @click="$emit('load-disclaimer')">
            {{ t('strategies.live_wizard.refresh_disclaimer') }}
          </AppButton>
        </div>

        <div v-if="disclaimer" class="space-y-3">
          <div class="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/40 dark:bg-rose-950/20 p-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <h4 class="text-sm font-semibold text-rose-900 dark:text-rose-100">
                  {{ localizedTitle }}
                </h4>
                <AppHelpTooltip v-bind="getTooltipProps('live_risk_disclaimer')" @learn-more="openGlossary" />
              </div>
              <AppBadge variant="neutral" size="xs">
                {{ disclaimer.version }} · {{ disclaimer.sha256.slice(0, 12) }}
              </AppBadge>
            </div>
            <p class="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-line">
              {{ localizedBody }}
            </p>
          </div>

          <div class="space-y-2">
            <label
              v-for="clause in disclaimer.requiredClauses"
              :key="clause.key"
              class="flex items-start gap-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 p-2.5 text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer"
            >
              <input
                v-model="clauseChecks[clause.key]"
                type="checkbox"
                :data-testid="`disclaimer-clause-${clause.key}`"
                class="mt-0.5 rounded border-zinc-300 dark:border-zinc-700"
              />
              <span>{{ localizedClauseLabel(clause) }}</span>
            </label>
          </div>

          <AppInput
            v-model="consentPhrase"
            data-testid="live-consent-phrase-input"
            :label="`${t('strategies.live_wizard.consent_phrase_label')} ${expectedConsentPhrase}`"
            :placeholder="expectedConsentPhrase"
          />
        </div>
        <div v-else class="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-300">
          <span>{{ loadingDisclaimer ? 'Loading...' : t('strategies.live_wizard.disclaimer_missing') }}</span>
          <AppButton size="xs" variant="secondary" @click="$emit('load-disclaimer')">
            {{ t('strategies.live_wizard.refresh_disclaimer') }}
          </AppButton>
        </div>
      </div>
    </div>

    <template #footer>
      <AppButton variant="subtle" @click="$emit('close')">
        {{ t('actions.cancel') }}
      </AppButton>
      <AppButton
        v-if="step > 1"
        variant="secondary"
        data-testid="live-wizard-back-btn"
        @click="step = step - 1"
      >
        {{ t('strategies.live_wizard.back') }}
      </AppButton>
      <AppButton
        v-if="step < 4"
        variant="primary"
        data-testid="live-wizard-next-btn"
        :disabled="!canAdvance"
        @click="advanceStep"
      >
        {{ t('strategies.live_wizard.next') }}
      </AppButton>
      <AppButton
        v-else
        variant="danger"
        data-testid="authorize-live-real-btn"
        :loading="submitting"
        :disabled="!canAuthorize"
        @click="submit"
      >
        {{ t('strategies.live_wizard.authorize_btn') }}
      </AppButton>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { AlertTriangle, CheckCircle2 } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { BridgeAccount, BridgeSymbolSpec } from '~/features/mt5-connection'
import type {
  Deployment,
  LiveDisclaimerClause,
  LivePreflightReport,
  LiveRiskDisclaimer,
  ParityDriftReport,
  PromoteLiveInput,
} from '../types'

const props = withDefaults(defineProps<{
  isOpen: boolean
  deployment: Deployment | null
  bridgeAccounts: BridgeAccount[]
  bridgeSymbolsByAccount?: Record<string, BridgeSymbolSpec[]>
  livePreflight?: LivePreflightReport | null
  disclaimer?: LiveRiskDisclaimer | null
  parity?: ParityDriftReport | null
  submitting?: boolean
  loadingSymbols?: boolean
  loadingPreflight?: boolean
  loadingDisclaimer?: boolean
  syncingWarmup?: boolean
  disclaimerVersionMismatch?: boolean
}>(), {
  bridgeSymbolsByAccount: () => ({}),
  livePreflight: null,
  disclaimer: null,
  parity: null,
  submitting: false,
  loadingSymbols: false,
  loadingPreflight: false,
  loadingDisclaimer: false,
  syncingWarmup: false,
  disclaimerVersionMismatch: false,
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'load-account-symbols', accountRef: string): void
  (e: 'load-live-preflight', payload: { deploymentId: string; targetAccountRef: string; targetBrokerSymbol: string }): void
  (e: 'sync-warmup-candles', deploymentId: string): void
  (e: 'load-disclaimer'): void
  (e: 'confirm', payload: { deploymentId: string; mandate: PromoteLiveInput }): void
}>()

const { t, locale } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()

const step = ref(1)
const targetAccountRef = ref('')
const targetBrokerSymbol = ref('')
const maxDailyLossUsd = ref('200')
const maxPositionLots = ref('0.20')
const maxOpenPositions = ref('1')
const maxConsecutiveLosses = ref('5')
const validDays = ref('7')
const clauseChecks = reactive<Record<string, boolean>>({})
const consentPhrase = ref('')

const stepLabels = computed(() => [
  t('strategies.live_wizard.step_1'),
  t('strategies.live_wizard.step_2'),
  t('strategies.live_wizard.step_3'),
  t('strategies.live_wizard.step_4'),
])

const sourceDemoAccountRef = computed(() =>
  props.deployment?.sourceDemoAccountRef || props.deployment?.accountRef || '',
)

const canonicalSymbol = computed(() =>
  props.deployment?.canonicalSymbol || props.deployment?.symbol || '',
)

const eligibleRealAccounts = computed(() =>
  props.bridgeAccounts.filter(
    (a) => a.tradeMode === 'real' && a.accountRef !== sourceDemoAccountRef.value,
  ),
)

const accountSymbols = computed<BridgeSymbolSpec[]>(() =>
  targetAccountRef.value ? (props.bridgeSymbolsByAccount[targetAccountRef.value] ?? []) : [],
)

const matchedSymbolSpec = computed<BridgeSymbolSpec | null>(() => {
  const target = targetBrokerSymbol.value.trim().toUpperCase()
  if (!target) return null
  return accountSymbols.value.find((s) => s.symbol.toUpperCase() === target) ?? null
})

const unpricedClosuresCount = computed(() => props.parity?.unpricedClosuresCount ?? 0)

const suggestBrokerSymbol = (canonical: string, list: BridgeSymbolSpec[], currentBroker = ''): string => {
  const candidates = [canonical, currentBroker].map((s) => s.trim().toUpperCase()).filter(Boolean)
  for (const upper of candidates) {
    const exact = list.find((s) => s.symbol.toUpperCase() === upper)
    if (exact) return exact.symbol
  }
  for (const upper of candidates) {
    const prefix = list.find((s) => s.symbol.toUpperCase().startsWith(upper) || upper.startsWith(s.symbol.toUpperCase()))
    if (prefix) return prefix.symbol
  }
  return currentBroker.trim() || canonical.trim().toUpperCase()
}

const resetClauseChecks = () => {
  for (const key of Object.keys(clauseChecks)) {
    clauseChecks[key] = false
  }
  if (props.disclaimer) {
    for (const clause of props.disclaimer.requiredClauses) {
      clauseChecks[clause.key] = false
    }
  }
}

watch(
  () => [props.isOpen, props.deployment?.id] as const,
  ([open]) => {
    if (!open || !props.deployment) return
    step.value = 1
    maxDailyLossUsd.value = '200'
    maxPositionLots.value = '0.20'
    maxOpenPositions.value = '1'
    maxConsecutiveLosses.value = '5'
    validDays.value = '7'
    consentPhrase.value = ''
    resetClauseChecks()
    const firstReal = eligibleRealAccounts.value[0]?.accountRef ?? ''
    targetAccountRef.value = firstReal
    targetBrokerSymbol.value = suggestBrokerSymbol(
      canonicalSymbol.value,
      firstReal ? (props.bridgeSymbolsByAccount[firstReal] ?? []) : [],
      props.deployment.brokerSymbol ?? '',
    )
    if (firstReal) {
      emit('load-account-symbols', firstReal)
    }
    emit('load-disclaimer')
  },
  { immediate: true },
)

watch(
  () => [props.disclaimer?.version, props.disclaimer?.sha256] as const,
  () => {
    resetClauseChecks()
    consentPhrase.value = ''
  },
)

watch(
  () => props.disclaimerVersionMismatch,
  (mismatch) => {
    if (mismatch) {
      resetClauseChecks()
    }
  },
)

const onAccountSelectChange = () => {
  if (!targetAccountRef.value) return
  consentPhrase.value = ''
  emit('load-account-symbols', targetAccountRef.value)
  targetBrokerSymbol.value = suggestBrokerSymbol(
    canonicalSymbol.value,
    accountSymbols.value,
    props.deployment?.brokerSymbol ?? '',
  )
}

const emitLoadPreflight = () => {
  if (!props.deployment || !targetAccountRef.value || !targetBrokerSymbol.value.trim()) return
  emit('load-live-preflight', {
    deploymentId: props.deployment.id,
    targetAccountRef: targetAccountRef.value,
    targetBrokerSymbol: targetBrokerSymbol.value.trim(),
  })
}

const warmupCheckFailed = computed(() => {
  if (!props.livePreflight) return false
  const chk = props.livePreflight.checks.find((c) => c.key === 'warmup_bars_ready')
  return chk?.passed === false || props.livePreflight.availableBars < props.livePreflight.requiredWarmupBars
})

const preflightReady = computed(() =>
  Boolean(
    props.livePreflight?.ready &&
    props.livePreflight.checks.length >= 8 &&
    props.livePreflight.checks.every((c) => c.passed),
  ),
)

const canAdvance = computed(() => {
  if (step.value === 1) {
    return Boolean(targetAccountRef.value && targetBrokerSymbol.value.trim())
  }
  if (step.value === 2) {
    const consec = Number(maxConsecutiveLosses.value)
    return (
      Number(maxDailyLossUsd.value) > 0 &&
      Number(maxPositionLots.value) > 0 &&
      Number(maxOpenPositions.value) >= 1 &&
      Number(maxOpenPositions.value) <= 50 &&
      consec >= 1 &&
      consec <= 50 &&
      Number(validDays.value) >= 1
    )
  }
  if (step.value === 3) {
    return preflightReady.value
  }
  return false
})

const advanceStep = () => {
  if (!canAdvance.value) return
  if (step.value === 2) {
    step.value = 3
    emitLoadPreflight()
    return
  }
  if (step.value === 3) {
    step.value = 4
    if (!props.disclaimer) emit('load-disclaimer')
    return
  }
  step.value += 1
}

const localizedTitle = computed(() =>
  locale.value === 'es' ? (props.disclaimer?.titleEs ?? '') : (props.disclaimer?.titleEn ?? ''),
)

const localizedBody = computed(() =>
  locale.value === 'es' ? (props.disclaimer?.bodyEs ?? '') : (props.disclaimer?.bodyEn ?? ''),
)

const localizedClauseLabel = (clause: LiveDisclaimerClause): string =>
  locale.value === 'es' ? clause.labelEs : clause.labelEn

const allClausesChecked = computed(() => {
  if (!props.disclaimer || props.disclaimer.requiredClauses.length === 0) return false
  return props.disclaimer.requiredClauses.every((c) => clauseChecks[c.key] === true)
})

const expectedConsentPhrase = computed(() => `LIVE ${targetAccountRef.value}`)

const consentPhraseMatches = computed(() => {
  if (!targetAccountRef.value) return false
  return consentPhrase.value.trim().toLowerCase() === expectedConsentPhrase.value.trim().toLowerCase()
})

const canAuthorize = computed(() =>
  Boolean(
    props.deployment &&
    props.disclaimer &&
    !props.disclaimerVersionMismatch &&
    preflightReady.value &&
    allClausesChecked.value &&
    consentPhraseMatches.value &&
    !props.submitting,
  ),
)

const submit = () => {
  if (!props.deployment || !props.disclaimer || !canAuthorize.value) return
  const days = Math.max(1, Number(validDays.value) || 7)
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
  const brokerSym = targetBrokerSymbol.value.trim()
  emit('confirm', {
    deploymentId: props.deployment.id,
    mandate: {
      expectedTradeMode: 'real',
      targetAccountRef: targetAccountRef.value,
      targetBrokerSymbol: brokerSym,
      maxDailyLossUsd: Number(maxDailyLossUsd.value),
      maxPositionLots: Number(maxPositionLots.value),
      maxOpenPositions: Number(maxOpenPositions.value),
      maxConsecutiveLosses: Number(maxConsecutiveLosses.value),
      allowMinLotFloorOverride: false,
      allowedSymbols: [brokerSym],
      expiresAt,
      consentPhrase: consentPhrase.value.trim(),
      disclaimerAcceptance: {
        disclaimerVersion: props.disclaimer.version,
        disclaimerSha256: props.disclaimer.sha256,
        acceptedClauses: props.disclaimer.requiredClauses.map((c) => c.key),
        acknowledgedAccountRef: targetAccountRef.value,
      },
    },
  })
}
</script>
