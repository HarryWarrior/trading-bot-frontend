<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-2"
    >
      <div
        v-if="activeTour && currentStep"
        role="dialog"
        aria-modal="false"
        :aria-label="tourTitle"
        :style="popoverStyle"
        class="fixed z-[65] w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl p-4 space-y-3"
        @keydown.esc="skipTour"
      >
        <!-- Top row: Tour title, step counter, close/skip -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <AppBadge variant="info" size="xs">
              {{ currentStepIndex + 1 }} / {{ activeSteps.length }}
            </AppBadge>
            <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
              {{ tourTitle }}
            </span>
          </div>
          <button
            type="button"
            class="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            :aria-label="t('help.tour.skip')"
            @click="skipTour"
          >
            <X class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <!-- Step Title & Body -->
        <div class="space-y-1.5">
          <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {{ stepTitle }}
          </h3>
          <p class="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {{ stepBody }}
          </p>
        </div>

        <!-- Graceful fallback indicator when DOM anchor is not mounted -->
        <p
          v-if="!position.anchored"
          class="text-[11px] text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800 rounded-lg px-2.5 py-1.5"
        >
          {{ t('help.tour.anchor_fallback') }}
        </p>

        <!-- Optional Glossary Deep-Link -->
        <div v-if="currentStep.topicId" class="pt-0.5">
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded cursor-pointer"
            @click="openGlossary(currentStep.topicId)"
          >
            <BookOpen class="w-3.5 h-3.5" aria-hidden="true" />
            <span>{{ t('help.tour.open_topic') }}</span>
          </button>
        </div>

        <!-- Controls: Skip / Restart / Previous / Next -->
        <div class="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1">
            <AppButton size="xs" variant="subtle" @click="skipTour">
              {{ t('help.tour.skip') }}
            </AppButton>
            <AppButton
              v-if="currentStepIndex > 0"
              size="xs"
              variant="subtle"
              @click="handleRestart"
            >
              <template #startIcon><RotateCcw class="w-3 h-3" aria-hidden="true" /></template>
              {{ t('help.tour.restart') }}
            </AppButton>
          </div>

          <div class="flex items-center gap-1.5">
            <AppButton
              size="xs"
              variant="secondary"
              :disabled="currentStepIndex === 0"
              @click="prevStep"
            >
              <template #startIcon><ChevronLeft class="w-3.5 h-3.5" aria-hidden="true" /></template>
              {{ t('help.tour.prev') }}
            </AppButton>
            <AppButton
              size="xs"
              variant="primary"
              @click="nextStep"
            >
              {{ isLastStep ? t('help.tour.finish') : t('help.tour.next') }}
              <template v-if="!isLastStep" #endIcon><ChevronRight class="w-3.5 h-3.5" aria-hidden="true" /></template>
            </AppButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BookOpen, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '../composables/useContextualHelp'
import { computeTourPopoverPosition, resolveTourAnchorRect, type TourPopoverPosition } from '../utils/tourAnchor'

const { t } = useI18n()
const {
  locale,
  activeTour,
  activeTourDefinition,
  activeSteps,
  currentStep,
  currentStepIndex,
  nextStep,
  prevStep,
  skipTour,
  restartTour,
  openGlossary,
} = useContextualHelp()

const position = ref<TourPopoverPosition>({ anchored: false, top: 24, left: 24 })

const isLastStep = computed(
  () => activeSteps.value.length > 0 && currentStepIndex.value >= activeSteps.value.length - 1,
)
const tourTitle = computed(() =>
  activeTourDefinition.value ? activeTourDefinition.value.title[locale.value] : '',
)
const stepTitle = computed(() => (currentStep.value ? currentStep.value.title[locale.value] : ''))
const stepBody = computed(() => (currentStep.value ? currentStep.value.body[locale.value] : ''))

const updatePosition = async () => {
  await nextTick()
  if (!activeTour.value || !currentStep.value || typeof window === 'undefined') return
  const rect = resolveTourAnchorRect(currentStep.value.targetSelector)
  if (rect && typeof document !== 'undefined') {
    const el = document.querySelector(currentStep.value.targetSelector)
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }
  position.value = computeTourPopoverPosition(rect, window.innerWidth, window.innerHeight)
}

const popoverStyle = computed(() => {
  if (!position.value.anchored) {
    return {
      bottom: '24px',
      right: '24px',
    }
  }
  return {
    top: `${position.value.top}px`,
    left: `${position.value.left}px`,
  }
})

const handleRestart = () => {
  if (activeTour.value) restartTour(activeTour.value)
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && activeTour.value) {
    skipTour()
  }
}

watch([activeTour, currentStepIndex], () => {
  void updatePosition()
})

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', updatePosition)
    window.addEventListener('keydown', handleKeyDown)
  }
  void updatePosition()
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', updatePosition)
    window.removeEventListener('keydown', handleKeyDown)
  }
})
</script>
