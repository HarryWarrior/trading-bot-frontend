<template>
  <div class="space-y-6">
    <div
      v-if="dataQuality.isStale"
      class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4 text-xs text-amber-800 dark:text-amber-200"
    >
      {{ t('strategies.execution.stale_banner') }} ({{ dataQuality.reason }})
    </div>

    <div
      v-if="lastMismatches.length > 0"
      class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-4 text-xs text-rose-800 dark:text-rose-200"
    >
      {{ t('strategies.execution.mismatch_banner') }}
    </div>

    <div data-help-id="strategies-execution" class="dub-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {{ t('strategies.execution.title') }}
          </h2>
          <AppHelpTooltip v-bind="getTooltipProps('broker_demo')" @learn-more="openGlossary" />
        </div>
        <div v-if="capabilities" class="flex items-center gap-1.5">
          <AppBadge variant="info" size="xs">
            {{ capabilities.broker }} · hedging={{ capabilities.closeByTicketRequired }}
          </AppBadge>
          <AppHelpTooltip v-bind="getTooltipProps('hedging_ticket')" @learn-more="openGlossary" />
        </div>
      </div>

      <form class="grid grid-cols-1 md:grid-cols-6 gap-3" @submit.prevent="submitCreate">
        <AppInput v-model="botName" label="Bot Name" placeholder="EURUSD Live Candidate" />
        <div>
          <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">Strategy</label>
          <select
            v-model="strategyId"
            class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          >
            <option v-for="s in sortedStrategies" :key="s.id" :value="s.id">
              {{ s.isFavorite ? '★ ' : '' }}{{ s.name }}{{ s.isLocked ? ' 🔒' : '' }}
            </option>
          </select>
        </div>
        <AppInput v-model="symbol" label="Symbol" />
        <AppInput v-model="accountRef" label="MT5 Account Ref" placeholder="123456@Broker-Demo" />
        <AppInput v-model="minPaperTrades" type="number" label="Min Paper Trades" />
        <div class="flex items-end">
          <AppButton type="submit" variant="primary" :loading="runningAction" :disabled="!botName.trim() || !strategyId || !accountRef.trim()">
            {{ t('strategies.execution.create_btn') }}
          </AppButton>
        </div>
      </form>
    </div>

    <div class="space-y-4">
      <AppEmptyState
        v-if="deployments.length === 0"
        :title="t('strategies.execution.empty_title')"
        :description="t('strategies.execution.empty_desc')"
      />

      <div
        v-for="dep in deployments"
        :key="dep.id"
        class="dub-card p-5 space-y-4"
      >
        <div
          v-if="dep.hasUnresolvedMismatch"
          class="rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200"
        >
          {{ t('strategies.execution.mismatch_banner') }}
        </div>

        <div
          v-if="dep.mode === 'live' && dep.requiresManualResume"
          :data-testid="`manual-resume-banner-${dep.id}`"
          class="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-3"
        >
          <div class="space-y-0.5">
            <div class="flex items-center gap-1.5 font-semibold">
              <span>{{ t('strategies.execution.manual_resume_title') }}</span>
              <AppHelpTooltip v-bind="getTooltipProps('no_auto_resume')" @learn-more="openGlossary" />
            </div>
            <p>{{ t('strategies.execution.manual_resume_desc') }}</p>
          </div>
          <AppButton
            size="sm"
            variant="danger"
            :data-testid="`resume-live-${dep.id}`"
            :loading="runningAction"
            :disabled="killSwitchActive"
            @click="$emit('resume-live', dep.id)"
          >
            {{ t('strategies.execution.resume_live_btn') }}
          </AppButton>
        </div>

        <StrategyPipelineStepper
          compact
          :strategy-id="dep.strategyId"
          :backtested="Boolean(dep.baselineBacktestRunId)"
          :demo-active="dep.mode === 'broker_demo' || dep.mode === 'live'"
          :live-active="dep.mode === 'live'"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-1">
            <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {{ dep.name }} · {{ dep.canonicalSymbol || dep.symbol }}
              <span v-if="dep.brokerSymbol && dep.brokerSymbol !== (dep.canonicalSymbol || dep.symbol)" class="font-mono text-zinc-500">
                → {{ dep.brokerSymbol }}
              </span>
              ({{ dep.timeframe }})
            </h3>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
              <span>{{ dep.accountRef }}</span>
              <span>· {{ dep.paperTradesCount }}/{{ dep.minPaperTrades }}</span>
              <span v-if="dep.magicNumber" class="inline-flex items-center gap-1 font-mono">
                · {{ t('strategies.execution.magic_number') }} {{ dep.magicNumber }}
                <AppHelpTooltip v-bind="getTooltipProps('magic_number')" @learn-more="openGlossary" />
              </span>
              <span v-if="dep.mode === 'broker_demo' || dep.mode === 'live'" class="font-mono text-emerald-700 dark:text-emerald-300">
                · {{ formatRunnerSummary(dep) }}
              </span>
            </div>
            <div
              v-if="dep.mode === 'live'"
              class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-600 dark:text-zinc-300 pt-0.5"
            >
              <span
                v-if="dep.sourceDemoAccountRef"
                :data-testid="`live-lineage-${dep.id}`"
                class="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5"
              >
                {{ t('strategies.execution.promoted_from_demo') }}: {{ dep.sourceDemoAccountRef }} → {{ dep.accountRef }}
              </span>
              <span v-if="dep.liveDisclaimerVersion" class="inline-flex items-center gap-1">
                {{ t('strategies.execution.disclaimer_badge') }}: {{ dep.liveDisclaimerVersion }}
                <span v-if="dep.liveDisclaimerAcceptedAt">({{ formatRunExecutionTime(dep.liveDisclaimerAcceptedAt) }})</span>
                <AppHelpTooltip v-bind="getTooltipProps('live_risk_disclaimer')" @learn-more="openGlossary" />
              </span>
              <span v-if="dep.liveMaxConsecutiveLosses !== null && dep.liveMaxConsecutiveLosses !== undefined">
                {{ t('strategies.execution.max_consecutive_losses_label') }}: {{ dep.liveMaxConsecutiveLosses }}
              </span>
            </div>
            <p v-if="dep.runnerError" class="text-xs text-rose-600 dark:text-rose-400 font-mono">
              {{ dep.runnerError }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <AppBadge
              v-if="isCustomDslDeployment(dep) || readinessFor(dep) !== null"
              :variant="readinessFor(dep)?.paperReady ? 'success' : 'warning'"
              size="xs"
            >
              {{ readinessFor(dep)?.paperReady ? t('strategies.execution.paper_ready_badge') : t('strategies.execution.paper_blocked_badge') }}
            </AppBadge>
            <AppBadge :variant="modeBadgeVariant(dep.mode)" size="xs" :data-testid="`mode-badge-${dep.id}`">
              {{ modeBadgeLabel(dep.mode) }}
            </AppBadge>
            <AppBadge :variant="deploymentStatusVariant(dep.status)" size="xs">{{ dep.status }}</AppBadge>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <AppButton
            v-if="dep.mode === 'paper' || dep.mode === 'sim_paper'"
            size="sm"
            variant="secondary"
            :data-testid="`start-paper-${dep.id}`"
            :loading="runningAction"
            :disabled="isStartPaperBlocked(dep)"
            @click="$emit('start-paper', dep.id)"
          >
            {{ t('strategies.execution.start_paper') }}
          </AppButton>
          <AppButton
            v-if="dep.mode !== 'live'"
            size="sm"
            variant="subtle"
            :data-testid="`check-readiness-${dep.id}`"
            :loading="checkingPromotionVersionId === dep.strategyVersionId"
            @click="$emit('check-promotion-readiness', { strategyId: dep.strategyId, versionId: dep.strategyVersionId, runId: dep.baselineBacktestRunId ?? null })"
          >
            {{ t('strategies.execution.check_readiness') }}
          </AppButton>
          <AppButton size="sm" variant="subtle" :loading="runningAction" @click="$emit('pause', dep.id)">
            {{ t('strategies.execution.pause') }}
          </AppButton>
          <AppButton
            v-if="dep.mode === 'paper' || dep.mode === 'sim_paper'"
            size="sm"
            variant="primary"
            :loading="runningAction"
            @click="$emit('step', dep.id)"
          >
            {{ t('strategies.execution.step') }}
          </AppButton>
          <AppButton size="sm" variant="secondary" :loading="runningAction" @click="$emit('reconcile', dep.id)">
            {{ t('strategies.execution.reconcile') }}
          </AppButton>
          <AppButton
            v-if="dep.mode === 'broker_demo' || dep.mode === 'live'"
            size="sm"
            variant="danger"
            :data-testid="`flatten-${dep.id}`"
            :loading="runningAction"
            @click="$emit('flatten', dep.id)"
          >
            {{ t('strategies.execution.flatten_btn') }}
          </AppButton>
          <AppButton
            v-if="dep.mode !== 'live'"
            size="sm"
            variant="danger"
            :data-testid="`promote-live-${dep.id}`"
            :disabled="!isPromotionEligible(dep)"
            @click="openMandate(dep)"
          >
            {{ t('strategies.execution.promote_live') }}
          </AppButton>
          <AppButton size="sm" variant="subtle" @click="$emit('load-events', dep.id)">
            {{ t('strategies.execution.ledger_title') }}
          </AppButton>
        </div>

        <div v-if="isStartPaperBlocked(dep)" class="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-200 space-y-1">
          <p class="font-medium">{{ t('strategies.execution.custom_dsl_paper_blocked') }}</p>
          <ul v-if="readinessFor(dep)?.blockingReasons.length" class="list-disc list-inside">
            <li v-for="r in readinessFor(dep)!.blockingReasons" :key="r">{{ r }}</li>
          </ul>
        </div>

        <p v-if="dep.mode === 'paper' || dep.mode === 'sim_paper'" class="text-xs text-zinc-500">
          {{ t('strategies.execution.sim_paper_d1_note') }}
        </p>
        <p v-else-if="dep.mode === 'broker_demo' && !isPromotionEligible(dep)" class="text-xs text-zinc-500">
          {{ t('strategies.execution.promotion_blocked') }}
        </p>

        <DeploymentPositionsTable
          v-if="dep.mode === 'broker_demo' || dep.mode === 'live' || dep.openPositions.length > 0 || (dep.positionStates?.length ?? 0) > 0"
          :deployment="dep"
        />

        <DeploymentParityCard
          v-if="dep.mode === 'broker_demo' || dep.mode === 'live'"
          :parity="parityByDeployment[dep.id] ?? null"
          :loading="loadingParityId === dep.id"
          @refresh="$emit('load-parity', dep.id)"
        />
      </div>
    </div>

    <div v-if="selectedEvents.length > 0" class="dub-card p-5 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.execution.ledger_title') }}
        </h3>
        <AppBadge :variant="chainValid ? 'success' : 'danger'" size="xs">
          {{ t('strategies.execution.ledger_valid') }} ({{ chainValid }})
        </AppBadge>
      </div>
      <div class="space-y-2 text-xs font-mono">
        <div
          v-for="ev in selectedEvents"
          :key="ev.id"
          class="p-2 rounded bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex flex-wrap justify-between gap-2"
        >
          <span>#{{ ev.seq }} {{ ev.eventType }}</span>
          <span class="text-zinc-500 truncate max-w-xs">{{ ev.recordHash.slice(0, 16) }}...</span>
        </div>
      </div>
    </div>

    <MandateConfirmModal
      :is-open="mandateTarget !== null"
      :default-symbol="mandateTarget?.symbol || 'EURUSD'"
      :submitting="runningAction"
      @close="mandateTarget = null"
      @confirm="confirmPromote"
    />

    <LivePromotionModal
      :is-open="livePromoTarget !== null"
      :deployment="livePromoTarget"
      :bridge-accounts="bridgeAccounts"
      :bridge-symbols-by-account="bridgeSymbolsByAccount"
      :live-preflight="livePromoTarget ? (livePreflightByDeployment[livePromoTarget.id] ?? null) : null"
      :disclaimer="liveDisclaimer"
      :parity="livePromoTarget ? (parityByDeployment[livePromoTarget.id] ?? null) : null"
      :submitting="runningAction"
      :loading-symbols="loadingSymbols"
      :loading-preflight="loadingLivePreflightId !== null"
      :loading-disclaimer="loadingLiveDisclaimer"
      :syncing-warmup="syncingPreflightId !== null"
      :disclaimer-version-mismatch="disclaimerVersionMismatch"
      @close="closeLivePromo"
      @load-account-symbols="$emit('load-account-symbols', $event)"
      @load-live-preflight="$emit('load-live-preflight', $event)"
      @sync-warmup-candles="$emit('sync-warmup-candles', $event)"
      @load-disclaimer="$emit('load-disclaimer')"
      @confirm="confirmLivePromote"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { BridgeAccount, BridgeSymbolSpec } from '~/features/mt5-connection'
import { deploymentStatusVariant, formatBarCloseCountdown, formatRunExecutionTime } from '../composables/strategyView'
import { isPromotionEligible } from '../stores/strategies'
import MandateConfirmModal from './MandateConfirmModal.vue'
import LivePromotionModal from './LivePromotionModal.vue'
import StrategyPipelineStepper from './StrategyPipelineStepper.vue'
import DeploymentPositionsTable from './DeploymentPositionsTable.vue'
import DeploymentParityCard from './DeploymentParityCard.vue'
import type {
  BookMismatch,
  BrokerCapabilities,
  DataQualityStatus,
  Deployment,
  DeploymentMode,
  ExecutionEvent,
  LivePreflightReport,
  LiveRiskDisclaimer,
  ParityDriftReport,
  PromoteLiveInput,
  PromotionReadiness,
  UserStrategy,
} from '../types'

const props = withDefaults(defineProps<{
  strategies: UserStrategy[]
  deployments: Deployment[]
  selectedEvents: ExecutionEvent[]
  chainValid: boolean
  lastMismatches: BookMismatch[]
  capabilities: BrokerCapabilities | null
  dataQuality: DataQualityStatus
  runningAction: boolean
  promotionReadinessByVersion?: Record<string, PromotionReadiness>
  checkingPromotionVersionId?: string | null
  parityByDeployment?: Record<string, ParityDriftReport>
  loadingParityId?: string | null
  bridgeAccounts?: BridgeAccount[]
  bridgeSymbolsByAccount?: Record<string, BridgeSymbolSpec[]>
  livePreflightByDeployment?: Record<string, LivePreflightReport>
  liveDisclaimer?: LiveRiskDisclaimer | null
  loadingSymbols?: boolean
  loadingLivePreflightId?: string | null
  loadingLiveDisclaimer?: boolean
  syncingPreflightId?: string | null
  disclaimerVersionMismatch?: boolean
  killSwitchActive?: boolean
}>(), {
  promotionReadinessByVersion: () => ({}),
  checkingPromotionVersionId: null,
  parityByDeployment: () => ({}),
  loadingParityId: null,
  bridgeAccounts: () => [],
  bridgeSymbolsByAccount: () => ({}),
  livePreflightByDeployment: () => ({}),
  liveDisclaimer: null,
  loadingSymbols: false,
  loadingLivePreflightId: null,
  loadingLiveDisclaimer: false,
  syncingPreflightId: null,
  disclaimerVersionMismatch: false,
  killSwitchActive: false,
})

const emit = defineEmits<{
  (e: 'create-deployment', payload: { name: string; strategyId: string; symbol: string; timeframe: string; accountRef: string; minPaperTrades: number }): void
  (e: 'start-paper', id: string): void
  (e: 'pause', id: string): void
  (e: 'step', id: string): void
  (e: 'reconcile', id: string): void
  (e: 'flatten', id: string): void
  (e: 'resume-live', id: string): void
  (e: 'load-parity', id: string): void
  (e: 'load-bridge-accounts'): void
  (e: 'load-account-symbols', accountRef: string): void
  (e: 'load-live-preflight', payload: { deploymentId: string; targetAccountRef: string; targetBrokerSymbol: string }): void
  (e: 'sync-warmup-candles', deploymentId: string): void
  (e: 'load-disclaimer'): void
  (e: 'promote-live', payload: { id: string; mandate: PromoteLiveInput }): void
  (e: 'load-events', id: string): void
  (e: 'check-promotion-readiness', payload: { strategyId: string; versionId: string; runId?: string | null }): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const botName = ref('')
const strategyId = ref('')
const symbol = ref('EURUSD')
const accountRef = ref('')
const minPaperTrades = ref('10')
const mandateTarget = ref<Deployment | null>(null)
const livePromoTarget = ref<Deployment | null>(null)
const nowMs = ref(Date.now())
let ticker: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  ticker = setInterval(() => {
    nowMs.value = Date.now()
  }, 1000)
})

