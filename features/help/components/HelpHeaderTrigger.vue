<template>
  <div ref="rootRef" class="relative">
    <button
      type="button"
      data-testid="help-header-trigger"
      class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      :aria-label="t('help.trigger.aria')"
      :aria-expanded="menuOpen ? 'true' : 'false'"
      aria-haspopup="menu"
      @click="handleTriggerClick"
      @keydown.escape.stop="menuOpen = false"
    >
      <HelpCircle class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      <span class="hidden sm:inline">{{ t('help.trigger.label') }}</span>
    </button>

    <div
      v-if="menuOpen"
      role="menu"
      class="absolute right-0 mt-2 w-56 p-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-dropdown z-50 space-y-0.5"
      @keydown.escape.stop="menuOpen = false"
    >
      <button
        v-if="currentRouteKey"
        type="button"
        role="menuitem"
        class="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-lg text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors text-left cursor-pointer"
        @click="launchRouteTour"
      >
        <PlayCircle class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        <span>{{ tourCompleted ? t('help.trigger.restart_tour') : t('help.trigger.start_tour') }}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        class="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-lg text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors text-left cursor-pointer"
        @click="launchGlossary"
      >
        <BookOpen class="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
        <span>{{ t('help.trigger.open_glossary') }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from '#app'
import { BookOpen, HelpCircle, PlayCircle } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '../composables/useContextualHelp'

const route = useRoute()
const { t } = useI18n()
const {
  resolveTourRouteKey,
  isTourCompleted,
  startTour,
  openGlossary,
} = useContextualHelp()

const menuOpen = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const currentRouteKey = computed(() => resolveTourRouteKey(route.path))
const tourCompleted = computed(() => isTourCompleted(currentRouteKey.value))

const handleTriggerClick = () => {
  if (!currentRouteKey.value) {
    openGlossary()
    menuOpen.value = false
    return
  }
  menuOpen.value = !menuOpen.value
}

const launchRouteTour = () => {
  if (currentRouteKey.value) {
    startTour(currentRouteKey.value)
  }
  menuOpen.value = false
}

const launchGlossary = () => {
  openGlossary()
  menuOpen.value = false
}

const handleDocumentClick = (event: MouseEvent) => {
  if (!menuOpen.value || !rootRef.value) return
  const target = event.target as Node | null
  if (target && !rootRef.value.contains(target)) {
    menuOpen.value = false
  }
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('click', handleDocumentClick)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', handleDocumentClick)
  }
})
</script>
