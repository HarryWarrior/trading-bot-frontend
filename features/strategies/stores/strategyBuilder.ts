import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { backtesterApi } from '../api/backtesterApi'
import { strategiesApi } from '../api/strategiesApi'
import {
  buildPortableStrategyExportPayload,
  parseImportedStrategyConfigJson,
  strategyBuilderApi,
  toStrategyConfigExport,
} from '../api/strategyBuilderApi'
import {
  cloneStrategyDefinition,
  createDefaultStrategyDefinition,
} from '../composables/builderAst'
import {
  createDefaultExecutionGuards,
  createDefaultRiskConfig,
  createDefaultValidationConfig,
} from '../composables/strategyView'
import type {
  BacktestRunDetail,
  ExecutionGuards,
  PromotionReadiness,
  RiskConfig,
  StoreErrorInfo,
  StrategyBuilderCatalog,
  StrategyConfigExport,
  StrategyDefinition,
  StrategyDslValidation,
  StrategyVersion,
} from '../types'

const toStoreError = (err: unknown): StoreErrorInfo => {
  if (err instanceof ApiError) {
    return { code: err.code, message: err.message, status: err.status, requestId: err.requestId }
  }
  if (err instanceof Error) {
    return { code: 'UNKNOWN_ERROR', message: err.message, status: null, requestId: null }
  }
  return { code: 'UNKNOWN_ERROR', message: 'Request failed', status: null, requestId: null }
}

export interface BuilderQuickBacktestParams {
  symbol: string
  timeframe: string
  initialBalance: number
  startDate?: string | null
  endDate?: string | null
  spreadPoints?: number
  commissionPerLot?: number
  slippagePoints?: number
}

