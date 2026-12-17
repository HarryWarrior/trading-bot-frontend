<template>
  <div
    role="alert"
    class="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/35 p-4 text-sm text-rose-800 dark:text-rose-200 space-y-2.5"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="flex items-start gap-2.5 min-w-0">
        <AlertCircle class="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
        <div class="min-w-0 space-y-1">
          <p class="font-medium leading-snug break-words">{{ displayMessage }}</p>
          <div v-if="$slots.default" class="text-xs">
            <slot />
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <AppButton
          v-if="retryable"
          variant="secondary"
          size="xs"
          @click="$emit('retry')"
        >
          <template #startIcon><RefreshCw class="w-3.5 h-3.5" /></template>
          {{ t('errorBanner.retry') }}
        </AppButton>
        <button
          v-if="dismissible"
          type="button"
          class="p-1 rounded-lg text-rose-600/80 dark:text-rose-300/80 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          :aria-label="t('errorBanner.dismiss')"
          @click="$emit('dismiss')"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Always visible Trace ID chip on 5xx / INTERNAL_ERROR / status 0 -->
    <div
      v-if="traceVisibility === 'prominent' && cleanRequestId"
      class="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-200/70 dark:border-rose-800/40"
    >
      <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/80 dark:bg-zinc-900/80 border border-rose-200 dark:border-rose-800/60 font-mono text-xs text-rose-900 dark:text-rose-200">
        <span>{{ t('errorBanner.traceId') }}:</span>
        <span>{{ cleanRequestId }}</span>
      </span>
      <button
        type="button"
        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-white/90 dark:bg-zinc-900 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        @click="handleCopy"
      >
        <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        <Copy v-else class="w-3.5 h-3.5" />
        <span>{{ copied ? t('errorBanner.copied') : t('errorBanner.copy') }}</span>
      </button>
    </div>

    <!-- Subtle collapsible Details toggle on 4xx when requestId is present -->
    <div v-else-if="traceVisibility === 'details' && cleanRequestId" class="pt-0.5">
      <button
        type="button"
        class="inline-flex items-center gap-1 text-xs font-medium text-rose-700/80 dark:text-rose-300/80 hover:text-rose-900 dark:hover:text-rose-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
        :aria-expanded="detailsOpen"
        @click="detailsOpen = !detailsOpen"
      >
        <ChevronUp v-if="detailsOpen" class="w-3.5 h-3.5" />
        <ChevronDown v-else class="w-3.5 h-3.5" />
        <span>{{ t('errorBanner.details') }}</span>
      </button>
      <div
        v-if="detailsOpen"
        class="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400"
      >
        <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/60 dark:bg-zinc-900/60 border border-rose-200/70 dark:border-rose-800/40 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
          <span>{{ t('errorBanner.traceId') }}:</span>
          <span>{{ cleanRequestId }}</span>
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/70 dark:bg-zinc-900/70 border border-rose-200/70 dark:border-rose-800/40 text-zinc-700 dark:text-zinc-300 hover:bg-rose-100/70 dark:hover:bg-rose-900/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          @click="handleCopy"
        >
          <Check v-if="copied" class="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
          <Copy v-else class="w-3 h-3" />
          <span>{{ copied ? t('errorBanner.copied') : t('errorBanner.copy') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { AlertCircle, Check, ChevronDown, ChevronUp, Copy, RefreshCw, X } from 'lucide-vue-next'
import { copyTraceId, resolveTraceVisibility, sanitizeBannerMessage } from '~/composables/errorBanner'
import { useI18n } from '~/composables/useI18n'
import AppButton from './AppButton.vue'

const props = withDefaults(defineProps<{
  message: string
  code?: string | null
  status?: number | null
  requestId?: string | null
  dismissible?: boolean
  retryable?: boolean
}>(), {
  code: null,
  status: null,
  requestId: null,
  dismissible: false,
  retryable: false,
})

defineEmits<{
  (e: 'dismiss'): void
  (e: 'retry'): void
}>()

const { t } = useI18n()
const copied = ref(false)
const detailsOpen = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

const cleanRequestId = computed(() => (typeof props.requestId === 'string' ? props.requestId.trim() : ''))

const traceVisibility = computed(() =>
  resolveTraceVisibility({
    status: props.status,
    code: props.code,
    requestId: props.requestId,
  }),
)

const displayMessage = computed(() => sanitizeBannerMessage(props.message, t('errorBanner.generic')))

const handleCopy = async () => {
  if (!cleanRequestId.value) return
  const ok = await copyTraceId(cleanRequestId.value)
  if (!ok) return
  copied.value = true
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copied.value = false
  }, 2000)
}

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer)
})
</script>
