import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  executionApi,
  toDeployment,
  toParityDriftReport,
  toPreflightReport,
} from '~/features/strategies/api/executionApi'

const fetchMock = vi.fn()
const ok = (data: unknown) => ({ success: true, data, message: 'ok', meta: { timestamp: 't', version: 'v1' } })

const makeDemoDeploymentDto = (overrides: Record<string, unknown> = {}) => ({
  id: 'dep-demo-1',
  name: 'Gold Demo Bot',
  strategy_id: 's-1',
  strategy_version_id: 'v-2',
  strategy_kind: 'custom_dsl',
  template_key: null,
  definition_sha256: 'abc123',
  symbol: 'XAUUSD',
  canonical_symbol: 'XAUUSD',
  broker_symbol: 'GOLD',
  timeframe: 'H1',
  account_ref: '999@Broker-Demo',
  mode: 'broker_demo',
  status: 'demo_running',
  magic_number: 245678,
  baseline_backtest_run_id: 'run-1',
  risk_config: {
    sl_mode: 'atr_multiple',
    sl_atr_mult: 1.5,
    sl_pips: null,
    tp_mode: 'rr_multiple',
    target_rr: 2.5,
    tp_atr_mult: null,
    tp_pips: null,
    sizing_mode: 'risk_pct_equity',
    fixed_lots: null,
    risk_pct: 1,
    risk_usd: null,
    be_trigger_r: 1.2,
    be_offset_pips: 1,
    trail_mode: 'atr',
    trail_atr_mult: 1.8,
    trail_r_mult: null,
  },
  execution_guards: {
    session_start_utc: 7,
    session_end_utc: 17,
    max_spread_pips: 3.5,
    max_spread_to_sl_ratio: 0.15,
  },
  required_warmup_bars: 240,
  required_htf_timeframes: ['H4'],
  allow_min_lot_floor_override: false,
  demo_mandate: {
    max_daily_loss_usd: 250,
    max_position_lots: 0.5,
    max_open_positions: 2,
    max_consecutive_losses: 4,
    auto_pause_on_breach: true,
    allow_min_lot_floor_override: false,
  },
  position_states: [
    {
      deployment_id: 'dep-demo-1',
      position_ticket: 88001,
      symbol: 'GOLD',
      side: 'BUY',
      volume_lots: 0.1,
      entry_price: 2650.5,
      initial_sl: 2635.0,
      initial_risk_dist: 15.5,
      current_sl: 2651.5,
      current_tp: 2689.25,
      unrealized_pnl_usd: 42.5,
      be_triggered: true,
      be_triggered_at: '2026-12-18T11:00:00Z',
      last_modify_command_id: 'cmd-mod-1',
    },
  ],
  consecutive_losses: 1,
  sim_paper_trades_count: 3,
  min_paper_trades: 20,
  paper_trades_count: 5,
  daily_realized_loss_usd: 0,
  open_positions: [
    { position_ticket: 88001, symbol: 'GOLD', side: 'BUY', volume_lots: 0.1, entry_price: 2650.5, sl: 2651.5, tp: 2689.25 },
  ],
  pending_commands: [],
  active_mandate_id: null,
  has_unresolved_mismatch: false,
  last_bar_time: '2026-12-18T11:00:00Z',
  last_evaluated_bar_time: '2026-12-18T11:00:00Z',
  last_managed_at: '2026-12-18T11:05:00Z',
  last_error: null,
  runner_error: null,
  created_at: '2026-12-18T10:00:00Z',
  updated_at: '2026-12-18T11:05:00Z',
  ...overrides,
})

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('$fetch', fetchMock)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBaseUrl: '', apiVersion: 'v1' } }))
})