export const useStrategyBuilderStore = defineStore('strategyBuilder', () => {
  const catalog = ref<StrategyBuilderCatalog | null>(null)
  const draftName = ref('Custom Strategy')
  const draftDescription = ref('')
  const draftBlueprintKey = ref<string | null>(null)
  const draftDefinition = ref<StrategyDefinition>(createDefaultStrategyDefinition())
  const draftRiskConfig = ref<RiskConfig>(createDefaultRiskConfig())
  const draftExecutionGuards = ref<ExecutionGuards>(createDefaultExecutionGuards())
  const selectedStrategyId = ref<string | null>(null)
  const selectedVersionId = ref<string | null>(null)
  const versions = ref<StrategyVersion[]>([])
  const isLocked = ref(false)
  const lockedReason = ref<string | null>(null)
  const isDirty = ref(false)
  const lastValidation = ref<StrategyDslValidation | null>(null)
  const promotionReadiness = ref<PromotionReadiness | null>(null)

  const loadingCatalog = ref(false)
  const loadingStrategy = ref(false)
  const validating = ref(false)
  const saving = ref(false)
  const locking = ref(false)
  const exporting = ref(false)
  const checkingPromotion = ref(false)
  const launchingBacktest = ref(false)
  const error = ref<StoreErrorInfo | null>(null)

  let requestEpoch = 0
  let validateEpoch = 0

  const clearError = () => {
    error.value = null
  }

  const loadCatalog = async (force = false): Promise<StrategyBuilderCatalog | null> => {
    if (catalog.value && !force) return catalog.value
    const epoch = requestEpoch
    loadingCatalog.value = true
    clearError()
    try {
      const res = await strategyBuilderApi.getBuilderCatalog()
      if (epoch !== requestEpoch) return null
      catalog.value = res
      return res
    } catch (err) {
      if (epoch === requestEpoch) error.value = toStoreError(err)
      return null
    } finally {
      if (epoch === requestEpoch) loadingCatalog.value = false
    }
  }

  const applyVersionToDraft = (
    name: string,
    description: string | null,
    blueprintKey: string | null,
    ver: StrategyVersion,
  ) => {
    draftName.value = name
    draftDescription.value = description ?? ''
    draftBlueprintKey.value = blueprintKey
    draftDefinition.value = ver.definition
      ? cloneStrategyDefinition(ver.definition)
      : createDefaultStrategyDefinition()
    draftRiskConfig.value = createDefaultRiskConfig(ver.riskConfig)
    draftExecutionGuards.value = ver.executionGuards
      ? { ...ver.executionGuards }
      : createDefaultExecutionGuards()
    selectedVersionId.value = ver.id
    isDirty.value = false
    promotionReadiness.value = null
  }

  const validateDraft = async (): Promise<StrategyDslValidation | null> => {
    const epoch = requestEpoch
    const myValidate = ++validateEpoch
    validating.value = true
    try {
      const res = await strategyBuilderApi.validateStrategyDsl({
        definition: draftDefinition.value,
        riskConfig: draftRiskConfig.value,
        executionGuards: draftExecutionGuards.value,
      })
      if (epoch !== requestEpoch || myValidate !== validateEpoch) return null
      lastValidation.value = res
      return res
    } catch (err) {
      if (epoch === requestEpoch && myValidate === validateEpoch) {
        error.value = toStoreError(err)
      }
      return null
    } finally {
      if (epoch === requestEpoch && myValidate === validateEpoch) {
        validating.value = false
      }
    }
  }

  const loadStrategy = async (strategyId: string, versionId?: string | null): Promise<boolean> => {
    const epoch = requestEpoch
    loadingStrategy.value = true
    clearError()
    try {
      const detail = await strategiesApi.getStrategy(strategyId)
      if (epoch !== requestEpoch) return false
      const sorted = detail.versions
        .slice()
        .sort((a, b) => b.versionNumber - a.versionNumber)
      selectedStrategyId.value = detail.strategy.id
      versions.value = sorted
      isLocked.value = Boolean(detail.strategy.isLocked)
      lockedReason.value = detail.strategy.lockedReason ?? null
      const chosen =
        (versionId ? sorted.find((v) => v.id === versionId) : undefined) ??
        sorted.find((v) => v.versionNumber === detail.strategy.activeVersion) ??
        sorted[0]
      if (chosen) {
        applyVersionToDraft(
          detail.strategy.name,
          detail.strategy.description,
          detail.strategy.blueprintKey ?? null,
          chosen,
        )
      } else {
        draftName.value = detail.strategy.name
        draftDescription.value = detail.strategy.description ?? ''
        draftBlueprintKey.value = detail.strategy.blueprintKey ?? null
        selectedVersionId.value = null
        isDirty.value = false
      }
      loadingStrategy.value = false
      await validateDraft()
      return true
    } catch (err) {
      if (epoch === requestEpoch) error.value = toStoreError(err)
      return false
    } finally {
      if (epoch === requestEpoch) loadingStrategy.value = false
    }
  }

  const selectVersion = async (versionId: string): Promise<void> => {
    const chosen = versions.value.find((v) => v.id === versionId)
    if (!chosen) return
    applyVersionToDraft(draftName.value, draftDescription.value || null, draftBlueprintKey.value, chosen)
    await validateDraft()
  }

  const cloneBlueprint = async (key: string): Promise<boolean> => {
    const bp = catalog.value?.blueprints.find((b) => b.key === key)
    if (!bp) return false
    selectedStrategyId.value = null
    selectedVersionId.value = null
    versions.value = []
    isLocked.value = false
    lockedReason.value = null
    promotionReadiness.value = null
    draftName.value = bp.name
    draftDescription.value = bp.description
    draftBlueprintKey.value = bp.key
    draftDefinition.value = cloneStrategyDefinition(bp.definition)
    draftRiskConfig.value = createDefaultRiskConfig(bp.riskConfig)
    draftExecutionGuards.value = bp.executionGuards
      ? { ...bp.executionGuards }
      : createDefaultExecutionGuards()
    isDirty.value = true
    clearError()
    await validateDraft()
    return true
  }

  const resetToBlank = () => {
    selectedStrategyId.value = null
    selectedVersionId.value = null
    versions.value = []
    isLocked.value = false
    lockedReason.value = null
    promotionReadiness.value = null
    lastValidation.value = null
    draftName.value = 'Custom Strategy'
    draftDescription.value = ''
    draftBlueprintKey.value = null
    draftDefinition.value = createDefaultStrategyDefinition()
    draftRiskConfig.value = createDefaultRiskConfig()
    draftExecutionGuards.value = createDefaultExecutionGuards()
    isDirty.value = false
    clearError()
  }

  const setDraftName = (name: string) => {
    draftName.value = name
    isDirty.value = true
  }

  const setDraftDescription = (description: string) => {
    draftDescription.value = description
    isDirty.value = true
  }

  const updateDraftDefinition = (definition: StrategyDefinition) => {
    draftDefinition.value = definition
    isDirty.value = true
  }

  const updateDraftRiskConfig = (riskConfig: RiskConfig) => {
    draftRiskConfig.value = riskConfig
    isDirty.value = true
  }

  const updateDraftExecutionGuards = (executionGuards: ExecutionGuards) => {
    draftExecutionGuards.value = executionGuards
    isDirty.value = true
  }

  const saveVersion = async (notes?: string | null): Promise<StrategyVersion | null> => {
    const epoch = requestEpoch
    saving.value = true
    clearError()
    try {
      const cleanName = draftName.value.trim() || 'Custom Strategy'
      const cleanDesc = draftDescription.value.trim() || null
      const cleanNotes = notes?.trim() || null

      if (!selectedStrategyId.value) {
        const created = await strategyBuilderApi.createCustomStrategy({
          name: cleanName,
          description: cleanDesc,
          blueprintKey: draftBlueprintKey.value,
          definition: draftDefinition.value,
          riskConfig: draftRiskConfig.value,
          executionGuards: draftExecutionGuards.value,
          notes: cleanNotes,
        })
        if (epoch !== requestEpoch) return null
        selectedStrategyId.value = created.strategy.id
        selectedVersionId.value = created.version.id
        versions.value = [created.version]
        isLocked.value = Boolean(created.strategy.isLocked)
        lockedReason.value = created.strategy.lockedReason ?? null
        isDirty.value = false
        promotionReadiness.value = null
        return created.version
      }

      const ver = await strategyBuilderApi.createCustomStrategyVersion(selectedStrategyId.value, {
        definition: draftDefinition.value,
        riskConfig: draftRiskConfig.value,
        executionGuards: draftExecutionGuards.value,
        notes: cleanNotes,
      })
      if (epoch !== requestEpoch) return null
      versions.value = [ver, ...versions.value]
      selectedVersionId.value = ver.id
      isDirty.value = false
      promotionReadiness.value = null
      return ver
    } catch (err) {
      if (epoch === requestEpoch) error.value = toStoreError(err)
      return null
    } finally {
      if (epoch === requestEpoch) saving.value = false
    }
  }

  const setStrategyLock = async (locked: boolean, reason?: string | null): Promise<boolean> => {
    if (!selectedStrategyId.value) return false
    const epoch = requestEpoch
    locking.value = true
    clearError()
    try {
      const updated = await strategiesApi.setStrategyLock(selectedStrategyId.value, locked, reason)
      if (epoch !== requestEpoch) return false
      isLocked.value = Boolean(updated.isLocked)
      lockedReason.value = updated.lockedReason ?? null
      return true
    } catch (err) {
      if (epoch === requestEpoch) error.value = toStoreError(err)
      return false
    } finally {
      if (epoch === requestEpoch) locking.value = false
    }
  }

  const checkPromotionReadiness = async (runId?: string | null): Promise<PromotionReadiness | null> => {
    if (!selectedStrategyId.value || !selectedVersionId.value) return null
    const epoch = requestEpoch
    checkingPromotion.value = true
    clearError()
    try {
      const res = await strategyBuilderApi.checkVersionPromotionReadiness(
        selectedStrategyId.value,
        selectedVersionId.value,
        runId,
      )
      if (epoch !== requestEpoch) return null
      promotionReadiness.value = res
      return res
    } catch (err) {
      if (epoch === requestEpoch) error.value = toStoreError(err)
      return null
    } finally {
      if (epoch === requestEpoch) checkingPromotion.value = false
    }
  }

  const launchBacktest = async (params: BuilderQuickBacktestParams): Promise<BacktestRunDetail | null> => {
    const epoch = requestEpoch
    launchingBacktest.value = true
    clearError()
    try {
      if (!selectedStrategyId.value || !selectedVersionId.value || isDirty.value) {
        const saved = await saveVersion('Auto-saved for Spec 010 backtest')
        if (!saved || epoch !== requestEpoch) return null
      }
      if (!selectedStrategyId.value || !selectedVersionId.value) return null

      const baseVal = createDefaultValidationConfig()
      const run = await backtesterApi.createRun({
        strategyId: selectedStrategyId.value,
        strategyVersionId: selectedVersionId.value,
        symbol: params.symbol.trim().toUpperCase(),
        timeframe: params.timeframe.trim().toUpperCase(),
        initialBalance: params.initialBalance,
        spreadPoints: params.spreadPoints,
        commissionPerLot: params.commissionPerLot,
        slippagePoints: params.slippagePoints,
        startDate: params.startDate ?? null,
        endDate: params.endDate ?? null,
        riskConfig: draftRiskConfig.value,
        executionGuards: draftExecutionGuards.value,
        validationConfig: {
          ...baseVal,
          validationMode: 'is_oos_split',
          benchmarkConfig: {
            includeBuyAndHold: true,
            randomTrials: 200,
            randomSeedBase: 1000,
          },
          costSweepMultipliers: [0, 1.0, 1.5, 2.0, 3.0],
        },
      })
      if (epoch !== requestEpoch) return null
      return run
    } catch (err) {
      if (epoch === requestEpoch) error.value = toStoreError(err)
      return null
    } finally {
      if (epoch === requestEpoch) launchingBacktest.value = false
    }
  }

  const exportCurrentConfig = async (): Promise<StrategyConfigExport | null> => {
    clearError()
    if (selectedStrategyId.value && selectedVersionId.value && !isDirty.value) {
      const epoch = requestEpoch
      exporting.value = true
      try {
        const res = await strategyBuilderApi.exportStrategyVersion(
          selectedStrategyId.value,
          selectedVersionId.value,
        )
        if (epoch !== requestEpoch) return null
        return res
      } catch (err) {
        if (epoch === requestEpoch) error.value = toStoreError(err)
        return null
      } finally {
        if (epoch === requestEpoch) exporting.value = false
      }
    }

    const activeVer = versions.value.find((v) => v.id === selectedVersionId.value)
    const nextVersionNumber =
      versions.value.length > 0
        ? Math.max(...versions.value.map((v) => v.versionNumber)) + (isDirty.value ? 1 : 0)
        : 1

    const payload = buildPortableStrategyExportPayload({
      strategyId: selectedStrategyId.value ?? 'draft',
      name: draftName.value.trim() || 'Custom Strategy',
      description: draftDescription.value.trim() || null,
      kind: 'custom_dsl',
      templateKey: null,
      blueprintKey: draftBlueprintKey.value,
      versionId: isDirty.value ? 'draft' : (selectedVersionId.value ?? 'draft'),
      versionNumber: isDirty.value ? nextVersionNumber : (activeVer?.versionNumber ?? 1),
      causalityMode: activeVer?.causalityMode ?? 'closed_bar',
      notes: activeVer?.notes ?? null,
      params: {},
      definition: draftDefinition.value,
      definitionSha256: lastValidation.value?.definitionSha256 ?? null,
      warmupBars: lastValidation.value?.warmupBars ?? 0,
      riskConfig: draftRiskConfig.value,
      executionGuards: draftExecutionGuards.value,
      ruleSummaryEn: lastValidation.value?.ruleSummaryEn ?? '',
      ruleSummaryEs: lastValidation.value?.ruleSummaryEs ?? '',
    })
    return toStrategyConfigExport(payload)
  }

  const importConfigFromJson = async (rawJson: string): Promise<boolean> => {
    clearError()
    try {
      const imported = parseImportedStrategyConfigJson(rawJson)
      const parsed = JSON.parse(rawJson) as Record<string, unknown> | null
      const bundleStrategy =
        parsed && typeof parsed.strategy === 'object' && parsed.strategy !== null
          ? (parsed.strategy as Record<string, unknown>)
          : null
      const shouldDetach =
        isLocked.value ||
        (bundleStrategy !== null && bundleStrategy.id !== selectedStrategyId.value)
      if (shouldDetach) {
        selectedStrategyId.value = null
        selectedVersionId.value = null
        versions.value = []
        isLocked.value = false
        lockedReason.value = null
      }
      if (imported.name !== undefined) {
        draftName.value = imported.name
      }
      if (imported.description !== undefined) {
        draftDescription.value = imported.description ?? ''
      }
      if (imported.blueprintKey !== undefined) {
        draftBlueprintKey.value = imported.blueprintKey ?? null
      }
      draftDefinition.value = cloneStrategyDefinition(imported.definition)
      draftRiskConfig.value = createDefaultRiskConfig(imported.riskConfig)
      draftExecutionGuards.value = imported.executionGuards
        ? { ...imported.executionGuards }
        : createDefaultExecutionGuards()
      isDirty.value = true
      promotionReadiness.value = null
      await validateDraft()
      return true
    } catch (err) {
      error.value = {
        code: 'INVALID_IMPORT_JSON',
        message: err instanceof Error ? err.message : 'Invalid strategy JSON',
        status: null,
        requestId: null,
      }
      return false
    }
  }

  const reset = () => {
    requestEpoch += 1
    validateEpoch += 1
    catalog.value = null
    draftName.value = 'Custom Strategy'
    draftDescription.value = ''
    draftBlueprintKey.value = null
    draftDefinition.value = createDefaultStrategyDefinition()
    draftRiskConfig.value = createDefaultRiskConfig()
    draftExecutionGuards.value = createDefaultExecutionGuards()
    selectedStrategyId.value = null
    selectedVersionId.value = null
    versions.value = []
    isLocked.value = false
    lockedReason.value = null
    isDirty.value = false
    lastValidation.value = null
    promotionReadiness.value = null
    loadingCatalog.value = false
    loadingStrategy.value = false
    validating.value = false
    saving.value = false
    locking.value = false
    exporting.value = false
    checkingPromotion.value = false
    launchingBacktest.value = false
    error.value = null
  }

  return {
    catalog,
    draftName,
    draftDescription,
    draftBlueprintKey,
    draftDefinition,
    draftRiskConfig,
    draftExecutionGuards,
    selectedStrategyId,
    selectedVersionId,
    versions,
    isLocked,
    lockedReason,
    isDirty,
    lastValidation,
    promotionReadiness,
    loadingCatalog,
    loadingStrategy,
    validating,
    saving,
    locking,
    exporting,
    checkingPromotion,
    launchingBacktest,
    error,
    clearError,
    loadCatalog,
    loadStrategy,
    selectVersion,
    cloneBlueprint,
    resetToBlank,
    setDraftName,
    setDraftDescription,
    updateDraftDefinition,
    updateDraftRiskConfig,
    updateDraftExecutionGuards,
    validateDraft,
    saveVersion,
    setStrategyLock,
    checkPromotionReadiness,
    launchBacktest,
    exportCurrentConfig,
    importConfigFromJson,
    reset,
  }
})
