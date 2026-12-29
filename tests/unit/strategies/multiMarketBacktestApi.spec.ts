import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const apiMock = {
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}

vi.mock('~/features/mt5-connection', () => ({
  bridgeApi: { listAccountSymbols: vi.fn() },
}))

vi.mock('~/composables/useApiClient', () => ({
  useApiClient: () => apiMock,
  ApiError: class ApiError extends Error {
    code: string
    status: number
    requestId: string | null
    constructor(code: string, message: string, status = 400, requestId: string | null = null) {
      super(message)
      this.code = code
      this.status = status
      this.requestId = requestId
    }
  },
}))

import { backtesterApi } from '~/features/strategies/api/backtesterApi'
import { useStrategiesStore } from '~/features/strategies/stores/strategies'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import { getHelpTopicEntry } from '~/features/help/data/glossary'

const sampleBatchDto = {
  id: 'batch-1',
  strategy_id: 'strat-1',
  strategy_version_id: 'ver-1',
  strategy_name: 'EMA Trend M15',
  timeframe: 'M15',
  symbols: ['EURUSD', 'XAUUSD', 'NAS100'],
  initial_balance: 10000,
  status: 'partial_failed',
  total_symbols: 3,
  completed_symbols: 2,
  failed_symbols: 1,
  passed_symbols: 1,
  pass_rate_pct: 50,
  mean_return_pct: 4.5,
  median_profit_factor: 1.33,
  best_symbol: 'EURUSD',
  is_favorite: false,
  created_at: '2026-12-29T10:00:00Z',
  started_at: '2026-12-29T10:00:01Z',
  completed_at: '2026-12-29T10:00:05Z',
  start_date: null,
  end_date: null,
  error_message: null,
  items: [
    {
      symbol: 'EURUSD',
      run_id: 'run-1',
      asset_class: 'forex',
      spec_source: 'override',
      status: 'completed',
      error_message: null,
      net_profit: 1200,
      return_pct: 12,
      profit_factor: 1.8,
      sharpe_ratio: 1.5,
      max_drawdown_pct: 4.2,
      win_rate_pct: 58,
      expectancy_r: 0.4,
      total_trades: 25,
      passed: true,
    },
    {
      symbol: 'NAS100',
      run_id: 'run-3',
      asset_class: 'indices',
      spec_source: 'default',
      status: 'failed',
      error_message: 'Insufficient candles',
      net_profit: null,
      return_pct: null,
      profit_factor: null,
      sharpe_ratio: null,
      max_drawdown_pct: null,
      win_rate_pct: null,
      expectancy_r: null,
      total_trades: 0,
      passed: false,
    },
  ],
  aggregate: {
    total_symbols: 3,
    completed_symbols: 2,
    failed_symbols: 1,
    passed_symbols: 1,
    pass_rate_pct: 50,
    median_profit_factor: 1.33,
    mean_expectancy_r: 0.15,
    mean_return_pct: 4.5,
    worst_max_drawdown_pct: 9.8,
    best_symbol: 'EURUSD',
    worst_symbol: 'XAUUSD',
    symbol_curves: [
      {
        symbol: 'EURUSD',
        points: [
          { time: '2026-12-01T00:00:00Z', return_pct: 0 },
          { time: '2026-12-15T00:00:00Z', return_pct: 12 },
        ],
      },
    ],
    composite_curve: [
      { time: '2026-12-01T00:00:00Z', return_pct: 0 },
      { time: '2026-12-15T00:00:00Z', return_pct: 4.5 },
    ],
  },
}

describe('Spec 020 — Multi-Market Backtest API, Store & i18n', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('maps createBatch, listBatches, getBatch, and setBatchFavorite cleanly', async () => {
    apiMock.post.mockResolvedValueOnce({ batch: sampleBatchDto })
    const created = await backtesterApi.createBatch({
      strategyId: 'strat-1',
      strategyVersionId: 'ver-1',
      symbols: ['EURUSD', 'XAUUSD', 'NAS100'],
      timeframe: 'M15',
      initialBalance: 10000,
      perSymbolSpecs: {
        EURUSD: { pipSize: 0.0001, contractSize: 100000 },
      },
    })
    expect(apiMock.post).toHaveBeenCalledWith(
      '/backtester/batches',
      expect.objectContaining({
        strategy_id: 'strat-1',
        symbols: ['EURUSD', 'XAUUSD', 'NAS100'],
        per_symbol_specs: expect.objectContaining({
          EURUSD: expect.objectContaining({ pip_size: 0.0001, contract_size: 100000 }),
        }),
      }),
    )
    expect(created.id).toBe('batch-1')
    expect(created.status).toBe('partial_failed')
    expect(created.items[0].specSource).toBe('override')
    expect(created.aggregate?.compositeCurve).toHaveLength(2)

    apiMock.get.mockResolvedValueOnce({
      items: [sampleBatchDto],
      pagination: { page: 1, page_size: 20, total_items: 1, total_pages: 1, has_next: false, has_prev: false },
    })
    const listed = await backtesterApi.listBatches(1, 20, 'strat-1', true)
    expect(apiMock.get).toHaveBeenCalledWith('/backtester/batches', {
      page: 1,
      page_size: 20,
      strategy_id: 'strat-1',
      favorites_only: true,
    })
    expect(listed.items).toHaveLength(1)

    apiMock.patch.mockResolvedValueOnce({ batch: { ...sampleBatchDto, is_favorite: true } })
    const fav = await backtesterApi.setBatchFavorite('batch-1', true)
    expect(fav.isFavorite).toBe(true)
  })

  it('manages batches state in useStrategiesStore and clears on reset()', async () => {
    const store = useStrategiesStore()
    apiMock.post.mockResolvedValueOnce({ batch: sampleBatchDto })
    const result = await store.runMultiMarketBacktest({
      strategyId: 'strat-1',
      symbols: ['EURUSD', 'XAUUSD', 'NAS100'],
      timeframe: 'M15',
      initialBalance: 10000,
    })
    expect(result?.id).toBe('batch-1')
    expect(store.selectedBatch?.id).toBe('batch-1')
    expect(store.batches).toHaveLength(1)

    store.reset()
    expect(store.batches).toEqual([])
    expect(store.selectedBatch).toBeNull()
  })

  it('maintains strict EN/ES i18n parity for multimarket keys and glossary entry', () => {
    const enKeys = Object.keys(strategiesMessages.en).filter((k) => k.startsWith('strategies.multimarket.'))
    const esKeys = Object.keys(strategiesMessages.es).filter((k) => k.startsWith('strategies.multimarket.'))
    expect(enKeys.length).toBeGreaterThanOrEqual(20)
    expect(esKeys.sort()).toEqual(enKeys.sort())

    const topic = getHelpTopicEntry('multi_market_backtest')
    expect(topic).not.toBeNull()
    expect(topic?.title.en).toBeTruthy()
    expect(topic?.title.es).toBeTruthy()
  })
})
