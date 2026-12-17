import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strategiesApi, toStrategy, toStrategyTemplate, toStrategyVersion } from '~/features/strategies/api/strategiesApi'
import { backtesterApi, toBacktestRunDetail, toBacktestTrade, toCandleSyncJob } from '~/features/strategies/api/backtesterApi'
import { executionApi, toCapabilities, toDeployment, toExecutionEvent, toKillSwitchStatus } from '~/features/strategies/api/executionApi'

const fetchMock = vi.fn()
const ok = (data: unknown) => ({ success: true, data, message: 'ok', meta: { timestamp: 't', version: 'v1' } })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('$fetch', fetchMock)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBaseUrl: '', apiVersion: 'v1' } }))
})

describe('strategiesApi mappers and HTTP calls', () => {
  it('maps catalog templates and user strategy versions from snake_case', async () => {
    const tplDto = {
      key: 'ema_atr_trend',
      name: 'EMA + ATR Trend',
      description: 'Causal crossover',
      default_params: { fast_period: 12 },
      param_schema: { fast_period: { type: 'int', min: 2, max: 100 } },
      supported_timeframes: ['M15', 'H1'],
    }
    const stratDto = {
      id: 's1',
      name: 'My Strategy',
      template_key: 'ema_atr_trend',
      description: 'Desc',
      active_version: 1,
      created_at: '2026-03-02T12:00:00Z',
      updated_at: '2026-03-02T12:00:00Z',
    }
    const verDto = {
      id: 'v1',
      strategy_id: 's1',
      version_number: 1,
      template_key: 'ema_atr_trend',
      params: { fast_period: 12 },
      causality_mode: 'closed_bar_t_to_t_plus_1',
      notes: 'v1',
      created_at: '2026-03-02T12:00:00Z',
    }

    expect(toStrategyTemplate(tplDto)).toMatchObject({ key: 'ema_atr_trend', supportedTimeframes: ['M15', 'H1'] })
    expect(toStrategy(stratDto)).toMatchObject({ id: 's1', activeVersion: 1 })
    expect(toStrategyVersion(verDto)).toMatchObject({ id: 'v1', strategyId: 's1', causalityMode: 'closed_bar_t_to_t_plus_1' })

    fetchMock.mockResolvedValueOnce(ok({ items: [tplDto] }))
    const catalog = await strategiesApi.listCatalog()
    expect(catalog[0].defaultParams).toEqual({ fast_period: 12 })
    expect(fetchMock.mock.calls[0][0]).toBe('/strategies/catalog')
  })
})

