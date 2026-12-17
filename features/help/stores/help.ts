import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { HELP_GLOSSARY, HELP_TOPICS, getHelpTopicEntry, isHelpTopicId } from '../data/glossary'
import { HELP_TOURS, isTourRouteKey } from '../data/tours'
import { helpMessages } from '../composables/messages'
import {
  localStorageHelpPersistence,
  type HelpPersistenceAdapter,
} from '../utils/helpPersistence'
import type {
  HelpLocale,
  HelpTopicCategory,
  HelpTopicId,
  LocalizedHelpTopic,
  TourRouteKey,
  TutorialStep,
} from '../types/help'

export const resolveLocalizedTopic = (
  topicId: string | null | undefined,
  locale: HelpLocale = 'en',
): LocalizedHelpTopic => {
  const entry = getHelpTopicEntry(topicId)
  if (!entry) {
    return {
      id: 'general',
      category: 'general',
      title: helpMessages[locale]['help.fallback.missing_topic_title'],
      summary: helpMessages[locale]['help.fallback.missing_topic_body'],
      whyItMatters: '',
      isFallback: true,
    }
  }
  return {
    id: entry.id,
    category: entry.category,
    title: entry.title[locale],
    summary: entry.summary[locale],
    whyItMatters: entry.whyItMatters[locale],
    formula: entry.formula?.[locale],
    example: entry.example?.[locale],
    isFallback: false,
  }
}