onBeforeUnmount(() => {
  if (ticker !== null) {
    clearInterval(ticker)
    ticker = null
  }
})

const sortedStrategies = computed<UserStrategy[]>(() =>
  props.strategies.slice().sort((a, b) => {
    const favDiff = Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))
    if (favDiff !== 0) return favDiff
    return Number(Boolean(b.isLocked)) - Number(Boolean(a.isLocked))
  }),
)

watch(
  () => props.strategies,
  (list) => {
    if (list.length > 0 && !strategyId.value) {
      strategyId.value = sortedStrategies.value[0].id
    }
  },
  { immediate: true },
)

const submitCreate = () => {
  if (!botName.value.trim() || !strategyId.value || !accountRef.value.trim()) return
  emit('create-deployment', {
    name: botName.value.trim(),
    strategyId: strategyId.value,
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: 'M15',
    accountRef: accountRef.value.trim(),
    minPaperTrades: Number(minPaperTrades.value) || 10,
  })
  botName.value = ''
}

const openMandate = (dep: Deployment) => {
  if (dep.mode === 'broker_demo') {
    livePromoTarget.value = dep
    emit('load-bridge-accounts')
    emit('load-parity', dep.id)
    return
  }
  mandateTarget.value = dep
}

const closeLivePromo = () => {
  livePromoTarget.value = null
}

