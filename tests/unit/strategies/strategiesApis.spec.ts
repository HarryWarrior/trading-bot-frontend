import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strategiesApi, toStrategy, toStrategyTemplate, toStrategyVersion } from '~/features/strategies/api/strategiesApi'
import {
  backtesterApi,
  toBacktestRunDetail,
  toBacktestTrade,
  toCandleSyncJob,
  toRunBenchmarks,
  toRunCostSensitivity,
  toTradeChartContext,
} from '~/features/strategies/api/backtesterApi'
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

  it('maps Spec 010 marketRegime and recommendedRiskConfig on catalog presets', () => {
    const presetDto = {
      key: 'london_ny_breakout_rr',
      name: 'London/NY Breakout 2.5R',
      description: 'Session range breakout',
      default_params: { box_start_utc: 0, box_end_utc: 6 },
      param_schema: {},
      supported_timeframes: ['M15', 'H1'],
      market_regime: 'session_breakout',
      recommended_risk_config: {
        sl_mode: 'pips',
        sl_atr_mult: null,
        sl_pips: 20,
        tp_mode: 'rr_multiple',
        target_rr: 2.5,
        tp_atr_mult: null,
        tp_pips: null,
        sizing_mode: 'risk_pct_equity',
        fixed_lots: null,
        risk_pct: 1.0,
        risk_usd: null,
        be_trigger_r: 1.0,
        be_offset_pips: 1,
        trail_mode: 'none',
        trail_atr_mult: null,
        trail_r_mult: null,
      },
    }
    const mapped = toStrategyTemplate(presetDto)
    expect(mapped.marketRegime).toBe('session_breakout')
    expect(mapped.recommendedRiskConfig).toMatchObject({
      slMode: 'pips',
      slPips: 20,
      tpMode: 'rr_multiple',
      targetRr: 2.5,
      sizingMode: 'risk_pct_equity',
      riskPct: 1.0,
      beTriggerR: 1.0,
      beOffsetPips: 1,
      trailMode: 'none',
    })
  })

  it('serializes riskConfig and executionGuards in createStrategy and addVersion and maps version fields', async () => {
    const riskConfig = {
      slMode: 'pips' as const,
      slAtrMult: null,
      slPips: 20,
      tpMode: 'rr_multiple' as const,
      targetRr: 2.5,
      tpAtrMult: null,
      tpPips: null,
      sizingMode: 'risk_pct_equity' as const,
      fixedLots: null,
      riskPct: 1,
      riskUsd: null,
      beTriggerR: 1,
      beOffsetPips: 1,
      trailMode: 'none' as const,
      trailAtrMult: null,
      trailRMult: null,
    }
    const executionGuards = {
      sessionStartUtc: 7,
      sessionEndUtc: 17,
      maxSpreadPips: 2.0,
      maxSpreadToSlRatio: 0.15,
    }
    const verDto = {
      id: 'v2',
      strategy_id: 's1',
      version_number: 2,
      template_key: 'ema_atr_trend',
      params: { fast_period: 15 },
      causality_mode: 'closed_bar_t_to_t_plus_1',
      notes: 'Tuned fast EMA',
      risk_config: {
        sl_mode: 'pips',
        sl_atr_mult: null,
        sl_pips: 20,
        tp_mode: 'rr_multiple',
        target_rr: 2.5,
        tp_atr_mult: null,
        tp_pips: null,
        sizing_mode: 'risk_pct_equity',
        fixed_lots: null,
        risk_pct: 1,
        risk_usd: null,
        be_trigger_r: 1,
        be_offset_pips: 1,
        trail_mode: 'none',
        trail_atr_mult: null,
        trail_r_mult: null,
      },
      execution_guards: {
        session_start_utc: 7,
        session_end_utc: 17,
        max_spread_pips: 2.0,
        max_spread_to_sl_ratio: 0.15,
      },
      created_at: '2026-12-18T00:00:00Z',
    }
    const stratDto = {
      id: 's1',
      name: 'Trend',
      template_key: 'ema_atr_trend',
      description: null,
      active_version: 2,
      created_at: '2026-12-18T00:00:00Z',
      updated_at: '2026-12-18T00:00:00Z',
    }

    fetchMock.mockResolvedValueOnce(ok({ strategy: stratDto, version: verDto }))
    const created = await strategiesApi.createStrategy({
      name: 'Trend',
      templateKey: 'ema_atr_trend',
      params: { fast_period: 15 },
      riskConfig,
      executionGuards,
    })
    expect(fetchMock.mock.calls[0][1].body.risk_config).toMatchObject({ sl_mode: 'pips', sl_pips: 20 })
    expect(fetchMock.mock.calls[0][1].body.execution_guards).toMatchObject({ session_start_utc: 7, max_spread_pips: 2.0 })
    expect(created.version.riskConfig?.slPips).toBe(20)
    expect(created.version.executionGuards?.sessionEndUtc).toBe(17)

    fetchMock.mockResolvedValueOnce(ok({ version: verDto }))
    const v2 = await strategiesApi.addVersion('s1', { fast_period: 15 }, 'Tuned fast EMA', {
      riskConfig,
      executionGuards,
    })
    expect(fetchMock.mock.calls[1][0]).toBe('/strategies/s1/versions')
    expect(fetchMock.mock.calls[1][1].body).toMatchObject({
      params: { fast_period: 15 },
      notes: 'Tuned fast EMA',
      risk_config: { sl_mode: 'pips', sl_pips: 20 },
      execution_guards: { session_start_utc: 7, session_end_utc: 17 },
    })
    expect(v2.versionNumber).toBe(2)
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

  it('serializes Spec 010 risk/guard/validation/symbolSpec payloads and maps benchmarks, cost sensitivity, and trade context', async () => {
    const runDetailDto = {
      id: 'r-010',
      strategy_id: 's1',
      strategy_version_id: 'v1',
      template_key: 'london_ny_breakout_rr',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initial_balance: 10000,
      spread_points: 10,
      commission_per_lot: 7,
      slippage_points: 2,
      status: 'completed',
      progress_pct: 100,
      ambiguous_bars_count: 1,
      reconciliation_ok: true,
      reconciliation_delta: 0,
      error_message: null,
      validation_mode: 'is_oos_split',
      warnings: ['Spread-to-SL ratio > 0.15'],
      data_integrity_passed: true,
      representative_picks: { winning_tp: 3, losing_sl: 2, signal_close: null },
      params: {},
      metrics: {
        total_trades: 12,
        winning_trades: 7,
        losing_trades: 5,
        win_rate_pct: 58.33,
        net_profit: 450,
        gross_profit: 800,
        gross_loss: 350,
        profit_factor: 2.28,
        expectancy: 37.5,
        max_drawdown_usd: 120,
        max_drawdown_pct: 1.2,
        sharpe_ratio: 1.9,
        sortino_ratio: 2.4,
        calmar_ratio: 3.1,
        cagr_pct: 22,
        ulcer_index: 0.3,
        var_95_pct: 0.8,
        cvar_95_pct: 1.1,
        avg_r: 0.45,
        expectancy_r: 0.45,
        sqn: null,
        total_swap_usd: -12.4,
        skipped_risk_too_small_count: 2,
        spread_blocked_count: 4,
        exposure_pct: 18.5,
        turnover_per_30d: 14.2,
      },
      equity_curve: [],
      created_at: '2026-12-17T00:00:00Z',
      started_at: '2026-12-17T00:00:01Z',
      completed_at: '2026-12-17T00:00:05Z',
      updated_at: '2026-12-17T00:00:05Z',
    }
    const mappedRun = toBacktestRunDetail(runDetailDto)
    expect(mappedRun.validationMode).toBe('is_oos_split')
    expect(mappedRun.representativePicks).toEqual({ winningTp: 3, losingSl: 2, signalClose: null })
    expect(mappedRun.metrics?.sqn).toBeNull()
    expect(mappedRun.metrics?.spreadBlockedCount).toBe(4)
    expect(mappedRun.metrics?.skippedRiskTooSmallCount).toBe(2)

    fetchMock.mockResolvedValueOnce(ok({ run: runDetailDto }))
    await backtesterApi.createRun({
      strategyId: 's1',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 10000,
      riskConfig: {
        slMode: 'pips',
        slAtrMult: null,
        slPips: 20,
        tpMode: 'rr_multiple',
        targetRr: 2.5,
        tpAtrMult: null,
        tpPips: null,
        sizingMode: 'risk_pct_equity',
        fixedLots: null,
        riskPct: 1,
        riskUsd: null,
        beTriggerR: 1,
        beOffsetPips: 0,
        trailMode: 'none',
        trailAtrMult: null,
        trailRMult: null,
      },
      executionGuards: {
        sessionStartUtc: 7,
        sessionEndUtc: 17,
        maxSpreadPips: 2.0,
        maxSpreadToSlRatio: 0.15,
      },
    })
    expect(fetchMock.mock.calls[0][1].body.risk_config).toMatchObject({
      sl_mode: 'pips',
      sl_pips: 20,
      target_rr: 2.5,
      sizing_mode: 'risk_pct_equity',
    })
    expect(fetchMock.mock.calls[0][1].body.execution_guards).toMatchObject({
      session_start_utc: 7,
      session_end_utc: 17,
      max_spread_to_sl_ratio: 0.15,
    })

    const benchDto = {
      run_id: 'r-010',
      data_integrity: {
        bars_count: 1000,
        start_utc: '2026-01-01T00:00:00Z',
        end_utc: '2026-03-01T00:00:00Z',
        is_strictly_monotonic: true,
        duplicate_timestamps_count: 0,
        missing_calendar_bars_count: 2,
        ohlc_invariant_valid: true,
        non_positive_price_or_volume_count: 0,
        missing_fill_policy: 'ffill',
        passed: true,
      },
      benchmark_suite: {
        buy_and_hold: { final_balance: 10200, return_pct: 2.0, max_drawdown_pct: 3.1, sharpe_ratio: 0.7, exposure_pct: 100, n_trades: 1 },
        random_monte_carlo: {
          trials: 200,
          mean_return_pct: 0.4,
          median_return_pct: 0.2,
          p_random_beats_bh: 0.32,
          strategy_skill_percentile: 88.5,
          p05_equity_curve: [{ time: '2026-01-01T00:00:00Z', equity: 9800 }],
          median_equity_curve: [{ time: '2026-01-01T00:00:00Z', equity: 10020 }],
          p95_equity_curve: [{ time: '2026-01-01T00:00:00Z', equity: 10400 }],
        },
        strategy_exposure_pct: 18.5,
        turnover_per_30d: 14.2,
        delta_vs_bh_pp: 2.5,
      },
      period_stability: {
        validation_mode: 'is_oos_split',
        embargo_bars: 24,
        periods: [{
          label: 'OOS',
          start_utc: '2026-02-01T00:00:00Z',
          end_utc: '2026-03-01T00:00:00Z',
          bars_count: 300,
          return_pct: 3.1,
          bh_return_pct: 1.0,
          delta_vs_bh_pp: 2.1,
          sharpe_ratio: 1.6,
          max_drawdown_pct: 1.1,
          n_trades: 5,
          exposure_pct: 19.0,
          is_sharpe_ratio: 1.8,
        }],
        overfitting_ratio: 1.12,
        effective_trials_count: 3,
        deflated_sharpe_ratio: 0.78,
        bootstrap_ci_95: null,
        overfit_warning: false,
      },
    }
    fetchMock.mockResolvedValueOnce(ok(benchDto))
    const benchmarks = await backtesterApi.getRunBenchmarks('r-010')
    expect(fetchMock.mock.calls[1][0]).toBe('/backtester/runs/r-010/benchmarks')
    expect(benchmarks.benchmarkSuite?.randomMonteCarlo.strategySkillPercentile).toBe(88.5)
    expect(benchmarks.periodStability?.deflatedSharpeRatio).toBe(0.78)
    expect(toRunBenchmarks(benchDto).dataIntegrity?.missingFillPolicy).toBe('ffill')

    const costDto = {
      run_id: 'r-010',
      cost_sensitivity: {
        points: [{
          multiplier: 1.5,
          effective_commission_bps: 1.05,
          effective_spread_pips: 1.8,
          return_pct: 3.4,
          net_pnl_usd: 340,
          sharpe_ratio: 1.45,
          n_trades: 12,
          cost_drag_pp: 1.1,
        }],
        cost_drag_pp_at_1x: 0.75,
        breakeven_friction_multiplier: null,
      },
    }
    fetchMock.mockResolvedValueOnce(ok(costDto))
    const cost = await backtesterApi.getRunCostSensitivity('r-010')
    expect(fetchMock.mock.calls[2][0]).toBe('/backtester/runs/r-010/cost-sensitivity')
    expect(cost.costSensitivity?.breakevenFrictionMultiplier).toBeNull()
    expect(toRunCostSensitivity(costDto).costSensitivity?.points[0].effectiveSpreadPips).toBe(1.8)

    const ctxDto = {
      trade: {
        trade_number: 3,
        symbol: 'EURUSD',
        side: 'BUY',
        volume_lots: 0.1,
        entry_time: '2026-02-01T08:00:00Z',
        exit_time: '2026-02-01T14:00:00Z',
        entry_price: 1.085,
        exit_price: 1.09,
        sl_price: 1.083,
        initial_sl: 1.083,
        final_sl: 1.0851,
        tp_price: 1.09,
        be_triggered_at: '2026-02-01T10:00:00Z',
        initial_risk_usd: 20,
        r_multiple: 2.5,
        gross_pnl: 50,
        commission: 0.7,
        swap_usd: 0,
        net_pnl: 49.3,
        exit_reason: 'TP',
        intra_bar_ambiguous: false,
      },
      bars: [{ time: '2026-02-01T08:00:00Z', open: 1.0849, high: 1.086, low: 1.0845, close: 1.0855, volume: 120 }],
      entry_bar_index: 0,
      exit_bar_index: 0,
      window_truncated: true,
      anchor_gap_bars: 42,
    }
    fetchMock.mockResolvedValueOnce(ok(ctxDto))
    const ctx = await backtesterApi.getTradeChartContext('r-010', 3, 120, 80)
    expect(fetchMock.mock.calls[3][0]).toBe('/backtester/runs/r-010/trades/3/context')
    expect(fetchMock.mock.calls[3][1].query).toEqual({ bars_before: 120, bars_after: 80 })
    expect(ctx.windowTruncated).toBe(true)
    expect(ctx.anchorGapBars).toBe(42)
    expect(toTradeChartContext(ctxDto).trade.beTriggeredAt).toBe('2026-02-01T10:00:00Z')
  })

  it('maps payoffRatio, isFavorite, startDate/endDate, paramsOverride, favoritesOnly filter, and setRunFavorite', async () => {
    const runDto = {
      id: 'r-fav/1',
      strategy_id: 's1',
      strategy_version_id: 'v1',
      template_key: 'ema_atr_trend',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initial_balance: 10000,
      spread_points: 10,
      commission_per_lot: 7,
      slippage_points: 2,
      status: 'completed',
      progress_pct: 100,
      ambiguous_bars_count: 0,
      reconciliation_ok: true,
      reconciliation_delta: 0,
      error_message: null,
      is_favorite: true,
      start_date: '2026-01-01T00:00:00Z',
      end_date: '2026-03-01T23:59:59Z',
      params: { fast_period: 8 },
      metrics: {
        total_trades: 10,
        winning_trades: 6,
        losing_trades: 4,
        win_rate_pct: 60,
        payoff_ratio: 2.15,
        net_profit: 500,
        gross_profit: 800,
        gross_loss: 300,
        profit_factor: 2.67,
        expectancy: 50,
        max_drawdown_usd: 100,
        max_drawdown_pct: 1,
        sharpe_ratio: 1.8,
        sortino_ratio: 2.2,
        calmar_ratio: 3.1,
        cagr_pct: 20,
        ulcer_index: 0.4,
        var_95_pct: 0.7,
        cvar_95_pct: 0.9,
      },
      equity_curve: [],
      created_at: '2026-12-18T00:00:00Z',
      started_at: null,
      completed_at: null,
      updated_at: '2026-12-18T00:00:00Z',
    }

    fetchMock.mockResolvedValueOnce(ok({
      items: [runDto],
      pagination: { page: 1, page_size: 50, total_items: 1, total_pages: 1, has_next: false, has_prev: false },
    }))
    const favPage = await backtesterApi.listRuns(1, 50, true)
    expect(fetchMock.mock.calls[0][1].query).toEqual({ page: 1, page_size: 50, favorites_only: true })
    expect(favPage.items[0].isFavorite).toBe(true)
    expect(favPage.items[0].startDate).toBe('2026-01-01T00:00:00Z')
    expect(favPage.items[0].endDate).toBe('2026-03-01T23:59:59Z')
    expect(favPage.items[0].metrics?.payoffRatio).toBe(2.15)

    fetchMock.mockResolvedValueOnce(ok({ run: { ...runDto, is_favorite: false } }))
    const updated = await backtesterApi.setRunFavorite('r-fav/1', false)
    expect(fetchMock.mock.calls[1][0]).toBe('/backtester/runs/r-fav%2F1/favorite')
    expect(fetchMock.mock.calls[1][1].method).toBe('PATCH')
    expect(fetchMock.mock.calls[1][1].body).toEqual({ is_favorite: false })
    expect(updated.isFavorite).toBe(false)

    fetchMock.mockResolvedValueOnce(ok({ run: runDto }))
    await backtesterApi.createRun({
      strategyId: 's1',
      strategyVersionId: 'v1',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 10000,
      paramsOverride: { fast_period: 8, slow_period: 21 },
    })
    expect(fetchMock.mock.calls[2][1].body.params_override).toEqual({ fast_period: 8, slow_period: 21 })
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
