<template>
  <div class="dub-card p-4 flex flex-wrap items-center justify-between gap-3" data-testid="strategy-version-history-bar">
    <div class="flex flex-wrap items-center gap-2.5">
      <span class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {{ strategyName || t('strategies.builder.title') }}
      </span>

      <AppBadge :variant="isDirty ? 'warning' : 'success'" size="xs" data-testid="builder-dirty-badge">
        {{ isDirty ? t('strategies.builder.unsaved_badge') : t('strategies.builder.saved_badge') }}
      </AppBadge>

      <AppBadge
        v-if="isLocked"
        variant="success"
        size="xs"
        data-testid="builder-locked-badge"
        :title="lockedReason || ''"
      >
        <Lock class="w-3 h-3 mr-1 inline" />
        {{ t('strategies.builder.locked_badge') }}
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
      <AppButton
        v-if="strategyId"
        size="xs"
        :variant="isLocked ? 'subtle' : 'secondary'"
        data-testid="builder-toggle-lock-btn"
        :loading="locking"
        @click="onToggleLock"
      >
        <template #startIcon>
          <Unlock v-if="isLocked" class="w-3.5 h-3.5" />
          <Lock v-else class="w-3.5 h-3.5" />
        </template>
        {{ isLocked ? t('strategies.builder.unlock_btn') : t('strategies.builder.lock_btn') }}
      </AppButton>

      <AppButton size="xs" variant="subtle" @click="$emit('new-blank')">
        <template #startIcon><FilePlus2 class="w-3.5 h-3.5" /></template>
        {{ t('strategies.builder.new_blank') }}
      </AppButton>

      <div class="inline-flex items-center gap-1.5">
        <AppButton
          size="xs"
          variant="secondary"
          data-testid="builder-export-json-btn"
          :loading="exporting"
          @click="$emit('export-json')"
        >
          <template #startIcon><Download class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.export_json') }}
        </AppButton>

        <AppButton
          size="xs"
          variant="secondary"
          data-testid="builder-copy-json-btn"
          :disabled="exporting"
          @click="$emit('copy-json')"
        >
          <template #startIcon>
            <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-500" />
            <Copy v-else class="w-3.5 h-3.5" />
          </template>
          {{ copied ? t('strategies.builder.copied_json') : t('strategies.builder.copy_json') }}
        </AppButton>

        <AppButton
          size="xs"
          variant="secondary"
          data-testid="builder-import-json-btn"
          @click="openImportModal"
        >
          <template #startIcon><Upload class="w-3.5 h-3.5" /></template>
          {{ t('strategies.builder.import_json') }}
        </AppButton>

        <AppHelpTooltip v-bind="getTooltipProps('strategy_export_json')" @learn-more="openGlossary" />
      </div>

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

    <!-- Import Strategy JSON Modal -->
    <AppModal
      :is-open="importModalOpen"
      :title="t('strategies.builder.import_modal_title')"
      :description="t('strategies.builder.import_modal_desc')"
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
            data-testid="builder-import-file-input"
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
            data-testid="builder-import-textarea"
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
          data-testid="builder-import-apply-btn"
          :disabled="!importJsonText.trim()"
          @click="applyImportedJson"
        >
          {{ t('strategies.builder.import_apply_btn') }}
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, Download, FilePlus2, Lock, ShieldCheck, Unlock, Upload } from 'lucide-vue-next'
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
  exporting?: boolean
  copied?: boolean
  isLocked?: boolean
  lockedReason?: string | null
  locking?: boolean
}>(), {
  activeSha256: null,
  exporting: false,
  copied: false,
  isLocked: false,
  lockedReason: null,
  locking: false,
})

const emit = defineEmits<{
  (e: 'select-version', versionId: string): void
  (e: 'check-promotion'): void
  (e: 'new-blank'): void
  (e: 'export-json'): void
  (e: 'copy-json'): void
  (e: 'import-json', rawJson: string): void
  (e: 'toggle-lock', payload: { isLocked: boolean; reason?: string | null }): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const modalOpen = ref(false)
const importModalOpen = ref(false)
const importJsonText = ref('')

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
  emit('import-json', importJsonText.value)
  importModalOpen.value = false
}

const onToggleLock = () => {
  const nextLocked = !props.isLocked
  emit('toggle-lock', {
    isLocked: nextLocked,
    reason: nextLocked ? t('strategies.catalog.lock_default_reason') : null,
  })
}
</script>
