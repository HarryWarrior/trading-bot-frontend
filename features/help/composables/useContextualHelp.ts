import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from '~/composables/useI18n'
import { HELP_TOPICS, isHelpTopicId } from '../data/glossary'
import { resolveTourRouteKey } from '../data/tours'
import { resolveLocalizedTopic, useHelpStore } from '../stores/help'
import type { HelpLocale, LocalizedHelpTopic } from '../types/help'

export const useContextualHelp = () => {
  const store = useHelpStore()
  const { locale, t } = useI18n()
  const helpLocale = computed<HelpLocale>(() => (locale.value === 'es' ? 'es' : 'en'))

  const {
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
  } = storeToRefs(store)

  const localizedTopics = computed<LocalizedHelpTopic[]>(() =>
    HELP_TOPICS.map((entry) => resolveLocalizedTopic(entry.id, helpLocale.value)),
  )

  const filteredTopics = computed<LocalizedHelpTopic[]>(() => {
    const query = searchQuery.value.trim().toLowerCase()
    return localizedTopics.value.filter((topic) => {
      if (selectedCategory.value !== 'all' && topic.category !== selectedCategory.value) {
        return false
      }
      if (!query) return true
      const haystack = [
        topic.id,
        topic.title,
        topic.summary,
        topic.whyItMatters,
        topic.formula ?? '',
        topic.example ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    })
  })

  const selectedTopic = computed<LocalizedHelpTopic | null>(() => {
    if (missingTopicRequested.value) {
      return resolveLocalizedTopic(null, helpLocale.value)
    }
    if (!selectedTopicId.value) return null
    return resolveLocalizedTopic(selectedTopicId.value, helpLocale.value)
  })

  const getTopic = (topicId: string | null | undefined): LocalizedHelpTopic =>
    resolveLocalizedTopic(topicId, helpLocale.value)

  const getTooltipProps = (topicId: string | null | undefined) => {
    const topic = resolveLocalizedTopic(topicId, helpLocale.value)
    return {
      title: topic.title,
      body: topic.summary,
      formula: topic.formula,
      example: topic.example,
      topicId: isHelpTopicId(topicId) ? topicId : undefined,
      learnMoreLabel: t('help.glossary.learn_more'),
    }
  }

  return {
    locale: helpLocale,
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
    localizedTopics,
    filteredTopics,
    selectedTopic,
    getTopic,
    getTooltipProps,
    openGlossary: store.openGlossary,
    closeGlossary: store.closeGlossary,
    selectTopic: store.selectTopic,
    setSearchQuery: store.setSearchQuery,
    setSelectedCategory: store.setSelectedCategory,
    startTour: store.startTour,
    restartTour: store.restartTour,
    nextStep: store.nextStep,
    prevStep: store.prevStep,
    skipTour: store.skipTour,
    completeTour: store.completeTour,
    dismissBanner: store.dismissBanner,
    isBannerVisible: store.isBannerVisible,
    isTourCompleted: store.isTourCompleted,
    resolveTourRouteKey,
  }
}
