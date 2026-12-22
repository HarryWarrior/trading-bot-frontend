import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { parsePortableStrategyBundleJson, parseImportedStrategyConfigJson } from '~/features/strategies/api/dslMappers'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import { STRATEGY_ERROR_CODES, strategyErrorKey } from '~/features/strategies/composables/strategyView'
import { createDefaultStrategyDefinition } from '~/features/strategies/composables/builderAst'

vi.mock('~/features/strategies/api/strategiesApi', () => ({
  strategiesApi: {
    listCatalog: vi.fn(),
    listStrategies: vi.fn(),
    createStrategy: vi.fn(),
    getStrategy: vi.fn(),
    addVersion: vi.fn(),
    setStrategyFavorite: vi.fn(),
    setStrategyLock: vi.fn(),
  },
}))

vi.mock('~/features/strategies/api/backtesterApi', () => ({
  backtesterApi: {
    listRuns: vi.fn(),
    listCandleSymbols: vi.fn(),
    createRun: vi.fn(),
    getRun: vi.fn(),
    setRunFavorite: vi.fn(),
    listRunTrades: vi.fn(),
    getRunBenchmarks: vi.fn(),
    getRunCostSensitivity: vi.fn(),
    getTradeChartContext: vi.fn(),
    importCandlesCsv: vi.fn(),
    syncCandles: vi.fn(),
    getCandleSyncStatus: vi.fn(),
  },
}))

vi.mock('~/features/mt5-connection', () => ({
  bridgeApi: {
    listAccounts: vi.fn(),
    listAccountSymbols: vi.fn(),
  },
}))

vi.mock('~/features/strategies/api/executionApi', () => ({
  executionApi: {
    listDeployments: vi.fn(),
    getCapabilities: vi.fn(),
  },
}))

vi.mock('~/features/strategies/api/strategyBuilderApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('~/features/strategies/api/strategyBuilderApi')>()
  return {
    ...actual,
    strategyBuilderApi: {
      ...actual.strategyBuilderApi,
      getBuilderCatalog: vi.fn(),
      validateStrategyDsl: vi.fn(),
      createCustomStrategy: vi.fn(),
      createCustomStrategyVersion: vi.fn(),
      checkVersionPromotionReadiness: vi.fn(),
      exportStrategyVersion: vi.fn(),
    },
  }
})

import { strategiesApi } from '~/features/strategies/api/strategiesApi'
import { backtesterApi } from '~/features/strategies/api/backtesterApi'
import { executionApi } from '~/features/strategies/api/executionApi'
import { strategyBuilderApi } from '~/features/strategies/api/strategyBuilderApi'
import { useStrategiesStore } from '~/features/strategies/stores/strategies'
import { useStrategyBuilderStore } from '~/features/strategies/stores/strategyBuilder'
import type { BacktestRunSummary, StrategyVersion, UserStrategy } from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readComponent = (name: string) =>
  readFileSync(join(root, 'features', 'strategies', 'components', `${name}.vue`), 'utf-8')

const makeStrategy = (overrides: Partial<UserStrategy> = {}): UserStrategy => ({
  id: 'strat-1',
  name: 'SMC BOS + FVG Pullback (v2)',
  kind: 'custom_dsl',
  templateKey: null,
  blueprintKey: 'smc_bos_fvg_pullback',
  description: 'Winning XAUUSD H1 strategy',
  activeVersion: 2,
  activeVersionId: 'ver-2',
  isFavorite: false,
  isLocked: false,
  lockedAt: null,
  lockedReason: null,
  createdAt: '2026-12-18T10:00:00Z',
  updatedAt: '2026-12-21T10:00:00Z',
  ...overrides,
})

