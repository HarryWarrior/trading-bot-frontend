<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isGlossaryOpen"
        class="fixed inset-0 z-[70] flex justify-end"
        role="dialog"
        aria-modal="true"
        :aria-label="t('help.glossary.title')"
        @keydown.esc="closeGlossary"
      >
        <div
          class="fixed inset-0 bg-black/45 backdrop-blur-sm"
          aria-hidden="true"
          @click="closeGlossary"
        />

        <aside
          class="relative z-10 w-full max-w-xl h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col"
        >
          <!-- Header -->
          <div class="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-3">
            <div class="flex items-start gap-2.5">
              <div class="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                <BookOpen class="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 class="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {{ t('help.glossary.title') }}
                </h2>
                <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {{ t('help.glossary.subtitle') }}
                </p>
              </div>
            </div>

            <button
              type="button"
              :aria-label="t('help.glossary.close')"
              class="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              @click="closeGlossary"
            >
              <X class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <!-- Search & Category Filter -->
          <div class="p-4 border-b border-zinc-100 dark:border-zinc-800/80 space-y-3 bg-zinc-50/50 dark:bg-zinc-900/30">
            <div class="relative">
              <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                v-model="localQuery"
                type="search"
                :aria-label="t('help.glossary.search_label')"
                :placeholder="t('help.glossary.search_placeholder')"
                class="w-full h-9 pl-9 pr-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                v-if="localQuery"
                type="button"
                :aria-label="t('help.glossary.clear_search')"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                @click="clearSearch"
              >
                <X class="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div class="flex flex-wrap gap-1.5" role="tablist">
              <button
                v-for="cat in categories"
                :key="cat"
                type="button"
                role="tab"
                :aria-selected="selectedCategory === cat ? 'true' : 'false'"
                :class="[
                  'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                  selectedCategory === cat
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200',
                ]"
                @click="setSelectedCategory(cat)"
              >
                {{ t(`help.glossary.tabs.${cat}`) }}
              </button>
            </div>
          </div>

          <!-- Content -->
          <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            <!-- Safe fallback callout when an unknown topicId was requested -->
            <div
              v-if="selectedTopic && selectedTopic.isFallback"
              class="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs space-y-1"
              role="status"
            >
              <p class="font-semibold text-amber-900 dark:text-amber-200">{{ selectedTopic.title }}</p>
              <p class="text-amber-800 dark:text-amber-300/90">{{ selectedTopic.summary }}</p>
            </div>

            <AppEmptyState
              v-if="!filteredTopics.length"
              :title="t('help.glossary.empty_title')"
              :description="t('help.glossary.empty_desc')"
            />

            <article
              v-for="topic in filteredTopics"
              :key="topic.id"
              :data-help-topic="topic.id"
              :class="[
                'rounded-xl border p-4 space-y-2.5 transition-colors cursor-pointer',
                selectedTopicId === topic.id
                  ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 hover:border-zinc-300 dark:hover:border-zinc-700',
              ]"
              @click="selectTopic(topic.id)"
            >
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {{ topic.title }}
                </h3>
                <AppBadge variant="neutral" size="xs">
                  {{ t(`help.glossary.tabs.${topic.category}`) }}
                </AppBadge>
              </div>

              <p class="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {{ topic.summary }}
              </p>

              <div
                v-if="topic.whyItMatters"
                class="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 p-2.5 text-xs space-y-0.5"
              >
                <span class="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  {{ t('help.glossary.why_it_matters') }}
                </span>
                <p class="text-zinc-700 dark:text-zinc-300 leading-relaxed">{{ topic.whyItMatters }}</p>
              </div>

              <div
                v-if="topic.formula"
                class="rounded-lg bg-zinc-900 dark:bg-zinc-950 text-zinc-100 px-3 py-2 font-mono text-[11px] border border-zinc-800 space-y-0.5"
              >
                <span class="block text-[10px] uppercase tracking-wider text-zinc-400">
                  {{ t('help.glossary.formula') }}
                </span>
                <p class="break-words">{{ topic.formula }}</p>
              </div>

              <div
                v-if="topic.example"
                class="text-xs text-zinc-600 dark:text-zinc-400 border-l-2 border-emerald-500/70 pl-2.5 space-y-0.5"
              >
                <span class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {{ t('help.glossary.example') }}:
                </span>
                <span>{{ topic.example }}</span>
              </div>
            </article>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BookOpen, Search, X } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '../composables/useContextualHelp'
import type { HelpTopicCategory } from '../types/help'

const { t } = useI18n()
const {
  isGlossaryOpen,
  selectedTopicId,
  selectedTopic,
  searchQuery,
  selectedCategory,
  filteredTopics,
  closeGlossary,
  selectTopic,
  setSearchQuery,
  setSelectedCategory,
} = useContextualHelp()

const categories: Array<HelpTopicCategory | 'all'> = ['all', 'strategies', 'mt5', 'analytics', 'journal']
const localQuery = ref(searchQuery.value)
let debounceTimer: ReturnType<typeof setTimeout> | null = null

watch(searchQuery, (val) => {
  if (val !== localQuery.value) localQuery.value = val
})

// 300ms debounced glossary search per UI standards
watch(localQuery, (val) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    setSearchQuery(val)
  }, 300)
})

const clearSearch = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  localQuery.value = ''
  setSearchQuery('')
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isGlossaryOpen.value) {
    closeGlossary()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyDown)
  }
})

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeyDown)
  }
})
</script>
