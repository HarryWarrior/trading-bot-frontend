/** Public surface of the contextual help feature. Components (`Help*`) are auto-registered by Nuxt. */
export { useContextualHelp } from './composables/useContextualHelp'
export { helpMessages } from './composables/messages'
export { resolveLocalizedTopic, useHelpStore } from './stores/help'

export { HELP_GLOSSARY, HELP_TOPICS, HELP_TOPIC_IDS, getHelpTopicEntry, isHelpTopicId } from './data/glossary'
export { HELP_TOURS, TOUR_ROUTE_KEYS, isTourRouteKey, resolveTourRouteKey } from './data/tours'
export { HELP_STORAGE_KEY, localStorageHelpPersistence } from './utils/helpPersistence'
export type { HelpPersistenceAdapter } from './utils/helpPersistence'
export { computeTourPopoverPosition, resolveTourAnchorRect } from './utils/tourAnchor'
export type { TourPopoverPosition } from './utils/tourAnchor'

export type {
  HelpLocale,
  HelpLocaleCopy,
  HelpTopicCategory,
  HelpTopicEntry,
  HelpTopicId,
  HelpTourDefinition,
  LocalizedHelpTopic,
  PersistedHelpState,
  TourRouteKey,
  TutorialStep,
} from './types/help'
