<template>
  <div class="dub-card p-4 flex flex-wrap items-center justify-between gap-3" data-testid="strategy-version-history-bar">
    <div class="flex flex-wrap items-center gap-2.5">
      <span class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {{ strategyName || t('strategies.builder.title') }}
      </span>

      <AppBadge :variant="isDirty ? 'warning' : 'success'" size="xs" data-testid="builder-dirty-badge">
        {{ isDirty ? t('strategies.builder.unsaved_badge') : t('strategies.builder.saved_badge') }}
      </AppBadge>

      <div v-if="versions.length > 0" class="flex flex-wrap items-center gap-1">
        <span class="text-[11px] text-zinc-500 dark:text-zinc-400 mr-1">
          {{ t('strategies.builder.version_history') }}:
        </span>
        <button
          v-for="ver in versions"
          :key="ver.id"
          type="button"
          :data-testid="`builder-version-pill-v${ver.versionNumber}`"
          :class="[
            'rounded-full px-2.5 py-0.5 text-xs font-mono font-medium border transition-colors',
            selectedVersionId === ver.id
              ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
              : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-emerald-500',
          ]"
          @click="$emit('select-version', ver.id)"
        >
          v{{ ver.versionNumber }}
        </button>
      </div>

      <AppBadge v-if="shortSha" variant="neutral" size="xs" custom-class="font-mono">
        {{ t('strategies.builder.version_sha') }}: {{ shortSha }}
      </AppBadge>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <AppButton size="xs" variant="subtle" @click="$emit('new-blank')">
        <template #startIcon><FilePlus2 class="w-3.5 h-3.5" /></template>
        {{ t('strategies.builder.new_blank') }}
      </AppButton>

      <div class="inline-flex items-center gap-1">
        <AppButton
          size="xs"
          :variant="promotionReadiness?.paperReady ? 'success' : 'secondary'"
          data-testid="open-promotion-readiness-btn"
          :loading="checkingPromotion"
          @click="openPromotionModal"
        >
          <template #startIcon><ShieldCheck class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.promotion_btn') }}
        </AppButton>
        <AppHelpTooltip v-bind="getTooltipProps('promotion_readiness')" @learn-more="openGlossary" />
      </div>
    </div>

    <!-- Promotion Readiness Modal -->
    <AppModal
      :is-open="modalOpen"
      :title="t('strategies.builder.promotion_title')"
      :description="t('strategies.builder.promotion_desc')"
      max-width="lg"
      @close="modalOpen = false"
    >
      <div class="space-y-4">
        <AppEmptyState
          v-if="!strategyId || !selectedVersionId"
          :title="t('strategies.builder.promotion_paper_blocked')"
          :description="t('strategies.builder.promotion_save_first')"
        />

        <template v-else>
          <AppSkeleton v-if="checkingPromotion" height="h-24" />
          <template v-else-if="promotionReadiness">
            <div class="flex flex-wrap items-center gap-2">
              <AppBadge :variant="promotionReadiness.paperReady ? 'success' : 'warning'" size="sm">
                {{ promotionReadiness.paperReady ? t('strategies.builder.promotion_paper_ready') : t('strategies.builder.promotion_paper_blocked') }}
              </AppBadge>
              <AppBadge :variant="promotionReadiness.liveReady ? 'success' : 'neutral'" size="sm">
                {{ promotionReadiness.liveReady ? t('strategies.builder.promotion_live_ready') : t('strategies.builder.promotion_live_blocked') }}
              </AppBadge>
              <AppBadge v-if="promotionReadiness.matchedRunId" variant="info" size="xs" custom-class="font-mono">
                {{ t('strategies.builder.promotion_matched_run') }}: {{ promotionReadiness.matchedRunId }}
              </AppBadge>
            </div>

            <div class="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <div
                v-for="chk in promotionReadiness.checks"
                :key="chk.key"
                class="p-3 flex items-start justify-between gap-3 text-xs"
              >
                <div class="space-y-0.5">
                  <p class="font-medium text-zinc-900 dark:text-zinc-100">{{ chk.label }}</p>
                  <p class="text-zinc-500 dark:text-zinc-400">{{ chk.detail }}</p>
                </div>
                <AppBadge :variant="chk.passed ? 'success' : 'danger'" size="xs">
                  {{ chk.passed ? 'PASS' : 'FAIL' }}
                </AppBadge>
              </div>
            </div>

            <div
              v-if="promotionReadiness.blockingReasons.length > 0"
              class="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-1 text-xs text-amber-800 dark:text-amber-200"
            >
              <p class="font-semibold">{{ t('strategies.builder.promotion_blocking_title') }}</p>
              <ul class="list-disc list-inside space-y-0.5">
                <li v-for="reason in promotionReadiness.blockingReasons" :key="reason">{{ reason }}</li>
              </ul>
            </div>
          </template>
        </template>
      </div>

      <template #footer>
        <AppButton size="sm" variant="subtle" @click="modalOpen = false">
          {{ t('actions.close') }}
        </AppButton>
        <AppButton
          v-if="strategyId && selectedVersionId"
          size="sm"
          variant="primary"
          :loading="checkingPromotion"
          @click="$emit('check-promotion')"
        >
          {{ t('strategies.builder.promotion_refresh') }}
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { FilePlus2, ShieldCheck } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import type { PromotionReadiness, StrategyVersion } from '../types'

const props = withDefaults(defineProps<{
  strategyId: string | null
  strategyName: string
  selectedVersionId: string | null
  versions: StrategyVersion[]
  isDirty: boolean
  promotionReadiness: PromotionReadiness | null
  checkingPromotion: boolean
  activeSha256?: string | null
}>(), {
  activeSha256: null,
})

const emit = defineEmits<{
  (e: 'select-version', versionId: string): void
  (e: 'check-promotion'): void
  (e: 'new-blank'): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const modalOpen = ref(false)

const shortSha = computed(() => {
  const activeVer = props.versions.find((v) => v.id === props.selectedVersionId)
  const raw = props.activeSha256 || activeVer?.definitionSha256
  return raw ? raw.slice(0, 10) : null
})

const openPromotionModal = () => {
  modalOpen.value = true
  if (props.strategyId && props.selectedVersionId && !props.promotionReadiness) {
    emit('check-promotion')
  }
}
</script>
