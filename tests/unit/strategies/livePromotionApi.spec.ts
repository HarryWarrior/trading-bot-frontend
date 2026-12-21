import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  executionApi,
  toDeployment,
  toLivePreflightReport,
  toLiveRiskDisclaimer,
  toParityDriftReport,
} from '~/features/strategies/api/executionApi'
import { STRATEGY_ERROR_CODES, strategyErrorKey } from '~/features/strategies/composables/strategyView'
import { createPinia, setActivePinia } from 'pinia'
import { useStrategiesStore } from '~/features/strategies/stores/strategies'

vi.mock('~/features/mt5-connection', () => ({
  bridgeApi: {
    listAccountSymbols: vi.fn(),
  },
}))

const fetchMock = vi.fn()
const ok = (data: unknown) => ({ success: true, data, message: 'ok', meta: { timestamp: 't', version: 'v1' } })

const makeLiveDeploymentDto = (overrides: Record<string, unknown> = {}) => ({
  id: 'dep-live-1',
  name: 'Gold Live Bot',
  strategy_id: 's-1',
  strategy_version_id: 'v-2',
  strategy_kind: 'custom_dsl',
  template_key: null,
  definition_sha256: 'abc123',
  symbol: 'XAUUSD',
  canonical_symbol: 'XAUUSD',
  broker_symbol: 'GOLD.pro',
  timeframe: 'H1',
  account_ref: '777@Broker-Real',
  source_demo_account_ref: '999@Broker-Demo',
  mode: 'live',
  status: 'live_running',
  magic_number: 245678,
  baseline_backtest_run_id: 'run-1',
  requires_manual_resume: false,
  live_disclaimer_version: '2026-12-v1',
  live_disclaimer_accepted_at: '2026-12-21T10:00:00Z',
  live_max_consecutive_losses: 5,
  pending_settlements: [
    {
      position_ticket: 99001,
      initial_sl: 2635.0,
      initial_risk_dist: 15.5,
      entry_price: 2650.5,
      volume_lots: 0.1,
      tick_value: 1.0,
    },
  ],
  min_paper_trades: 20,
  paper_trades_count: 24,
  daily_realized_loss_usd: 15.25,
  open_positions: [],
  pending_commands: [],
  active_mandate_id: 'man-1',
  has_unresolved_mismatch: false,
  last_bar_time: '2026-12-21T11:00:00Z',
  last_error: null,
  created_at: '2026-12-21T09:00:00Z',
  updated_at: '2026-12-21T11:00:00Z',
  ...overrides,
})

const makeDisclaimerDto = () => ({
  version: '2026-12-v1',
  sha256: 'deadbeef0123456789',
  title_en: 'Real-Money Automated Trading Risk Disclosure',
  title_es: 'Divulgación de Riesgos de Trading Automatizado con Dinero Real',
  body_en: 'Trading real capital carries substantial risk of loss.',
  body_es: 'Operar capital real conlleva un riesgo sustancial de pérdida.',
  required_clauses: [
    { key: 'capital_loss_risk', label_en: 'I understand I can lose capital.', label_es: 'Entiendo que puedo perder capital.' },
    { key: 'algorithmic_execution_risk', label_en: 'I accept algorithmic risks.', label_es: 'Acepto riesgos algorítmicos.' },
    { key: 'broker_slippage_connectivity_risk', label_en: 'I accept slippage/connectivity risks.', label_es: 'Acepto riesgos de slippage/conectividad.' },
    { key: 'manual_supervision_responsibility', label_en: 'I remain responsible for supervision.', label_es: 'Sigo siendo responsable de la supervisión.' },
  ],
})

