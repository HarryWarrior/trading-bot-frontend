<template>
  <span
    ref="rootRef"
    class="relative inline-flex items-center align-middle"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <button
      type="button"
      class="inline-flex items-center justify-center w-4 h-4 rounded-full text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
      :aria-label="resolvedAriaLabel"
      :aria-expanded="isOpen ? 'true' : 'false'"
      :aria-controls="isOpen ? popoverId : undefined"
      aria-haspopup="dialog"
      @click.stop="togglePinned"
      @keydown.enter.prevent.stop="togglePinned"
      @keydown.space.prevent.stop="togglePinned"
      @keydown.escape.stop="close"
    >
      <slot>
        <HelpCircle class="w-3.5 h-3.5" aria-hidden="true" />
      </slot>
    </button>

    <div
      v-if="isOpen"
      :id="popoverId"
      role="dialog"
      :aria-label="title"
      :class="[
        'absolute z-[80] w-72 max-w-[85vw] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3.5 text-left shadow-xl',
        placementClasses,
      ]"
      @click.stop
      @keydown.escape.stop="close"
    >
      <div class="flex items-start justify-between gap-2 mb-1.5">
        <p class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
          {{ title }}
        </p>
        <button
          type="button"
          class="p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          aria-label="Close"
          @click="close"
        >
          <X class="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <p class="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-normal">
        {{ body }}
      </p>

      <div
        v-if="formula"
        class="mt-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 px-2.5 py-1.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 break-words"
      >
        {{ formula }}
      </div>

      <p
        v-if="example"
        class="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug border-l-2 border-emerald-500/60 pl-2"
      >
        {{ example }}
      </p>

      <div v-if="topicId" class="mt-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
        <button
          type="button"
          class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded px-1 py-0.5 cursor-pointer"
          @click="handleLearnMore"
        >
          <span>{{ learnMoreLabel }}</span>
          <ArrowRight class="w-3 h-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, HelpCircle, X } from 'lucide-vue-next'

let tooltipSequence = 0

const props = withDefaults(
  defineProps<{
    title: string
    body: string
    formula?: string
    example?: string
    topicId?: string
    placement?: 'top' | 'bottom' | 'left' | 'right'
    learnMoreLabel?: string
    ariaLabel?: string
  }>(),
  {
    formula: '',
    example: '',
    topicId: '',
    placement: 'top',
    learnMoreLabel: 'Learn more',
    ariaLabel: '',
  },
)

const emit = defineEmits<{
  (e: 'learn-more', topicId: string): void
}>()

const popoverId = `app-help-tooltip-${++tooltipSequence}`
const rootRef = ref<HTMLElement | null>(null)
const isHovered = ref(false)
const isPinned = ref(false)
let hoverTimer: ReturnType<typeof setTimeout> | null = null

const isOpen = computed(() => isPinned.value || isHovered.value)
const resolvedAriaLabel = computed(() => props.ariaLabel || `Help: ${props.title}`)

const placementClasses = computed(() => {
  switch (props.placement) {
    case 'bottom':
      return 'top-full left-1/2 -translate-x-1/2 mt-2'
    case 'left':
      return 'right-full top-1/2 -translate-y-1/2 mr-2'
    case 'right':
      return 'left-full top-1/2 -translate-y-1/2 ml-2'
    case 'top':
    default:
      return 'bottom-full left-1/2 -translate-x-1/2 mb-2'
  }
})

const clearHoverTimer = () => {
  if (hoverTimer !== null) {
    clearTimeout(hoverTimer)
    hoverTimer = null
  }
}

const handleMouseEnter = () => {
  clearHoverTimer()
  isHovered.value = true
}

const handleMouseLeave = () => {
  clearHoverTimer()
  hoverTimer = setTimeout(() => {
    isHovered.value = false
  }, 120)
}

const togglePinned = () => {
  clearHoverTimer()
  if (isPinned.value) {
    isPinned.value = false
    isHovered.value = false
  } else {
    isPinned.value = true
  }
}

const close = () => {
  clearHoverTimer()
  isPinned.value = false
  isHovered.value = false
}

const handleLearnMore = () => {
  if (!props.topicId) return
  emit('learn-more', props.topicId)
  close()
}

const handleDocumentClick = (event: MouseEvent) => {
  if (!isOpen.value || !rootRef.value) return
  const target = event.target as Node | null
  if (target && !rootRef.value.contains(target)) {
    close()
  }
}

const handleDocumentKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isOpen.value) {
    close()
  }
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('click', handleDocumentClick)
    document.addEventListener('keydown', handleDocumentKeydown)
  }
})

onBeforeUnmount(() => {
  clearHoverTimer()
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', handleDocumentClick)
    document.removeEventListener('keydown', handleDocumentKeydown)
  }
})
</script>