const makeRun = (overrides: Partial<BacktestRunSummary> = {}): BacktestRunSummary => ({
  id: 'run-1',
  strategyId: 'strat-1',
  strategyVersionId: 'ver-2',
  strategyKind: 'custom_dsl',
  templateKey: null,
  symbol: 'XAUUSD',
  timeframe: 'H1',
  initialBalance: 5000,
  spreadPoints: 12,
  commissionPerLot: 7,
  slippagePoints: 2,
  status: 'completed',
  progressPct: 100,
  ambiguousBarsCount: 0,
  reconciliationOk: true,
  reconciliationDelta: 0,
  errorMessage: null,
  metrics: {
    totalTrades: 42,
    winningTrades: 21,
    losingTrades: 21,
    winRatePct: 50,
    payoffRatio: 2.1,
    netProfit: 2023.89,
    grossProfit: 4000,
    grossLoss: -1976.11,
    profitFactor: 2.02,
    expectancy: 48.19,
    maxDrawdownUsd: 327.0,
    maxDrawdownPct: 6.54,
    sharpeRatio: 1.85,
    sortinoRatio: 2.6,
    calmarRatio: 2.8,
    cagrPct: 18.5,
    ulcerIndex: 2.1,
    var95Pct: 1.0,
    cvar95Pct: 1.2,
    avgR: 0.45,
    expectancyR: 0.45,
    sqn: 2.1,
    totalSwapUsd: 0,
    skippedRiskTooSmallCount: 0,
    spreadBlockedCount: 0,
    exposurePct: 12,
    turnoverPer30d: 4,
  },
  validationMode: 'walk_forward',
  warnings: [],
  dataIntegrityPassed: true,
  representativePicks: null,
  isFavorite: false,
  startDate: null,
  endDate: null,
  createdAt: '2026-12-18T12:00:00Z',
  startedAt: null,
  completedAt: '2026-12-18T12:01:00Z',
  updatedAt: '2026-12-18T12:01:00Z',
  ...overrides,
})

const makeVersion = (overrides: Partial<StrategyVersion> = {}): StrategyVersion => ({
  id: 'ver-2',
  strategyId: 'strat-1',
  versionNumber: 2,
  templateKey: null,
  params: {},
  causalityMode: 'closed_bar',
  notes: 'Winning risk config',
  definition: createDefaultStrategyDefinition(),
  definitionSha256: 'abc123def456',
  warmupBars: 50,
  lastRigorRunId: null,
  riskConfig: null,
  executionGuards: null,
  createdAt: '2026-12-21T10:00:00Z',
  ...overrides,
})

const TEMPLATE_BUNDLE_JSON = JSON.stringify({
  export_schema_version: 1,
  strategy: {
    id: 'tpl-1',
    name: 'London/NY Session Breakout 2.5R',
    kind: 'template',
    template_key: 'session_breakout_london_ny',
    description: 'Champion template',
  },
  version: {
    id: 'ver-tpl-2',
    version_number: 2,
    params: { point: 0.01 },
    risk_config: {
      sl_mode: 'atr_multiple',
      sl_atr_mult: 1.75,
      tp_mode: 'rr_multiple',
      target_rr: 3.0,
      sizing_mode: 'risk_pct',
      risk_pct: 0.75,
      be_trigger_r: 1.5,
      trail_mode: 'atr',
      trail_atr_mult: 2.5,
    },
    execution_guards: {
      max_spread_to_sl_ratio: 0.15,
    },
    notes: 'WF 4/4 champion',
  },
})