const makeLivePreflightChecks = () => [
  { key: 'ea_heartbeat_fresh', label: 'EA Heartbeat Fresh', passed: true, reason: 'Connected 4s ago', detail: '4s ago' },
  { key: 'trade_mode_is_real', label: 'MT5 Trade Mode = REAL', passed: true, reason: 'real', detail: 'real' },
  { key: 'ea_real_execution_unlocked', label: 'EA Real Execution Unlocked', passed: true, reason: 'AllowRealAccountExecution=true', detail: 'true' },
  { key: 'broker_symbol_verified', label: 'Broker Symbol Verified', passed: true, reason: 'GOLD.pro verified', detail: 'GOLD.pro' },
  { key: 'warmup_bars_ready', label: 'Warmup Candles Ready', passed: true, reason: '300/240', detail: '300/240' },
  { key: 'promotion_readiness_passed', label: 'Spec 010 Promotion Readiness', passed: true, reason: 'passed', detail: 'ok' },
  { key: 'demo_gate_and_parity_passed', label: 'Demo Gate & Parity Passed', passed: true, reason: '24/20 closed, in_sync', detail: 'unpriced=0' },
  { key: 'kill_switch_clear', label: 'Kill Switch Clear', passed: true, reason: 'clear', detail: 'clear' },
]

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('$fetch', fetchMock)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBaseUrl: '', apiVersion: 'v1' } }))
  setActivePinia(createPinia())
})