describe('backtesterApi mappers and HTTP calls', () => {
  it('maps run metrics (including nullable profitFactor) and ambiguousBarsCount', async () => {
    const runDto = {
      id: 'r1',
      strategy_id: 's1',
      strategy_version_id: 'v1',
      template_key: 'ema_atr_trend',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initial_balance: 5000,
      spread_points: 10,
      commission_per_lot: 7,
      slippage_points: 2,
      status: 'completed',
      progress_pct: 100,
      ambiguous_bars_count: 3,
      reconciliation_ok: true,
      reconciliation_delta: 0,
      error_message: null,
      params: { fast_period: 12 },
      metrics: {
        total_trades: 4,
        winning_trades: 3,
        losing_trades: 1,
        win_rate_pct: 75,
        net_profit: 120.5,
        gross_profit: 150,
        gross_loss: 29.5,
        profit_factor: null,
        expectancy: 30.12,
        max_drawdown_usd: 25,
        max_drawdown_pct: 0.5,
        sharpe_ratio: 1.85,
        sortino_ratio: 2.1,
        calmar_ratio: 4.5,
        cagr_pct: 18.2,
        ulcer_index: 0.4,
        var_95_pct: 0.9,
        cvar_95_pct: 1.2,
      },
      equity_curve: [{ time: '2026-03-02T12:00:00Z', balance: 5000, equity: 5120.5, drawdown_pct: 0 }],
      created_at: '2026-03-02T12:00:00Z',
      started_at: '2026-03-02T12:00:01Z',
      completed_at: '2026-03-02T12:00:02Z',
      updated_at: '2026-03-02T12:00:02Z',
    }
    const tradeDto = {
      trade_number: 1,
      symbol: 'EURUSD',
      side: 'BUY',
      volume_lots: 0.1,
      entry_time: '2026-03-02T12:15:00Z',
      entry_price: 1.1,
      exit_time: '2026-03-02T12:30:00Z',
      exit_price: 1.095,
      sl: 1.095,
      tp: 1.105,
      exit_reason: 'SL',
      gross_pnl: -50,
      commission: 0.7,
      net_pnl: -50.7,
      intra_bar_ambiguous: true,
    }

    const mappedRun = toBacktestRunDetail(runDto)
    expect(mappedRun.ambiguousBarsCount).toBe(3)
    expect(mappedRun.reconciliationOk).toBe(true)
    expect(mappedRun.metrics?.profitFactor).toBeNull()
    expect(toBacktestTrade(tradeDto).intraBarAmbiguous).toBe(true)

    fetchMock.mockResolvedValueOnce(ok({ symbol: 'EURUSD', timeframe: 'M15', candles_imported: 10 }))
    const imported = await backtesterApi.importCandlesCsv('EURUSD', 'M15', 'time,open,high,low,close\n...')
    expect(imported.candlesImported).toBe(10)
    expect(fetchMock.mock.calls[0][0]).toBe('/backtester/candles/import')
  })

  it('formats YYYY-MM-DD startDate/endDate, preserves ISO strings, and omits blank dates in createRun', async () => {
    const runDto = {
      id: 'r2',
      strategy_id: 's1',
      strategy_version_id: 'v1',
      template_key: 'ema_atr_trend',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initial_balance: 5000,
      spread_points: 12,
      commission_per_lot: 7,
      slippage_points: 2,
      status: 'queued',
      progress_pct: 0,
      ambiguous_bars_count: 0,
      reconciliation_ok: null,
      reconciliation_delta: null,
      error_message: null,
      params: {},
      metrics: null,
      equity_curve: [],
      created_at: '2026-03-02T12:00:00Z',
      started_at: null,
      completed_at: null,
      updated_at: '2026-03-02T12:00:00Z',
    }

    fetchMock.mockResolvedValueOnce(ok({ run: runDto }))
    await backtesterApi.createRun({
      strategyId: 's1',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 5000,
      startDate: '2026-03-01',
      endDate: '2026-03-10',
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/backtester/runs')
    expect(fetchMock.mock.calls[0][1].body).toMatchObject({
      strategy_id: 's1',
      start_date: '2026-03-01T00:00:00Z',
      end_date: '2026-03-10T23:59:59Z',
    })

    fetchMock.mockResolvedValueOnce(ok({ run: runDto }))
    await backtesterApi.createRun({
      strategyId: 's1',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 5000,
      startDate: '2026-03-01T06:00:00Z',
      endDate: '2026-03-10T18:30:00Z',
    })
    expect(fetchMock.mock.calls[1][1].body).toMatchObject({
      start_date: '2026-03-01T06:00:00Z',
      end_date: '2026-03-10T18:30:00Z',
    })

    fetchMock.mockResolvedValueOnce(ok({ run: runDto }))
    await backtesterApi.createRun({
      strategyId: 's1',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 5000,
      startDate: '',
      endDate: null,
    })
    expect(fetchMock.mock.calls[2][1].body).not.toHaveProperty('start_date')
    expect(fetchMock.mock.calls[2][1].body).not.toHaveProperty('end_date')
  })

  it('maps CandleSyncJob and calls syncCandles / getCandleSyncStatus with formatted dates', async () => {
    const syncDto = {
      command_id: 'cmd-1/a',
      account_ref: '12345@Demo',
      status: 'PENDING',
      message: 'Queued candle sync',
      symbol: 'EURUSD',
      timeframe: 'M15',
    }
    expect(toCandleSyncJob(syncDto)).toEqual({
      commandId: 'cmd-1/a',
      accountRef: '12345@Demo',
      status: 'PENDING',
      message: 'Queued candle sync',
      symbol: 'EURUSD',
      timeframe: 'M15',
    })

    fetchMock.mockResolvedValueOnce(ok(syncDto))
    const job = await backtesterApi.syncCandles({
      symbol: 'EURUSD',
      timeframe: 'M15',
      startDate: '2026-03-01',
      endDate: '2026-03-10',
      accountRef: '12345@Demo',
    })
    expect(job.commandId).toBe('cmd-1/a')
    expect(fetchMock.mock.calls[0][0]).toBe('/backtester/candles/sync')
    expect(fetchMock.mock.calls[0][1].body).toEqual({
      symbol: 'EURUSD',
      timeframe: 'M15',
      start_date: '2026-03-01T00:00:00Z',
      end_date: '2026-03-10T23:59:59Z',
      account_ref: '12345@Demo',
    })

    fetchMock.mockResolvedValueOnce(ok({ ...syncDto, status: 'ACKED_DONE', message: 'Synced 960 bars' }))
    const status = await backtesterApi.getCandleSyncStatus('cmd-1/a')
    expect(fetchMock.mock.calls[1][0]).toBe('/backtester/candles/sync/cmd-1%2Fa')
    expect(status.status).toBe('ACKED_DONE')
    expect(status.message).toBe('Synced 960 bars')
  })
})

describe('executionApi mappers and HTTP calls', () => {
  it('maps deployment, Mandate promotion, events, capabilities, and kill switch', async () => {
    const depDto = {
      id: 'd1',
      name: 'EURUSD Bot',
      strategy_id: 's1',
      strategy_version_id: 'v1',
      template_key: 'ema_atr_trend',
      symbol: 'EURUSD',
      timeframe: 'M15',
      account_ref: '123@Demo',
      mode: 'live',
      status: 'live_running',
      min_paper_trades: 10,
      paper_trades_count: 12,
      daily_realized_loss_usd: 15,
      open_positions: [
        { position_ticket: 901, symbol: 'EURUSD', side: 'BUY', volume_lots: 0.15, entry_price: 1.1, sl: 1.095, tp: 1.11 },
      ],
      pending_commands: [],
      active_mandate_id: 'm1',
      has_unresolved_mismatch: false,
      last_bar_time: '2026-03-02T12:00:00Z',
      last_error: null,
      created_at: '2026-03-02T12:00:00Z',
      updated_at: '2026-03-02T12:00:00Z',
    }
    expect(toDeployment(depDto)).toMatchObject({
      id: 'd1',
      paperTradesCount: 12,
      minPaperTrades: 10,
      activeMandateId: 'm1',
      hasUnresolvedMismatch: false,
    })
    expect(toCapabilities({
      broker: 'mt5-hedging', hedging_mode: true, close_by_ticket_required: true,
      market: true, limit: true, stop: true, bracket: true, oco: false, trailing: false,
    }).closeByTicketRequired).toBe(true)
    expect(toExecutionEvent({
      id: 'e1', seq: 1, event_type: 'CLAMP_EVENT', payload: { clamped: '0.15' },
      prev_hash: 'GENESIS', record_hash: 'abc', created_at: '2026-03-02T12:00:00Z',
    }).recordHash).toBe('abc')
    expect(toKillSwitchStatus({
      active: true, reason: 'Daily limit', activated_at: '2026-03-02T12:00:00Z',
      updated_at: '2026-03-02T12:00:00Z', halted_deployments: 1,
    }).haltedDeployments).toBe(1)

    fetchMock.mockResolvedValueOnce(ok({ deployment: depDto }))
    await executionApi.promoteLive('d1', {
      expectedTradeMode: 'demo',
      maxDailyLossUsd: 200,
      maxPositionLots: 0.15,
      maxOpenPositions: 2,
      allowedSymbols: ['EURUSD'],
      expiresAt: '2026-03-09T12:00:00Z',
      consentPhrase: 'promote-live',
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/execution/deployments/d1/promote-live')
    expect(fetchMock.mock.calls[0][1].body).toMatchObject({
      expected_trade_mode: 'demo',
      max_daily_loss_usd: 200,
      consent_phrase: 'promote-live',
    })
  })
})
