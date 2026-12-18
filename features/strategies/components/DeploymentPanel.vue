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
        <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('strategies.execution.title') }}
        </h2>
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
            <option v-for="s in strategies" :key="s.id" :value="s.id">{{ s.name }}</option>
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

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {{ dep.name }} · {{ dep.symbol }} ({{ dep.timeframe }})
            </h3>
            <p class="text-xs text-zinc-500">
              {{ dep.accountRef }} · Paper {{ dep.paperTradesCount }}/{{ dep.minPaperTrades }}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <AppBadge
              v-if="isCustomDslDeployment(dep)"
              :variant="readinessFor(dep)?.paperReady ? 'success' : 'warning'"
              size="xs"
            >
              {{ readinessFor(dep)?.paperReady ? t('strategies.execution.paper_ready_badge') : t('strategies.execution.paper_blocked_badge') }}
            </AppBadge>
            <AppBadge :variant="dep.mode === 'live' ? 'danger' : 'info'" size="xs">{{ dep.mode.toUpperCase() }}</AppBadge>
            <AppBadge :variant="deploymentStatusVariant(dep.status)" size="xs">{{ dep.status }}</AppBadge>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <AppButton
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
            v-if="isCustomDslDeployment(dep)"
            size="sm"
            variant="subtle"
            :loading="checkingPromotionVersionId === dep.strategyVersionId"
            @click="$emit('check-promotion-readiness', { strategyId: dep.strategyId, versionId: dep.strategyVersionId })"
          >
            {{ t('strategies.execution.check_readiness') }}
          </AppButton>
          <AppButton size="sm" variant="subtle" :loading="runningAction" @click="$emit('pause', dep.id)">
            {{ t('strategies.execution.pause') }}
          </AppButton>
          <AppButton size="sm" variant="primary" :loading="runningAction" @click="$emit('step', dep.id)">
            {{ t('strategies.execution.step') }}
          </AppButton>
          <AppButton size="sm" variant="secondary" :loading="runningAction" @click="$emit('reconcile', dep.id)">
            {{ t('strategies.execution.reconcile') }}
          </AppButton>
          <AppButton
            v-if="dep.mode === 'paper'"
            size="sm"
            variant="danger"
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

        <p v-if="dep.mode === 'paper' && !isPromotionEligible(dep)" class="text-xs text-zinc-500">
          {{ t('strategies.execution.promotion_blocked') }}
        </p>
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
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import { deploymentStatusVariant } from '../composables/strategyView'
import { isPromotionEligible } from '../stores/strategies'
import MandateConfirmModal from './MandateConfirmModal.vue'
import type {
  BookMismatch,
  BrokerCapabilities,
  DataQualityStatus,
  Deployment,
  ExecutionEvent,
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
}>(), {
  promotionReadinessByVersion: () => ({}),
  checkingPromotionVersionId: null,
})

const emit = defineEmits<{
  (e: 'create-deployment', payload: { name: string; strategyId: string; symbol: string; timeframe: string; accountRef: string; minPaperTrades: number }): void
  (e: 'start-paper', id: string): void
  (e: 'pause', id: string): void
  (e: 'step', id: string): void
  (e: 'reconcile', id: string): void
  (e: 'promote-live', payload: { id: string; mandate: PromoteLiveInput }): void
  (e: 'load-events', id: string): void
  (e: 'check-promotion-readiness', payload: { strategyId: string; versionId: string }): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const botName = ref('')
const strategyId = ref('')
const symbol = ref('EURUSD')
const accountRef = ref('')
const minPaperTrades = ref('10')
const mandateTarget = ref<Deployment | null>(null)

watch(
  () => props.strategies,
  (list) => {
    if (list.length > 0 && !strategyId.value) strategyId.value = list[0].id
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
  mandateTarget.value = dep
}

const isCustomDslDeployment = (dep: Deployment): boolean => {
  if (dep.strategyKind === 'custom_dsl') return true
  const strat = props.strategies.find((s) => s.id === dep.strategyId)
  return strat?.kind === 'custom_dsl'
}

const readinessFor = (dep: Deployment): PromotionReadiness | null =>
  props.promotionReadinessByVersion[dep.strategyVersionId] ?? null

const isStartPaperBlocked = (dep: Deployment): boolean => {
  if (!isCustomDslDeployment(dep)) return false
  return readinessFor(dep)?.paperReady !== true
}

const confirmPromote = (mandate: PromoteLiveInput) => {
  if (!mandateTarget.value) return
  emit('promote-live', { id: mandateTarget.value.id, mandate })
  mandateTarget.value = null
}
</script>
