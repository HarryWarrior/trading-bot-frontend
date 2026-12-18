import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '~/composables/useApiClient'
import { resetUserStatePlugin, resetUserStores } from '~/composables/resetUserState'

vi.mock('~/features/strategies/api/strategyBuilderApi', async () => {
  const mappers = await vi.importActual<typeof import('~/features/strategies/api/dslMappers')>(
    '~/features/strategies/api/dslMappers',
  )
  return {
    ...mappers,
    strategyBuilderApi: {
      getBuilderCatalog: vi.fn(),
      validateStrategyDsl: vi.fn(),
      createCustomStrategy: vi.fn(),
      createCustomStrategyVersion: vi.fn(),
      checkVersionPromotionReadiness: vi.fn(),
      exportStrategyVersion: vi.fn(),
    },
  }
})

vi.mock('~/features/strategies/api/strategiesApi', () => ({
  strategiesApi: {
    getStrategy: vi.fn(),
  },
}))

vi.mock('~/features/strategies/api/backtesterApi', () => ({
  backtesterApi: {
    createRun: vi.fn(),
  },
}))

import { strategyBuilderApi } from '~/features/strategies/api/strategyBuilderApi'
import { strategiesApi } from '~/features/strategies/api/strategiesApi'
import { backtesterApi } from '~/features/strategies/api/backtesterApi'
import { useStrategyBuilderStore } from '~/features/strategies/stores/strategyBuilder'
import {
  computeDefinitionStats,
  countConditionNodes,
  computeConditionDepth,
  isHigherTimeframeValid,
} from '~/features/strategies/composables/builderAst'
import { createDefaultExecutionGuards, createDefaultRiskConfig } from '~/features/strategies/composables/strategyView'
import type { StrategyBuilderCatalog, StrategyDefinition } from '~/features/strategies/types'

const sbApi = strategyBuilderApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const sApi = strategiesApi as unknown as Record<string, ReturnType<typeof vi.fn>>
const bApi = backtesterApi as unknown as Record<string, ReturnType<typeof vi.fn>>

const sampleDef: StrategyDefinition = {
  schemaVersion: 1,
  baseTimeframe: 'M15',
  supportedSymbols: ['EURUSD', 'GBPUSD'],
  indicators: [
    { id: 'ema_20', type: 'EMA', params: { period: 20, source: 'close' } },
    { id: 'rsi_14', type: 'RSI', params: { period: 14, source: 'close' } },
  ],
  rules: {
    longEntry: {
      op: 'AND',
      children: [
        {
          op: 'PRICE_RELATION',
          priceField: 'close',
          priceOffset: 0,
          comparator: 'GT',
          target: { kind: 'indicator', indicatorId: 'ema_20', output: 'value', offset: 0 },
        },
        {
          op: 'CROSSES_ABOVE',
          left: { kind: 'indicator', indicatorId: 'rsi_14', output: 'value', offset: 0 },
          right: { kind: 'constant', value: 45 },
        },
      ],
    },
    shortEntry: null,
    longExit: null,
    shortExit: null,
  },
  conflictPolicy: 'skip',
}

const sampleCatalog: StrategyBuilderCatalog = {
  indicators: [],
  operators: [],
  timeframes: ['M5', 'M15', 'M30', 'H1', 'H4', 'D1'],
  limits: { maxIndicators: 12, maxAstDepth: 6, maxAstNodes: 64, maxLookbackOffset: 50 },
  blueprints: [
    {
      key: 'ema_pullback_rsi',
      name: 'EMA Pullback RSI',
      description: 'Trend pullback blueprint',
      marketRegime: 'trend',
      recommendedSymbols: ['EURUSD', 'GBPUSD'],
      recommendedTimeframe: 'M15',
      rationale: 'Controls spread-to-SL ratio.',
      definition: sampleDef,
      riskConfig: createDefaultRiskConfig({ targetRr: 2.2 }),
      executionGuards: { ...createDefaultExecutionGuards(), sessionStartUtc: 7, sessionEndUtc: 20 },
    },
  ],
}