const confirmLivePromote = (payload: { deploymentId: string; mandate: PromoteLiveInput }) => {
  emit('promote-live', { id: payload.deploymentId, mandate: payload.mandate })
}

const isCustomDslDeployment = (dep: Deployment): boolean => {
  if (dep.strategyKind === 'custom_dsl') return true
  const strat = props.strategies.find((s) => s.id === dep.strategyId)
  return strat?.kind === 'custom_dsl'
}

const readinessFor = (dep: Deployment): PromotionReadiness | null =>
  props.promotionReadinessByVersion[dep.strategyVersionId] ?? null

const isStartPaperBlocked = (dep: Deployment): boolean => {
  const readiness = readinessFor(dep)
  if (!isCustomDslDeployment(dep)) {
    return readiness ? readiness.paperReady !== true : false
  }
  return readiness?.paperReady !== true
}

const modeBadgeVariant = (mode: DeploymentMode): 'info' | 'primary' | 'danger' => {
  if (mode === 'live') return 'danger'
  if (mode === 'broker_demo') return 'primary'
  return 'info'
}

const modeBadgeLabel = (mode: DeploymentMode): string => {
  if (mode === 'live') return t('strategies.execution.mode_live_real')
  if (mode === 'broker_demo') return t('strategies.execution.mode_broker_demo')
  return t('strategies.execution.mode_sim_paper')
}

const formatRunnerSummary = (dep: Deployment): string => {
  if (dep.status === 'demo_running' || dep.status === 'live_running') {
    return `${t('strategies.execution.runner_running')} · ${t('strategies.execution.runner_next_close')} ${dep.timeframe} ${formatBarCloseCountdown(dep.timeframe, nowMs.value)}`
  }
  if (dep.status === 'reconciling') return t('strategies.execution.runner_reconciling')
  if (dep.status === 'halted') return t('strategies.execution.runner_halted')
  return t('strategies.execution.runner_paused')
}

watch(
  () => props.deployments,
  (list) => {
    if (!livePromoTarget.value) return
    const updated = list.find((d) => d.id === livePromoTarget.value?.id)
    if (updated?.mode === 'live') {
      livePromoTarget.value = null
    }
  },
  { deep: true },
)

const confirmPromote = (mandate: PromoteLiveInput) => {
  if (!mandateTarget.value) return
  emit('promote-live', { id: mandateTarget.value.id, mandate })
  mandateTarget.value = null
}
</script>