describe('Spec 018 livePromotionApi mappers, HTTP contract, error keys & store actions', () => {
  it('maps LiveRiskDisclaimer DTO from snake_case to camelCase', async () => {
    const dto = makeDisclaimerDto()
    expect(toLiveRiskDisclaimer(dto)).toEqual({
      version: '2026-12-v1',
      sha256: 'deadbeef0123456789',
      titleEn: dto.title_en,
      titleEs: dto.title_es,
      bodyEn: dto.body_en,
      bodyEs: dto.body_es,
      requiredClauses: [
        { key: 'capital_loss_risk', labelEn: 'I understand I can lose capital.', labelEs: 'Entiendo que puedo perder capital.' },
        { key: 'algorithmic_execution_risk', labelEn: 'I accept algorithmic risks.', labelEs: 'Acepto riesgos algorítmicos.' },
        { key: 'broker_slippage_connectivity_risk', labelEn: 'I accept slippage/connectivity risks.', labelEs: 'Acepto riesgos de slippage/conectividad.' },
        { key: 'manual_supervision_responsibility', labelEn: 'I remain responsible for supervision.', labelEs: 'Sigo siendo responsable de la supervisión.' },
      ],
    })

    fetchMock.mockResolvedValueOnce(ok(dto))
    const fetched = await executionApi.getLiveDisclaimer()
    expect(fetchMock.mock.calls[0][0]).toBe('/execution/live-disclaimer')
    expect(fetched.version).toBe('2026-12-v1')
    expect(fetched.requiredClauses).toHaveLength(4)
  })

  it('normalizes LivePreflightReport for BOTH array and dict check shapes and passes query params', async () => {
    const arrayDto = {
      deployment_id: 'dep-demo-1',
      target_account_ref: '777@Broker-Real',
      target_broker_symbol: 'GOLD.pro',
      ready: true,
      required_warmup_bars: 240,
      available_bars: 300,
      blocking_reasons: [],
      checks: makeLivePreflightChecks(),
    }

    const mappedArray = toLivePreflightReport(arrayDto)
    expect(mappedArray.deploymentId).toBe('dep-demo-1')
    expect(mappedArray.targetAccountRef).toBe('777@Broker-Real')
    expect(mappedArray.targetBrokerSymbol).toBe('GOLD.pro')
    expect(mappedArray.ready).toBe(true)
    expect(mappedArray.checks).toHaveLength(8)

    const dictChecks: Record<string, unknown> = {}
    for (const c of makeLivePreflightChecks()) {
      dictChecks[c.key] = { key: c.key, passed: c.passed, reason: c.reason, detail: null }
    }
    const mappedDict = toLivePreflightReport({
      ...arrayDto,
      ready: false,
      blocking_reasons: ['Real execution locked'],
      checks: dictChecks as any,
    })
    expect(mappedDict.ready).toBe(false)
    expect(mappedDict.checks).toHaveLength(8)
    expect(mappedDict.checks.find((c) => c.key === 'ea_real_execution_unlocked')?.detail).toBe(
      'AllowRealAccountExecution=true',
    )
    expect(mappedDict.checks.find((c) => c.key === 'trade_mode_is_real')?.label).toBe('MT5 Trade Mode = REAL')

    fetchMock.mockResolvedValueOnce(ok(arrayDto))
    await executionApi.getLivePreflight('dep/demo 1', '777@Broker-Real', 'GOLD.pro')
    expect(fetchMock.mock.calls[0][0]).toBe('/execution/deployments/dep%2Fdemo%201/live-preflight')
    expect(fetchMock.mock.calls[0][1].query).toEqual({
      target_account_ref: '777@Broker-Real',
      target_broker_symbol: 'GOLD.pro',
    })
  })

  it('sends backward-compatible and hardened real-money promoteLive payloads and forces allow_min_lot_floor_override=false on real', async () => {
    fetchMock.mockResolvedValueOnce(ok({ deployment: makeLiveDeploymentDto({ mode: 'live' }) }))
    await executionApi.promoteLive('dep-demo-1', {
      expectedTradeMode: 'demo',
      maxDailyLossUsd: 200,
      maxPositionLots: 0.2,
      maxOpenPositions: 2,
      allowedSymbols: ['XAUUSD'],
      expiresAt: '2026-12-28T00:00:00Z',
      consentPhrase: 'promote-live',
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/execution/deployments/dep-demo-1/promote-live')
    expect(fetchMock.mock.calls[0][1].body).toEqual({
      expected_trade_mode: 'demo',
      max_daily_loss_usd: 200,
      max_position_lots: 0.2,
      max_open_positions: 2,
      allowed_symbols: ['XAUUSD'],
      expires_at: '2026-12-28T00:00:00Z',
      consent_phrase: 'promote-live',
    })

    fetchMock.mockResolvedValueOnce(ok({ deployment: makeLiveDeploymentDto() }))
    await executionApi.promoteLive('dep-demo-1', {
      expectedTradeMode: 'real',
      targetAccountRef: '777@Broker-Real',
      targetBrokerSymbol: 'GOLD.pro',
      maxDailyLossUsd: 150,
      maxPositionLots: 0.1,
      maxOpenPositions: 1,
      maxConsecutiveLosses: 5,
      allowMinLotFloorOverride: true, // MUST be forced false for real!
      allowedSymbols: ['GOLD.pro'],
      expiresAt: '2026-12-28T00:00:00Z',
      consentPhrase: 'LIVE 777@Broker-Real',
      disclaimerAcceptance: {
        disclaimerVersion: '2026-12-v1',
        disclaimerSha256: 'deadbeef0123456789',
        acceptedClauses: [
          'capital_loss_risk',
          'algorithmic_execution_risk',
          'broker_slippage_connectivity_risk',
          'manual_supervision_responsibility',
        ],
        acknowledgedAccountRef: '777@Broker-Real',
      },
    })
    expect(fetchMock.mock.calls[1][1].body).toEqual({
      expected_trade_mode: 'real',
      target_account_ref: '777@Broker-Real',
      target_broker_symbol: 'GOLD.pro',
      max_daily_loss_usd: 150,
      max_position_lots: 0.1,
      max_open_positions: 1,
      max_consecutive_losses: 5,
      allow_min_lot_floor_override: false,
      allowed_symbols: ['GOLD.pro'],
      expires_at: '2026-12-28T00:00:00Z',
      consent_phrase: 'LIVE 777@Broker-Real',
      disclaimer_acceptance: {
        disclaimer_version: '2026-12-v1',
        disclaimer_sha256: 'deadbeef0123456789',
        accepted_clauses: [
          'capital_loss_risk',
          'algorithmic_execution_risk',
          'broker_slippage_connectivity_risk',
          'manual_supervision_responsibility',
        ],
        acknowledged_account_ref: '777@Broker-Real',
      },
    })
  })

  it('calls resumeLive and maps additive DeploymentOut and ParityDriftReportDto fields', async () => {
    const depDto = makeLiveDeploymentDto({ requires_manual_resume: true, status: 'paused' })
    const dep = toDeployment(depDto)
    expect(dep.sourceDemoAccountRef).toBe('999@Broker-Demo')
    expect(dep.requiresManualResume).toBe(true)
    expect(dep.liveDisclaimerVersion).toBe('2026-12-v1')
    expect(dep.liveDisclaimerAcceptedAt).toBe('2026-12-21T10:00:00Z')
    expect(dep.liveMaxConsecutiveLosses).toBe(5)
    expect(dep.pendingSettlements).toEqual([
      {
        positionTicket: 99001,
        initialSl: 2635.0,
        initialRiskDist: 15.5,
        entryPrice: 2650.5,
        volumeLots: 0.1,
        tickValue: 1.0,
      },
    ])

    // Null/missing additive fields default safely
    const legacy = toDeployment({
      id: 'dep-legacy',
      name: 'Legacy',
      strategy_id: 's-1',
      strategy_version_id: 'v-1',
      template_key: null,
      symbol: 'EURUSD',
      timeframe: 'M15',
      account_ref: '1@Demo',
      mode: 'paper',
      status: 'paused',
      min_paper_trades: 10,
      paper_trades_count: 0,
      daily_realized_loss_usd: 0,
      open_positions: [],
      pending_commands: [],
      active_mandate_id: null,
      has_unresolved_mismatch: false,
      last_bar_time: null,
      last_error: null,
      created_at: null,
      updated_at: null,
    })
    expect(legacy.sourceDemoAccountRef).toBeNull()
    expect(legacy.requiresManualResume).toBe(false)
    expect(legacy.liveDisclaimerVersion).toBeNull()
    expect(legacy.liveDisclaimerAcceptedAt).toBeNull()
    expect(legacy.liveMaxConsecutiveLosses).toBeNull()
    expect(legacy.pendingSettlements).toEqual([])

    const parity = toParityDriftReport({
      deployment_id: 'dep-live-1',
      baseline_backtest_run_id: 'run-1',
      status: 'mild_drift',
      sufficient_sample: true,
      unpriced_closures_count: 3,
      baseline: null,
      actual: null,
    })
    expect(parity.unpricedClosuresCount).toBe(3)

    const parityDefault = toParityDriftReport({
      deployment_id: 'dep-live-1',
      baseline_backtest_run_id: null,
      status: 'in_sync',
      sufficient_sample: false,
      baseline: null,
      actual: null,
    })
    expect(parityDefault.unpricedClosuresCount).toBe(0)

    fetchMock.mockResolvedValueOnce(ok({ deployment: makeLiveDeploymentDto({ requires_manual_resume: false, status: 'live_running' }) }))
    const resumed = await executionApi.resumeLive('dep-live-1')
    expect(fetchMock.mock.calls[0][0]).toBe('/execution/deployments/dep-live-1/resume-live')
    expect(resumed.requiresManualResume).toBe(false)
    expect(resumed.status).toBe('live_running')
  })

  it('registers Spec 018 error codes and exposes store actions with clean reset()', async () => {
    for (const code of [
      'RISK_DISCLAIMER_REQUIRED',
      'DISCLAIMER_VERSION_MISMATCH',
      'LIVE_PREFLIGHT_FAILED',
      'MANUAL_RESUME_REQUIRED',
    ]) {
      expect(STRATEGY_ERROR_CODES).toContain(code)
      expect(strategyErrorKey(code)).toBe(`strategies.errors.${code}`)
    }

    const store = useStrategiesStore()
    fetchMock.mockResolvedValueOnce(ok(makeDisclaimerDto()))
    const disc = await store.loadLiveDisclaimer()
    expect(disc?.version).toBe('2026-12-v1')
    expect(store.liveDisclaimer?.version).toBe('2026-12-v1')

    fetchMock.mockResolvedValueOnce(ok({
      deployment_id: 'dep-demo-1',
      target_account_ref: '777@Broker-Real',
      target_broker_symbol: 'GOLD.pro',
      ready: true,
      required_warmup_bars: 240,
      available_bars: 300,
      blocking_reasons: [],
      checks: makeLivePreflightChecks(),
    }))
    const preflight = await store.loadLivePreflight('dep-demo-1', '777@Broker-Real', 'GOLD.pro')
    expect(preflight?.checks).toHaveLength(8)
    expect(store.livePreflightByDeployment['dep-demo-1']?.ready).toBe(true)

    fetchMock.mockResolvedValueOnce(ok({ deployment: makeLiveDeploymentDto({ status: 'live_running', requires_manual_resume: false }) }))
    const resumed = await store.resumeLive('dep-live-1')
    expect(resumed?.status).toBe('live_running')
    expect(store.deployments.find((d) => d.id === 'dep-live-1')?.requiresManualResume).toBe(false)

    store.reset()
    expect(store.liveDisclaimer).toBeNull()
    expect(store.livePreflightByDeployment).toEqual({})
    expect(store.loadingLiveDisclaimer).toBe(false)
    expect(store.loadingLivePreflightId).toBeNull()
  })
})
