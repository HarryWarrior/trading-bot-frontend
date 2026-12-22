import { computed, onScopeDispose, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useStrategyBuilderStore } from '../stores/strategyBuilder'
import {
  DEFAULT_BUILDER_LIMITS,
  computeDefinitionStats,
  indexValidationErrorsByPath,
} from './builderAst'

const VALIDATION_DEBOUNCE_MS = 450

export const useStrategyBuilder = (options: { autoValidate?: boolean } = {}) => {
  const store = useStrategyBuilderStore()
  const refs = storeToRefs(store)

  const astStats = computed(() => computeDefinitionStats(refs.draftDefinition.value))
  const limits = computed(() => refs.catalog.value?.limits ?? DEFAULT_BUILDER_LIMITS)
  const errorsByPath = computed(() =>
    indexValidationErrorsByPath(refs.lastValidation.value?.errors ?? []),
  )
  const activeVersion = computed(
    () => refs.versions.value.find((v) => v.id === refs.selectedVersionId.value) ?? null,
  )
  const nextVersionNumber = computed(() => {
    if (refs.versions.value.length === 0) return 1
    return Math.max(...refs.versions.value.map((v) => v.versionNumber)) + 1
  })

  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  const cancelPendingValidation = () => {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
  }

  const scheduleValidation = () => {
    cancelPendingValidation()
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void store.validateDraft()
    }, VALIDATION_DEBOUNCE_MS)
  }

  if (options.autoValidate) {
    watch(
      [refs.draftDefinition, refs.draftRiskConfig, refs.draftExecutionGuards],
      () => {
        if (refs.loadingStrategy.value) return
        scheduleValidation()
      },
      { deep: true },
    )
  }

  onScopeDispose(() => {
    cancelPendingValidation()
  })

  const validateNow = async () => {
    cancelPendingValidation()
    return store.validateDraft()
  }

  return {
    ...refs,
    astStats,
    limits,
    errorsByPath,
    activeVersion,
    nextVersionNumber,
    scheduleValidation,
    cancelPendingValidation,
    validateNow,
    clearError: store.clearError,
    loadCatalog: store.loadCatalog,
    loadStrategy: store.loadStrategy,
    selectVersion: store.selectVersion,
    cloneBlueprint: store.cloneBlueprint,
    resetToBlank: store.resetToBlank,
    setDraftName: store.setDraftName,
    setDraftDescription: store.setDraftDescription,
    updateDraftDefinition: store.updateDraftDefinition,
    updateDraftRiskConfig: store.updateDraftRiskConfig,
    updateDraftExecutionGuards: store.updateDraftExecutionGuards,
    validateDraft: store.validateDraft,
    saveVersion: store.saveVersion,
    setStrategyLock: store.setStrategyLock,
    checkPromotionReadiness: store.checkPromotionReadiness,
    launchBacktest: store.launchBacktest,
    exportCurrentConfig: store.exportCurrentConfig,
    importConfigFromJson: store.importConfigFromJson,
    reset: store.reset,
  }
}