export const useHelpStore = defineStore('help', () => {
  let adapter: HelpPersistenceAdapter = localStorageHelpPersistence

  const activeTour = ref<TourRouteKey | null>(null)
  const currentStepIndex = ref<number>(0)
  const completedTours = ref<TourRouteKey[]>([])
  const dismissedBanners = ref<TourRouteKey[]>([])
  const isGlossaryOpen = ref<boolean>(false)
  const selectedTopicId = ref<HelpTopicId | null>(null)
  const missingTopicRequested = ref<boolean>(false)
  const searchQuery = ref<string>('')
  const selectedCategory = ref<HelpTopicCategory | 'all'>('all')

  const persist = () => {
    adapter.save({
      completedTours: completedTours.value,
      dismissedBanners: dismissedBanners.value,
    })
  }

  const hydrate = (customAdapter?: HelpPersistenceAdapter) => {
    if (customAdapter) adapter = customAdapter
    const loaded = adapter.load()
    completedTours.value = loaded.completedTours
    dismissedBanners.value = loaded.dismissedBanners
  }

  const setPersistenceAdapter = (customAdapter: HelpPersistenceAdapter) => {
    adapter = customAdapter
    hydrate(customAdapter)
  }

  // Hydrate immediately on store creation so persisted tour/banner state survives reloads.
  hydrate()

  const activeTourDefinition = computed(() =>
    activeTour.value ? HELP_TOURS[activeTour.value] : null,
  )

  const activeSteps = computed<TutorialStep[]>(() =>
    activeTourDefinition.value ? activeTourDefinition.value.steps : [],
  )

  const currentStep = computed<TutorialStep | null>(() => {
    const steps = activeSteps.value
    if (!steps.length) return null
    const clampedIndex = Math.max(0, Math.min(currentStepIndex.value, steps.length - 1))
    return steps[clampedIndex] ?? null
  })

  const openGlossary = (topicId?: string | null) => {
    isGlossaryOpen.value = true
    if (topicId === undefined || topicId === null || topicId === '') {
      missingTopicRequested.value = false
      return
    }
    if (isHelpTopicId(topicId)) {
      selectedTopicId.value = topicId
      selectedCategory.value = HELP_GLOSSARY[topicId].category
      missingTopicRequested.value = false
    } else {
      selectedTopicId.value = null
      missingTopicRequested.value = true
    }
  }

  const closeGlossary = () => {
    isGlossaryOpen.value = false
    missingTopicRequested.value = false
  }

  const selectTopic = (topicId: string | null) => {
    if (!topicId) {
      selectedTopicId.value = null
      missingTopicRequested.value = false
      return
    }
    if (isHelpTopicId(topicId)) {
      selectedTopicId.value = topicId
      missingTopicRequested.value = false
    } else {
      selectedTopicId.value = null
      missingTopicRequested.value = true
    }
  }

  const setSearchQuery = (query: string) => {
    searchQuery.value = query
  }

  const setSelectedCategory = (category: HelpTopicCategory | 'all') => {
    selectedCategory.value = category
  }

  const startTour = (routeKey: TourRouteKey) => {
    if (!isTourRouteKey(routeKey)) return
    activeTour.value = routeKey
    currentStepIndex.value = 0
  }

  const restartTour = (routeKey: TourRouteKey) => {
    if (!isTourRouteKey(routeKey)) return
    activeTour.value = routeKey
    currentStepIndex.value = 0
  }

  const markTourCompleted = (routeKey: TourRouteKey) => {
    if (!completedTours.value.includes(routeKey)) {
      completedTours.value = [...completedTours.value, routeKey]
    }
    if (!dismissedBanners.value.includes(routeKey)) {
      dismissedBanners.value = [...dismissedBanners.value, routeKey]
    }
    persist()
  }

  const completeTour = (routeKey?: TourRouteKey) => {
    const target = routeKey ?? activeTour.value
    if (target && isTourRouteKey(target)) {
      markTourCompleted(target)
    }
    activeTour.value = null
    currentStepIndex.value = 0
  }

  const nextStep = () => {
    const total = activeSteps.value.length
    if (!total || !activeTour.value) return
    if (currentStepIndex.value + 1 >= total) {
      completeTour(activeTour.value)
      return
    }
    currentStepIndex.value += 1
  }

  const prevStep = () => {
    if (!activeTour.value) return
    if (currentStepIndex.value > 0) {
      currentStepIndex.value -= 1
    }
  }

  const skipTour = () => {
    if (activeTour.value) {
      dismissBanner(activeTour.value)
    }
    activeTour.value = null
    currentStepIndex.value = 0
  }

  const dismissBanner = (routeKey: TourRouteKey) => {
    if (!isTourRouteKey(routeKey)) return
    if (!dismissedBanners.value.includes(routeKey)) {
      dismissedBanners.value = [...dismissedBanners.value, routeKey]
      persist()
    }
  }

  const isBannerVisible = (routeKey: TourRouteKey | null): boolean => {
    if (!routeKey || !isTourRouteKey(routeKey)) return false
    if (activeTour.value === routeKey) return false
    if (completedTours.value.includes(routeKey)) return false
    if (dismissedBanners.value.includes(routeKey)) return false
    return true
  }

  const isTourCompleted = (routeKey: TourRouteKey | null): boolean => {
    if (!routeKey) return false
    return completedTours.value.includes(routeKey)
  }

  const reset = () => {
    activeTour.value = null
    currentStepIndex.value = 0
    completedTours.value = []
    dismissedBanners.value = []
    isGlossaryOpen.value = false
    selectedTopicId.value = null
    missingTopicRequested.value = false
    searchQuery.value = ''
    selectedCategory.value = 'all'
  }

  return {
    activeTour,
    currentStepIndex,
    completedTours,
    dismissedBanners,
    isGlossaryOpen,
    selectedTopicId,
    missingTopicRequested,
    searchQuery,
    selectedCategory,
    activeTourDefinition,
    activeSteps,
    currentStep,
    totalTopicsCount: HELP_TOPICS.length,
    hydrate,
    setPersistenceAdapter,
    openGlossary,
    closeGlossary,
    selectTopic,
    setSearchQuery,
    setSelectedCategory,
    startTour,
    restartTour,
    nextStep,
    prevStep,
    skipTour,
    completeTour,
    dismissBanner,
    isBannerVisible,
    isTourCompleted,
    reset,
  }
})