beforeEach(() => {
  const pinia = createPinia()
  createApp({}).use(pinia)
  pinia.use(resetUserStatePlugin)
  setActivePinia(pinia)
  ;[sbApi, sApi, bApi].forEach((g) => Object.values(g).forEach((fn) => fn.mockReset()))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('builderAst helpers & useStrategyBuilderStore', () => {
  it('computes AST node count, depth, and HTF timeframe ordering accurately', () => {
    expect(countConditionNodes(sampleDef.rules.longEntry)).toBe(3)
    expect(computeConditionDepth(sampleDef.rules.longEntry)).toBe(2)
    expect(computeDefinitionStats(sampleDef)).toEqual({ nodeCount: 3, astDepth: 2 })

    expect(isHigherTimeframeValid('H4', 'M15')).toBe(true)
    expect(isHigherTimeframeValid('M15', 'M15')).toBe(false)
    expect(isHigherTimeframeValid('M5', 'M15')).toBe(false)
    expect(isHigherTimeframeValid('D1', 'H4')).toBe(true)
  })

  it('loads catalog, clones blueprint cleanly, validates, and saves v1 then v2', async () => {
    sbApi.getBuilderCatalog.mockResolvedValue(sampleCatalog)
    sbApi.validateStrategyDsl.mockResolvedValue({
      valid: true,
      warmupBars: 40,
      definitionSha256: 'sha-v1',
      nodeCount: 3,
      astDepth: 2,
      warnings: [],
      errors: [],
      ruleSummaryEn: 'Long when close > ema_20 and rsi_14 crosses above 45',
      ruleSummaryEs: 'Compra cuando cierre > ema_20 y rsi_14 cruza arriba de 45',
    })

    const store = useStrategyBuilderStore()
    await store.loadCatalog()
    expect(store.catalog?.blueprints).toHaveLength(1)

    await store.cloneBlueprint('ema_pullback_rsi')
    expect(store.draftName).toBe('EMA Pullback RSI')
    expect(store.draftBlueprintKey).toBe('ema_pullback_rsi')
    expect(store.draftRiskConfig.targetRr).toBe(2.2)
    expect(store.isDirty).toBe(true)
    expect(store.lastValidation?.warmupBars).toBe(40)

    // Save v1 creates a new custom_dsl strategy
    sbApi.createCustomStrategy.mockResolvedValue({
      strategy: {
        id: 's-1',
        name: 'EMA Pullback RSI',
        kind: 'custom_dsl',
        templateKey: null,
        blueprintKey: 'ema_pullback_rsi',
        description: 'Trend pullback blueprint',
        activeVersion: 1,
        activeVersionId: 'v-1',
        createdAt: '2026-12-18T00:00:00Z',
        updatedAt: '2026-12-18T00:00:00Z',
      },
      version: {
        id: 'v-1',
        strategyId: 's-1',
        versionNumber: 1,
        templateKey: null,
        params: {},
        causalityMode: 'closed_bar',
        notes: 'Initial v1',
        definition: sampleDef,
        definitionSha256: 'sha-v1',
        warmupBars: 40,
        lastRigorRunId: null,
        riskConfig: store.draftRiskConfig,
        executionGuards: store.draftExecutionGuards,
        createdAt: '2026-12-18T00:00:00Z',
      },
    })

    const v1 = await store.saveVersion('Initial v1')
    expect(v1?.versionNumber).toBe(1)
    expect(store.selectedStrategyId).toBe('s-1')
    expect(store.selectedVersionId).toBe('v-1')
    expect(store.versions).toHaveLength(1)
    expect(store.isDirty).toBe(false)

    // Modify draft -> dirty -> saveVersion creates v2
    store.setDraftName('EMA Pullback RSI Pro')
    expect(store.isDirty).toBe(true)

    sbApi.createCustomStrategyVersion.mockResolvedValue({
      id: 'v-2',
      strategyId: 's-1',
      versionNumber: 2,
      templateKey: null,
      params: {},
      causalityMode: 'closed_bar',
      notes: 'Tuned',
      definition: sampleDef,
      definitionSha256: 'sha-v2',
      warmupBars: 40,
      lastRigorRunId: null,
      riskConfig: store.draftRiskConfig,
      executionGuards: store.draftExecutionGuards,
      createdAt: '2026-12-18T01:00:00Z',
    })

    const v2 = await store.saveVersion('Tuned')
    expect(sbApi.createCustomStrategyVersion).toHaveBeenCalledWith('s-1', expect.objectContaining({ notes: 'Tuned' }))
    expect(v2?.versionNumber).toBe(2)
    expect(store.selectedVersionId).toBe('v-2')
    expect(store.versions[0].id).toBe('v-2')
    expect(store.isDirty).toBe(false)
  })

  it('auto-saves dirty draft before launching Spec 010 backtest and checks promotion readiness', async () => {
    sbApi.getBuilderCatalog.mockResolvedValue(sampleCatalog)
    sbApi.validateStrategyDsl.mockResolvedValue({
      valid: true,
      warmupBars: 40,
      definitionSha256: 'sha-v1',
      nodeCount: 3,
      astDepth: 2,
      warnings: [],
      errors: [],
      ruleSummaryEn: 'EN',
      ruleSummaryEs: 'ES',
    })
    sbApi.createCustomStrategy.mockResolvedValue({
      strategy: {
        id: 's-new',
        name: 'EMA Pullback RSI',
        kind: 'custom_dsl',
        templateKey: null,
        blueprintKey: 'ema_pullback_rsi',
        description: null,
        activeVersion: 1,
        activeVersionId: 'v-new',
        createdAt: 'c',
        updatedAt: 'u',
      },
      version: {
        id: 'v-new',
        strategyId: 's-new',
        versionNumber: 1,
        templateKey: null,
        params: {},
        causalityMode: 'closed_bar',
        notes: null,
        definition: sampleDef,
        definitionSha256: 'sha-v1',
        warmupBars: 40,
        lastRigorRunId: null,
        riskConfig: createDefaultRiskConfig(),
        executionGuards: createDefaultExecutionGuards(),
        createdAt: 'c',
      },
    })
    bApi.createRun.mockResolvedValue({ id: 'run-014', status: 'queued' })
    sbApi.checkVersionPromotionReadiness.mockResolvedValue({
      strategyId: 's-new',
      versionId: 'v-new',
      definitionSha256: 'sha-v1',
      matchedRunId: 'run-014',
      paperReady: true,
      liveReady: false,
      checks: [{ key: 'data_integrity_passed', label: 'Integrity', passed: true, detail: 'OK' }],
      blockingReasons: [],
    })

    const store = useStrategyBuilderStore()
    await store.loadCatalog()
    await store.cloneBlueprint('ema_pullback_rsi')

    const run = await store.launchBacktest({
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 10000,
      startDate: '2026-01-01',
      endDate: '2026-06-01',
    })

    expect(sbApi.createCustomStrategy).toHaveBeenCalledTimes(1)
    expect(bApi.createRun).toHaveBeenCalledWith(expect.objectContaining({
      strategyId: 's-new',
      strategyVersionId: 'v-new',
      symbol: 'EURUSD',
      timeframe: 'M15',
      validationConfig: expect.objectContaining({
        validationMode: 'is_oos_split',
        benchmarkConfig: expect.objectContaining({ includeBuyAndHold: true }),
        costSweepMultipliers: expect.arrayContaining([1.0, 1.5, 2.0]),
      }),
    }))
    expect(run?.id).toBe('run-014')

    const readiness = await store.checkPromotionReadiness('run-014')
    expect(readiness?.paperReady).toBe(true)
    expect(store.promotionReadiness?.matchedRunId).toBe('run-014')

    // Preserves ApiError requestId and resets cleanly on resetUserStores()
    sbApi.validateStrategyDsl.mockRejectedValueOnce(new ApiError('INTERNAL_ERROR', 'Boom', 500, undefined, 'req-014'))
    await store.validateDraft()
    expect(store.error?.requestId).toBe('req-014')

    resetUserStores()
    expect(store.selectedStrategyId).toBeNull()
    expect(store.versions).toEqual([])
    expect(store.lastValidation).toBeNull()
    expect(store.promotionReadiness).toBeNull()
    expect(store.error).toBeNull()
    expect(store.isDirty).toBe(false)
    expect(store.exporting).toBe(false)
  })

  it('exports saved version via API, builds portable export for dirty/unsaved drafts, and imports JSON into dirty draft', async () => {
    sbApi.validateStrategyDsl.mockResolvedValue({
      valid: true,
      warmupBars: 25,
      definitionSha256: 'sha-imported',
      nodeCount: 2,
      astDepth: 1,
      warnings: [],
      errors: [],
      ruleSummaryEn: 'Long when swing.bos_confirmed > 0',
      ruleSummaryEs: 'Compra cuando swing.bos_confirmed > 0',
    })
    sbApi.createCustomStrategy.mockResolvedValue({
      strategy: {
        id: 's-exp',
        name: 'Saved Strategy',
        kind: 'custom_dsl',
        templateKey: null,
        blueprintKey: null,
        description: null,
        activeVersion: 1,
        activeVersionId: 'v-exp',
        createdAt: 'c',
        updatedAt: 'u',
      },
      version: {
        id: 'v-exp',
        strategyId: 's-exp',
        versionNumber: 1,
        templateKey: null,
        params: {},
        causalityMode: 'closed_bar',
        notes: null,
        definition: sampleDef,
        definitionSha256: 'sha-1',
        warmupBars: 40,
        lastRigorRunId: null,
        riskConfig: createDefaultRiskConfig(),
        executionGuards: createDefaultExecutionGuards(),
        createdAt: 'c',
      },
    })
    sbApi.exportStrategyVersion.mockResolvedValue({
      exportSchemaVersion: 1,
      exportedAt: '2026-12-18T12:00:00Z',
      strategy: {
        id: 's-exp',
        name: 'Saved Strategy',
        description: null,
        kind: 'custom_dsl',
        templateKey: null,
        blueprintKey: null,
      },
      version: {
        id: 'v-exp',
        versionNumber: 1,
        causalityMode: 'closed_bar',
        notes: null,
        params: {},
        definition: sampleDef,
        definitionSha256: 'sha-1',
        warmupBars: 40,
        riskConfig: createDefaultRiskConfig(),
        executionGuards: createDefaultExecutionGuards(),
      },
      ruleSummaryEn: 'EN',
      ruleSummaryEs: 'ES',
    })

    const store = useStrategyBuilderStore()

    // Unsaved draft export works without calling API
    const unsavedExport = await store.exportCurrentConfig()
    expect(sbApi.exportStrategyVersion).not.toHaveBeenCalled()
    expect(unsavedExport?.exportSchemaVersion).toBe(1)
    expect(unsavedExport?.strategy.id).toBe('draft')

    // Save v1, then clean export calls backend API
    store.setDraftName('Saved Strategy')
    await store.saveVersion('v1')
    expect(store.isDirty).toBe(false)

    const savedExport = await store.exportCurrentConfig()
    expect(sbApi.exportStrategyVersion).toHaveBeenCalledWith('s-exp', 'v-exp')
    expect(savedExport?.version.definitionSha256).toBe('sha-1')

    // Import valid standalone JSON while editing existing strategy preserves selectedStrategyId, marks dirty, and validates
    const importedOk = await store.importConfigFromJson(
      JSON.stringify({
        name: 'Imported SMC',
        definition: {
          schema_version: 1,
          base_timeframe: 'M15',
          supported_symbols: ['XAUUSD'],
          indicators: [{ id: 'swing', type: 'SwingPivotStructure', params: { left_bars: 5, right_lag: 3 } }],
          rules: {
            long_entry: {
              op: 'GT',
              left: { kind: 'indicator', indicator_id: 'swing', output: 'bos_confirmed', offset: 0 },
              right: { kind: 'constant', value: 0 },
            },
            short_entry: null,
            long_exit: null,
            short_exit: null,
          },
          conflict_policy: 'skip',
        },
        risk_config: {
          sl_mode: 'atr_multiple',
          sl_atr_mult: 1.5,
          sl_pips: null,
          tp_mode: 'rr_multiple',
          target_rr: 3.0,
          tp_atr_mult: null,
          tp_pips: null,
          sizing_mode: 'fixed_lots',
          fixed_lots: 0.2,
          risk_pct: null,
          risk_usd: null,
          be_trigger_r: null,
          be_offset_pips: 0,
          trail_mode: 'none',
          trail_atr_mult: null,
          trail_r_mult: null,
        },
      }),
    )
    expect(importedOk).toBe(true)
    expect(store.selectedStrategyId).toBe('s-exp')
    expect(store.draftName).toBe('Imported SMC')
    expect(store.draftDefinition.indicators[0].type).toBe('SwingPivotStructure')
    expect(store.draftRiskConfig.targetRr).toBe(3.0)
    expect(store.isDirty).toBe(true)
    expect(sbApi.validateStrategyDsl).toHaveBeenCalled()

    // Invalid JSON sets error and returns false
    const badImport = await store.importConfigFromJson('{broken')
    expect(badImport).toBe(false)
    expect(store.error?.code).toBe('INVALID_IMPORT_JSON')
  })
})