const CUSTOM_DSL_BUNDLE_JSON = JSON.stringify({
  export_schema_version: 1,
  strategy: {
    id: 'dsl-1',
    name: 'Imported Custom Champion',
    kind: 'custom_dsl',
    blueprint_key: 'smc_bos_fvg_pullback',
    description: 'Custom DSL bundle',
  },
  version: {
    id: 'ver-dsl-2',
    version_number: 2,
    definition: {
      schema_version: 1,
      base_timeframe: 'H1',
      supported_symbols: ['XAUUSD'],
      indicators: [{ id: 'ema_fast', type: 'EMA', params: { period: 20 }, timeframe: 'H1' }],
      rules: {
        long_entry: {
          op: 'GT',
          left: { kind: 'price', field: 'close', offset: 1 },
          right: { kind: 'indicator', indicator_id: 'ema_fast', output: 'value', offset: 1 },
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
      tp_mode: 'rr_multiple',
      target_rr: 3.0,
      sizing_mode: 'risk_pct',
      risk_pct: 1.0,
    },
    execution_guards: {
      max_spread_to_sl_ratio: 0.15,
    },
  },
})

describe('strategy favorites, approval lock, and portable JSON import', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers STRATEGY_LOCKED and INVALID_IMPORT_JSON error keys with EN/ES parity', () => {
    expect(STRATEGY_ERROR_CODES).toContain('STRATEGY_LOCKED')
    expect(STRATEGY_ERROR_CODES).toContain('INVALID_IMPORT_JSON')
    expect(strategyErrorKey('STRATEGY_LOCKED')).toBe('strategies.errors.STRATEGY_LOCKED')
    expect(strategyErrorKey('INVALID_IMPORT_JSON')).toBe('strategies.errors.INVALID_IMPORT_JSON')

    const enKeys = Object.keys(strategiesMessages.en).sort()
    const esKeys = Object.keys(strategiesMessages.es).sort()
    expect(esKeys).toEqual(enKeys)
  })

  it('parses both template and custom_dsl portable strategy export bundles', () => {
    const tpl = parsePortableStrategyBundleJson(TEMPLATE_BUNDLE_JSON)
    expect(tpl.kind).toBe('template')
    if (tpl.kind === 'template') {
      expect(tpl.templateKey).toBe('session_breakout_london_ny')
      expect(tpl.name).toBe('London/NY Session Breakout 2.5R')
      expect(tpl.params).toEqual({ point: 0.01 })
      expect(tpl.riskConfig?.riskPct).toBe(0.75)
      expect(tpl.riskConfig?.targetRr).toBe(3.0)
      expect(tpl.executionGuards?.maxSpreadToSlRatio).toBe(0.15)
    }

    const dsl = parsePortableStrategyBundleJson(CUSTOM_DSL_BUNDLE_JSON)
    expect(dsl.kind).toBe('custom_dsl')
    if (dsl.kind === 'custom_dsl') {
      expect(dsl.name).toBe('Imported Custom Champion')
      expect(dsl.definition.baseTimeframe).toBe('H1')
      expect(dsl.definition.supportedSymbols).toEqual(['XAUUSD'])
      expect(dsl.riskConfig?.riskPct).toBe(1.0)
    }

    expect(() => parsePortableStrategyBundleJson('{bad json')).toThrow(/Invalid JSON/)
    expect(() => parseImportedStrategyConfigJson(TEMPLATE_BUNDLE_JSON)).toThrow()
  })

  it('merges favorited backtest runs beyond the default first page in loadWorkspace', async () => {
    const recentRun = makeRun({ id: 'run-recent', isFavorite: false })
    const oldFavRun = makeRun({ id: 'run-old-fav', isFavorite: true })
    const sharedFavRun = makeRun({ id: 'run-shared', isFavorite: true })

    vi.mocked(strategiesApi.listCatalog).mockResolvedValue([])
    vi.mocked(strategiesApi.listStrategies).mockResolvedValue({
      items: [makeStrategy()],
      pagination: { page: 1, pageSize: 100, totalItems: 1, totalPages: 1, hasNext: false, hasPrev: false },
    })
    vi.mocked(backtesterApi.listRuns)
      .mockResolvedValueOnce({
        items: [recentRun, sharedFavRun],
        pagination: { page: 1, pageSize: 50, totalItems: 132, totalPages: 3, hasNext: true, hasPrev: false },
      })
      .mockResolvedValueOnce({
        items: [sharedFavRun, oldFavRun],
        pagination: { page: 1, pageSize: 100, totalItems: 2, totalPages: 1, hasNext: false, hasPrev: false },
      })
    vi.mocked(backtesterApi.listCandleSymbols).mockResolvedValue([])
    vi.mocked(executionApi.listDeployments).mockResolvedValue({
      items: [],
      pagination: { page: 1, pageSize: 50, totalItems: 0, totalPages: 1, hasNext: false, hasPrev: false },
    })
    vi.mocked(executionApi.getCapabilities).mockResolvedValue({
      brokerProfile: 'mt5-hedging',
      supportedOrderTypes: ['market'],
      supportedModes: ['paper'],
      allowsShorting: true,
      hedgingAllowed: true,
    } as never)

    const store = useStrategiesStore()
    await store.loadWorkspace()

    expect(backtesterApi.listRuns).toHaveBeenCalledWith(1, 50, false)
    expect(backtesterApi.listRuns).toHaveBeenCalledWith(1, 100, true)
    expect(store.runs.map((r) => r.id)).toEqual(['run-recent', 'run-shared', 'run-old-fav'])
  })

  it('toggles strategy favorite and approval lock and imports both bundle kinds', async () => {
    const store = useStrategiesStore()
    const base = makeStrategy()
    store.strategies = [base]
    store.selectedStrategy = base

    vi.mocked(strategiesApi.setStrategyFavorite).mockResolvedValue(makeStrategy({ isFavorite: true }))
    const fav = await store.toggleStrategyFavorite(base.id, true)
    expect(fav?.isFavorite).toBe(true)
    expect(store.strategies[0].isFavorite).toBe(true)
    expect(store.selectedStrategy?.isFavorite).toBe(true)

    vi.mocked(strategiesApi.setStrategyLock).mockResolvedValue(
      makeStrategy({ isFavorite: true, isLocked: true, lockedReason: 'WF 4/4 approved' }),
    )
    const locked = await store.toggleStrategyLock(base.id, true, 'WF 4/4 approved')
    expect(locked?.isLocked).toBe(true)
    expect(store.strategies[0].lockedReason).toBe('WF 4/4 approved')

    const tplCreated = makeStrategy({ id: 'tpl-created', kind: 'template', templateKey: 'session_breakout_london_ny' })
    vi.mocked(strategiesApi.createStrategy).mockResolvedValue({
      strategy: tplCreated,
      version: makeVersion({ id: 'ver-tpl', strategyId: tplCreated.id, versionNumber: 1 }),
    })
    const importedTpl = await store.importStrategyFromJson(TEMPLATE_BUNDLE_JSON)
    expect(importedTpl?.id).toBe('tpl-created')
    expect(strategiesApi.createStrategy).toHaveBeenCalledTimes(1)

    const dslCreated = makeStrategy({ id: 'dsl-created', kind: 'custom_dsl' })
    vi.mocked(strategyBuilderApi.createCustomStrategy).mockResolvedValue({
      strategy: dslCreated,
      version: makeVersion({ id: 'ver-dsl', strategyId: dslCreated.id, versionNumber: 1 }),
    })
    const importedDsl = await store.importStrategyFromJson(CUSTOM_DSL_BUNDLE_JSON)
    expect(importedDsl?.id).toBe('dsl-created')
    expect(strategyBuilderApi.createCustomStrategy).toHaveBeenCalledTimes(1)

    const bad = await store.importStrategyFromJson('{invalid')
    expect(bad).toBeNull()
    expect(store.errorCode).toBe('INVALID_IMPORT_JSON')
  })

  it('loads lock state and resets active strategy identity when importing JSON in strategyBuilder store', async () => {
    const store = useStrategyBuilderStore()
    vi.mocked(strategiesApi.getStrategy).mockResolvedValue({
      strategy: makeStrategy({ isLocked: true, lockedReason: 'Approved champion' }),
      versions: [makeVersion()],
    })
    vi.mocked(strategyBuilderApi.validateStrategyDsl).mockResolvedValue({
      valid: true,
      errors: [],
      warnings: [],
      warmupBars: 50,
      nodeCount: 1,
      astDepth: 1,
      definitionSha256: 'sha256',
      ruleSummaryEn: 'ok',
      ruleSummaryEs: 'ok',
    })

    await store.loadStrategy('strat-1', 'ver-2')
    expect(store.selectedStrategyId).toBe('strat-1')
    expect(store.isLocked).toBe(true)
    expect(store.lockedReason).toBe('Approved champion')

    // Importing a portable bundle while locked detaches identity & clears lock
    const ok = await store.importConfigFromJson(CUSTOM_DSL_BUNDLE_JSON)
    expect(ok).toBe(true)
    expect(store.selectedStrategyId).toBeNull()
    expect(store.selectedVersionId).toBeNull()
    expect(store.versions).toEqual([])
    expect(store.isLocked).toBe(false)
    expect(store.lockedReason).toBeNull()
    expect(store.draftName).toBe('Imported Custom Champion')

    // Importing a portable bundle from a different strategy while unlocked also detaches
    vi.mocked(strategiesApi.getStrategy).mockResolvedValue({
      strategy: makeStrategy({ id: 'strat-unlocked', isLocked: false, lockedReason: null }),
      versions: [makeVersion({ strategyId: 'strat-unlocked' })],
    })
    await store.loadStrategy('strat-unlocked', 'ver-2')
    expect(store.selectedStrategyId).toBe('strat-unlocked')
    expect(store.isLocked).toBe(false)
    const okOther = await store.importConfigFromJson(CUSTOM_DSL_BUNDLE_JSON)
    expect(okOther).toBe(true)
    expect(store.selectedStrategyId).toBeNull()
  })

  it('wires favorite, lock, import, strategy names, validation mode, and max DD in UI components', () => {
    const catalogVue = readComponent('StrategyCatalogPanel')
    expect(catalogVue).toContain('catalog-filter-favorites')
    expect(catalogVue).toContain('catalog-filter-locked')
    expect(catalogVue).toContain('catalog-import-json-btn')
    expect(catalogVue).toContain('toggle-strategy-favorite-')
    expect(catalogVue).toContain('toggle-strategy-lock-')
    expect(catalogVue).toContain('strategy-locked-badge-')

    const historyVue = readComponent('BacktestHistoryPanel')
    expect(historyVue).toContain('resolveStrategyName(r)')
    expect(historyVue).toContain('history-validation-mode-')
    expect(historyVue).toContain('history-max-dd-')
    expect(historyVue).toContain('maxDrawdownPct.toFixed(2)')

    const barVue = readComponent('StrategyVersionHistoryBar')
    expect(barVue).toContain('builder-locked-badge')
    expect(barVue).toContain('builder-toggle-lock-btn')

    const previewVue = readComponent('StrategyRulePreviewCard')
    expect(previewVue).toContain('builder-locked-readonly-notice')
    expect(previewVue).toContain('!hasValidRules || isLocked')

    const backtestVue = readComponent('BacktestRunPanel')
    expect(backtestVue).toContain(':strategies="strategies"')
    expect(backtestVue).toContain('sortedStrategies')
    expect(backtestVue).toContain("s.isFavorite ? '★ ' : ''")
    expect(backtestVue).toContain('Boolean(currentStrategy?.isLocked)')
    expect(backtestVue).toContain('Boolean(selectedRunStrategy?.isLocked)')

    const deploymentVue = readComponent('DeploymentPanel')
    expect(deploymentVue).toContain('sortedStrategies')
    expect(deploymentVue).toContain("s.isFavorite ? '★ ' : ''")

    expect(catalogVue).toContain('Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))')
    expect(historyVue).toContain('Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))')
  })
})