describe('Spec 016 executionApi broker_demo mappers and HTTP calls', () => {
  it('maps broker_demo DeploymentDto fields, RiskConfig, DemoMandate, and PositionManagementState', () => {
    const dep = toDeployment(makeDemoDeploymentDto())
    expect(dep.mode).toBe('broker_demo')
    expect(dep.status).toBe('demo_running')
    expect(dep.canonicalSymbol).toBe('XAUUSD')
    expect(dep.brokerSymbol).toBe('GOLD')
    expect(dep.magicNumber).toBe(245678)
    expect(dep.baselineBacktestRunId).toBe('run-1')
    expect(dep.requiredWarmupBars).toBe(240)
    expect(dep.requiredHtfTimeframes).toEqual(['H4'])
    expect(dep.allowMinLotFloorOverride).toBe(false)
    expect(dep.demoMandate).toEqual({
      maxDailyLossUsd: 250,
      maxPositionLots: 0.5,
      maxOpenPositions: 2,
      maxConsecutiveLosses: 4,
      autoPauseOnBreach: true,
      allowMinLotFloorOverride: false,
    })
    expect(dep.positionStates).toHaveLength(1)
    expect(dep.positionStates?.[0]).toMatchObject({
      positionTicket: 88001,
      beTriggered: true,
      currentSl: 2651.5,
      unrealizedPnlUsd: 42.5,
    })
    expect(dep.riskConfig?.trailMode).toBe('atr')
    expect(dep.executionGuards?.maxSpreadPips).toBe(3.5)
    expect(dep.simPaperTradesCount).toBe(3)
    expect(dep.lastEvaluatedBarTime).toBe('2026-12-18T11:00:00Z')
    expect(dep.lastManagedAt).toBe('2026-12-18T11:05:00Z')
    expect(dep.runnerError).toBeNull()

    expect(toDeployment(makeDemoDeploymentDto({ mode: 'sim_paper' })).mode).toBe('sim_paper')
  })

  it('calls fromBacktest, getPreflight, syncPreflightCandles, startBrokerDemo, flattenDeployment, and getParityDrift', async () => {
    const depDto = makeDemoDeploymentDto({ status: 'paused' })

    fetchMock.mockResolvedValueOnce(ok({ deployment: depDto }))
    const created = await executionApi.fromBacktest('run/1', {
      accountRef: '999@Broker-Demo',
      name: 'Gold Demo',
      brokerSymbol: 'GOLD',
      minPaperTrades: 20,
      allowMinLotFloorOverride: false,
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/execution/deployments/from-backtest/run%2F1')
    expect(fetchMock.mock.calls[0][1].body).toEqual({
      account_ref: '999@Broker-Demo',
      name: 'Gold Demo',
      broker_symbol: 'GOLD',
      min_paper_trades: 20,
      allow_min_lot_floor_override: false,
    })
    expect(created.id).toBe('dep-demo-1')

    const preflightDto = {
      deployment_id: 'dep-demo-1',
      ready: false,
      required_warmup_bars: 240,
      available_bars: 120,
      blocking_reasons: ['Need 120 more H1 bars'],
      checks: [
        { key: 'ea_heartbeat_fresh', label: 'EA Heartbeat', passed: true, detail: 'Connected 12s ago' },
        { key: 'trade_mode_is_demo', label: 'Trade Mode = DEMO', passed: true, detail: 'demo' },
        { key: 'order_execution_enabled', label: 'EA Order Execution', passed: true, detail: 'enabled' },
        { key: 'broker_symbol_verified', label: 'Broker Symbol', passed: true, detail: 'GOLD verified' },
        { key: 'warmup_bars_ready', label: 'Warmup Candles', passed: false, detail: '120 / 240' },
        { key: 'promotion_readiness_passed', label: 'Promotion Readiness', passed: true, detail: 'passed' },
        { key: 'kill_switch_clear', label: 'Kill Switch Clear', passed: true, detail: 'clear' },
      ],
    }
    expect(toPreflightReport(preflightDto)).toMatchObject({
      deploymentId: 'dep-demo-1',
      ready: false,
      requiredWarmupBars: 240,
      availableBars: 120,
    })

    fetchMock.mockResolvedValueOnce(ok(preflightDto))
    const preflight = await executionApi.getPreflight('dep-demo-1')
    expect(fetchMock.mock.calls[1][0]).toBe('/execution/deployments/dep-demo-1/preflight')
    expect(preflight.checks).toHaveLength(7)

    fetchMock.mockResolvedValueOnce(ok({
      deployment_id: 'dep-demo-1',
      jobs: [{ command_id: 'cmd-1', broker_command_id: 'bc-1', symbol: 'GOLD', timeframe: 'H1', status: 'PENDING' }],
    }))
    const syncRes = await executionApi.syncPreflightCandles('dep-demo-1')
    expect(fetchMock.mock.calls[2][0]).toBe('/execution/deployments/dep-demo-1/preflight/sync-candles')
    expect(syncRes.jobs[0].commandId).toBe('cmd-1')

    fetchMock.mockResolvedValueOnce(ok({ deployment: makeDemoDeploymentDto() }))
    const started = await executionApi.startBrokerDemo('dep-demo-1', {
      maxDailyLossUsd: 250,
      maxPositionLots: 0.5,
      maxOpenPositions: 2,
      maxConsecutiveLosses: 4,
      autoPauseOnBreach: true,
      allowMinLotFloorOverride: true,
    })
    expect(fetchMock.mock.calls[3][0]).toBe('/execution/deployments/dep-demo-1/start-broker-demo')
    expect(fetchMock.mock.calls[3][1].body).toEqual({
      max_daily_loss_usd: 250,
      max_position_lots: 0.5,
      max_open_positions: 2,
      max_consecutive_losses: 4,
      auto_pause_on_breach: true,
      allow_min_lot_floor_override: true,
    })
    expect(started.status).toBe('demo_running')

    fetchMock.mockResolvedValueOnce(ok({
      deployment: makeDemoDeploymentDto({ status: 'paused' }),
      command_id: 'flat-1',
      broker_command_id: 'b-flat-1',
      status: 'PENDING',
    }))
    const flattened = await executionApi.flattenDeployment('dep-demo-1')
    expect(fetchMock.mock.calls[4][0]).toBe('/execution/deployments/dep-demo-1/flatten')
    expect(flattened.commandId).toBe('flat-1')
    expect(flattened.deployment.status).toBe('paused')

    const parityDto = {
      deployment_id: 'dep-demo-1',
      baseline_backtest_run_id: 'run-1',
      status: 'in_sync',
      sufficient_sample: false,
      baseline: {
        trades: 45,
        win_rate_pct: 55.5,
        avg_r: 0.42,
        expectancy_r: 0.42,
        profit_factor: 1.85,
        assumed_spread_points: 15,
        assumed_slippage_points: 2,
        fill_rate_pct: null,
        return_pct: 12.4,
        max_drawdown_pct: 4.1,
      },
      actual: {
        trades: 0,
        win_rate_pct: null,
        avg_r: null,
        expectancy_r: null,
        profit_factor: null,
        actual_avg_spread_points: null,
        actual_avg_slippage_points: null,
        fill_rate_pct: null,
        return_pct: null,
        max_drawdown_pct: null,
      },
    }
    expect(toParityDriftReport(parityDto).actual?.winRatePct).toBeNull()
    expect(toParityDriftReport(parityDto).baseline?.avgSpreadPoints).toBe(15)

    fetchMock.mockResolvedValueOnce(ok(parityDto))
    const parity = await executionApi.getParityDrift('dep-demo-1')
    expect(fetchMock.mock.calls[5][0]).toBe('/execution/deployments/dep-demo-1/parity')
    expect(parity.status).toBe('in_sync')
    expect(parity.sufficientSample).toBe(false)
  })

  it('normalizes backend PreflightOut dict checks with reason and null detail (no label field)', async () => {
    const backendPreflightDto = {
      deployment_id: 'dep-demo-2',
      ready: true,
      required_warmup_bars: 50,
      available_bars: 100,
      blocking_reasons: [],
      checks: {
        ea_heartbeat_fresh: { key: 'ea_heartbeat_fresh', passed: true, reason: 'EA heartbeat fresh', detail: null },
        trade_mode_is_demo: { key: 'trade_mode_is_demo', passed: true, reason: 'MT5 account trade_mode=demo', detail: null },
        order_execution_enabled: { key: 'order_execution_enabled', passed: true, reason: 'Order execution enabled', detail: null },
        broker_symbol_verified: { key: 'broker_symbol_verified', passed: true, reason: 'GOLD verified', detail: null },
        warmup_bars_ready: { key: 'warmup_bars_ready', passed: true, reason: '100 / 50 bars ready', detail: '100/50' },
        promotion_readiness_passed: { key: 'promotion_readiness_passed', passed: true, reason: 'Readiness passed', detail: null },
        kill_switch_clear: { key: 'kill_switch_clear', passed: true, reason: 'Global kill switch clear', detail: null },
      },
    }

    const mapped = toPreflightReport(backendPreflightDto)
    expect(mapped.deploymentId).toBe('dep-demo-2')
    expect(mapped.ready).toBe(true)
    expect(mapped.checks).toHaveLength(7)
    expect(mapped.checks[0]).toEqual({
      key: 'ea_heartbeat_fresh',
      label: 'EA Heartbeat Fresh',
      passed: true,
      detail: 'EA heartbeat fresh',
    })
    expect(mapped.checks[1]).toEqual({
      key: 'trade_mode_is_demo',
      label: 'MT5 Trade Mode = DEMO',
      passed: true,
      detail: 'MT5 account trade_mode=demo',
    })
    expect(mapped.checks[4]).toEqual({
      key: 'warmup_bars_ready',
      label: 'Warmup Candles Ready',
      passed: true,
      detail: '100/50',
    })

    fetchMock.mockResolvedValueOnce(ok(backendPreflightDto))
    const fetched = await executionApi.getPreflight('dep-demo-2')
    expect(fetched.checks).toHaveLength(7)
    expect(fetched.checks[6].label).toBe('Kill Switch Clear')
    expect(fetched.checks[6].detail).toBe('Global kill switch clear')
  })
})
