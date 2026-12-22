import { useApiClient } from '~/composables/useApiClient'
import type {
  BookMismatch,
  BrokerCapabilities,
  ClampEvent,
  CreateDeploymentInput,
  CreateFromBacktestInput,
  DemoMandate,
  Deployment,
  DeploymentMode,
  ExecutionEvent,
  FlattenResult,
  KillSwitchStatus,
  LivePreflightReport,
  LiveRiskDisclaimer,
  PageResult,
  ParityDriftReport,
  ParityDriftStatus,
  ParityMetricsSnapshot,
  PendingSettlement,
  PositionManagementState,
  PreflightReport,
  PreflightSyncResult,
  PromoteLiveInput,
  StartBrokerDemoInput,
  StepResult,
} from '../types'
import {
  toExecutionGuards,
  toExecutionGuardsDto,
  toPageMeta,
  toRiskConfig,
  toRiskConfigDto,
  type ExecutionGuardsDto,
  type RiskConfigDto,
} from './strategiesApi'

interface PaginationDto {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

interface DemoMandateDto {
  max_daily_loss_usd: number
  max_position_lots: number
  max_open_positions: number
  max_consecutive_losses: number
  auto_pause_on_breach: boolean
  allow_min_lot_floor_override?: boolean
}

interface PositionManagementStateDto {
  deployment_id: string
  position_ticket: number
  symbol: string
  side: string
  volume_lots?: number
  entry_price: number
  initial_sl: number | null
  initial_risk_dist: number | null
  current_sl: number | null
  current_tp: number | null
  unrealized_pnl_usd?: number | null
  be_triggered: boolean
  be_triggered_at: string | null
  last_modify_command_id: string | null
}

interface PreflightCheckDto {
  key: string
  label?: string
  passed: boolean
  reason?: string
  detail?: string | null
}

interface PreflightReportDto {
  deployment_id: string
  ready: boolean
  required_warmup_bars: number
  available_bars: number
  blocking_reasons?: string[]
  checks?: PreflightCheckDto[] | Record<string, PreflightCheckDto>
}

interface LivePreflightReportDto extends PreflightReportDto {
  target_account_ref?: string | null
  target_broker_symbol?: string | null
}

interface LiveDisclaimerClauseDto {
  key: string
  label_en: string
  label_es: string
}

interface LiveRiskDisclaimerDto {
  version: string
  sha256: string
  title_en: string
  title_es: string
  body_en: string
  body_es: string
  required_clauses?: LiveDisclaimerClauseDto[]
}

interface PendingSettlementDto {
  position_ticket: number
  initial_sl?: number | null
  initial_risk_dist?: number | null
  entry_price: number
  volume_lots: number
  tick_value?: number | null
}

interface PreflightSyncJobDto {
  command_id: string
  broker_command_id: string
  symbol: string
  timeframe: string
  status: string
}

interface PreflightSyncResultDto {
  deployment_id: string
  jobs?: PreflightSyncJobDto[]
}

interface ParityMetricsSnapshotDto {
  trades?: number
  win_rate_pct?: number | null
  avg_r?: number | null
  expectancy_r?: number | null
  profit_factor?: number | null
  avg_spread_points?: number | null
  assumed_spread_points?: number | null
  actual_avg_spread_points?: number | null
  avg_slippage_points?: number | null
  assumed_slippage_points?: number | null
  actual_avg_slippage_points?: number | null
  fill_rate_pct?: number | null
  return_pct?: number | null
  max_drawdown_pct?: number | null
}

interface ParityDriftReportDto {
  deployment_id: string
  baseline_backtest_run_id: string | null
  status: string
  sufficient_sample: boolean
  unpriced_closures_count?: number | null
  baseline: ParityMetricsSnapshotDto | null
  actual: ParityMetricsSnapshotDto | null
}

interface DeploymentDto {
  id: string
  name: string
  strategy_id: string
  strategy_version_id: string
  strategy_kind?: string
  template_key: string | null
  definition_sha256?: string | null
  symbol: string
  canonical_symbol?: string | null
  broker_symbol?: string | null
  timeframe: string
  account_ref: string
  source_demo_account_ref?: string | null
  mode: string
  status: string
  magic_number?: number | null
  baseline_backtest_run_id?: string | null
  requires_manual_resume?: boolean | null
  live_disclaimer_version?: string | null
  live_disclaimer_accepted_at?: string | null
  live_max_consecutive_losses?: number | null
  pending_settlements?: PendingSettlementDto[] | null
  risk_config?: RiskConfigDto | null
  execution_guards?: ExecutionGuardsDto | null
  required_warmup_bars?: number | null
  required_htf_timeframes?: string[] | null
  allow_min_lot_floor_override?: boolean
  demo_mandate?: DemoMandateDto | null
  position_states?: PositionManagementStateDto[] | null
  consecutive_losses?: number | null
  sim_paper_trades_count?: number | null
  min_paper_trades: number
  paper_trades_count: number
  daily_realized_loss_usd: number
  open_positions: {
    position_ticket: number
    symbol: string
    side: string
    volume_lots: number
    entry_price: number
    sl: number | null
    tp: number | null
  }[]
  pending_commands: {
    command_id: string
    broker_command_id: string
    symbol: string
    side: string
    volume_lots: number
  }[]
  active_mandate_id: string | null
  has_unresolved_mismatch: boolean
  last_bar_time: string | null
  last_evaluated_bar_time?: string | null
  last_managed_at?: string | null
  last_error: string | null
  runner_error?: string | null
  created_at: string | null
  updated_at: string | null
}

interface StepResultDto {
  deployment: DeploymentDto
  executed_orders: number
  clamps: { field: string; requested: string; clamped: string; reason: string }[]
  mismatches: { symbol: string; position_ticket: number | null; reason: string }[]
}

interface EventDto {
  id: string
  seq: number
  event_type: string
  payload: Record<string, unknown>
  prev_hash: string
  record_hash: string
  created_at: string
}

interface CapabilitiesDto {
  broker: string
  hedging_mode: boolean
  close_by_ticket_required: boolean
  market: boolean
  limit: boolean
  stop: boolean
  bracket: boolean
  oco: boolean
  trailing: boolean
}

interface KillSwitchDto {
  active: boolean
  reason: string
  activated_at: string | null
  updated_at: string
  halted_deployments?: number | null
}

const toDeploymentMode = (val: string | null | undefined): DeploymentMode => {
  if (val === 'live') return 'live'
  if (val === 'broker_demo') return 'broker_demo'
  if (val === 'sim_paper') return 'sim_paper'
  return 'paper'
}

const toDemoMandate = (dto: DemoMandateDto): DemoMandate => ({
  maxDailyLossUsd: dto.max_daily_loss_usd,
  maxPositionLots: dto.max_position_lots,
  maxOpenPositions: dto.max_open_positions,
  maxConsecutiveLosses: dto.max_consecutive_losses,
  autoPauseOnBreach: Boolean(dto.auto_pause_on_breach),
  allowMinLotFloorOverride: Boolean(dto.allow_min_lot_floor_override),
})

const toPositionManagementState = (dto: PositionManagementStateDto): PositionManagementState => ({
  deploymentId: dto.deployment_id,
  positionTicket: dto.position_ticket,
  symbol: dto.symbol,
  side: dto.side,
  ...(dto.volume_lots !== undefined ? { volumeLots: dto.volume_lots } : {}),
  entryPrice: dto.entry_price,
  initialSl: dto.initial_sl ?? null,
  initialRiskDist: dto.initial_risk_dist ?? null,
  currentSl: dto.current_sl ?? null,
  currentTp: dto.current_tp ?? null,
  ...(dto.unrealized_pnl_usd !== undefined ? { unrealizedPnlUsd: dto.unrealized_pnl_usd ?? null } : {}),
  beTriggered: Boolean(dto.be_triggered),
  beTriggeredAt: dto.be_triggered_at ?? null,
  lastModifyCommandId: dto.last_modify_command_id ?? null,
})

const FRIENDLY_PREFLIGHT_LABELS: Record<string, string> = {
  ea_heartbeat_fresh: 'EA Heartbeat Fresh',
  trade_mode_is_demo: 'MT5 Trade Mode = DEMO',
  trade_mode_is_real: 'MT5 Trade Mode = REAL',
  order_execution_enabled: 'EA Order Execution Enabled',
  ea_real_execution_unlocked: 'EA Real Execution Unlocked',
  broker_symbol_verified: 'Broker Symbol Verified',
  warmup_bars_ready: 'Warmup Candles Ready',
  promotion_readiness_passed: 'Spec 010 Promotion Readiness',
  demo_gate_and_parity_passed: 'Demo Gate & Parity Passed',
  kill_switch_clear: 'Kill Switch Clear',
}

const normalizePreflightChecks = (checks: PreflightCheckDto[] | Record<string, PreflightCheckDto> | undefined) => {
  const rawChecks: PreflightCheckDto[] = Array.isArray(checks)
    ? checks
    : Object.entries(checks ?? {}).map(([k, v]) => ({
        ...v,
        key: v?.key || k,
      }))

  return rawChecks.map((c) => ({
    key: c.key,
    label: c.label ?? FRIENDLY_PREFLIGHT_LABELS[c.key] ?? c.key,
    passed: Boolean(c.passed),
    detail: c.detail ?? c.reason ?? '',
  }))
}

export const toPreflightReport = (dto: PreflightReportDto): PreflightReport => ({
  deploymentId: dto.deployment_id,
  ready: Boolean(dto.ready),
  requiredWarmupBars: dto.required_warmup_bars ?? 0,
  availableBars: dto.available_bars ?? 0,
  blockingReasons: [...(dto.blocking_reasons ?? [])],
  checks: normalizePreflightChecks(dto.checks),
})

export const toLivePreflightReport = (dto: LivePreflightReportDto): LivePreflightReport => ({
  deploymentId: dto.deployment_id,
  targetAccountRef: dto.target_account_ref ?? '',
  targetBrokerSymbol: dto.target_broker_symbol ?? '',
  ready: Boolean(dto.ready),
  requiredWarmupBars: dto.required_warmup_bars ?? 0,
  availableBars: dto.available_bars ?? 0,
  blockingReasons: [...(dto.blocking_reasons ?? [])],
  checks: normalizePreflightChecks(dto.checks),
})

export const toLiveRiskDisclaimer = (dto: LiveRiskDisclaimerDto): LiveRiskDisclaimer => ({
  version: dto.version,
  sha256: dto.sha256,
  titleEn: dto.title_en,
  titleEs: dto.title_es,
  bodyEn: dto.body_en,
  bodyEs: dto.body_es,
  requiredClauses: (dto.required_clauses ?? []).map((c) => ({
    key: c.key,
    labelEn: c.label_en,
    labelEs: c.label_es,
  })),
})

const toPendingSettlement = (dto: PendingSettlementDto): PendingSettlement => ({
  positionTicket: dto.position_ticket,
  initialSl: dto.initial_sl ?? null,
  initialRiskDist: dto.initial_risk_dist ?? null,
  entryPrice: dto.entry_price,
  volumeLots: dto.volume_lots,
  tickValue: dto.tick_value ?? null,
})

const toParityDriftStatus = (val: string | null | undefined): ParityDriftStatus => {
  if (val === 'mild_drift' || val === 'high_drift') return val
  return 'in_sync'
}

const toParitySnapshot = (dto: ParityMetricsSnapshotDto | null | undefined): ParityMetricsSnapshot | null => {
  if (!dto) return null
  return {
    trades: dto.trades ?? 0,
    winRatePct: dto.win_rate_pct ?? null,
    avgR: dto.avg_r ?? null,
    expectancyR: dto.expectancy_r ?? null,
    profitFactor: dto.profit_factor ?? null,
    avgSpreadPoints: dto.actual_avg_spread_points ?? dto.assumed_spread_points ?? dto.avg_spread_points ?? null,
    avgSlippagePoints: dto.actual_avg_slippage_points ?? dto.assumed_slippage_points ?? dto.avg_slippage_points ?? null,
    fillRatePct: dto.fill_rate_pct ?? null,
    returnPct: dto.return_pct ?? null,
    maxDrawdownPct: dto.max_drawdown_pct ?? null,
  }
}

export const toParityDriftReport = (dto: ParityDriftReportDto): ParityDriftReport => ({
  deploymentId: dto.deployment_id,
  baselineBacktestRunId: dto.baseline_backtest_run_id ?? null,
  status: toParityDriftStatus(dto.status),
  sufficientSample: Boolean(dto.sufficient_sample),
  unpricedClosuresCount: dto.unpriced_closures_count ?? 0,
  baseline: toParitySnapshot(dto.baseline),
  actual: toParitySnapshot(dto.actual),
})

export const toDeployment = (dto: DeploymentDto): Deployment => ({
  id: dto.id,
  name: dto.name,
  strategyId: dto.strategy_id,
  strategyVersionId: dto.strategy_version_id,
  strategyKind: dto.strategy_kind === 'custom_dsl' ? 'custom_dsl' : dto.strategy_kind === 'template' ? 'template' : undefined,
  templateKey: dto.template_key ?? null,
  definitionSha256: dto.definition_sha256 ?? null,
  symbol: dto.symbol,
  canonicalSymbol: dto.canonical_symbol ?? dto.symbol,
  brokerSymbol: dto.broker_symbol ?? dto.symbol,
  timeframe: dto.timeframe,
  accountRef: dto.account_ref,
  sourceDemoAccountRef: dto.source_demo_account_ref ?? null,
  mode: toDeploymentMode(dto.mode),
  status: dto.status,
  magicNumber: dto.magic_number ?? null,
  baselineBacktestRunId: dto.baseline_backtest_run_id ?? null,
  requiresManualResume: Boolean(dto.requires_manual_resume),
  liveDisclaimerVersion: dto.live_disclaimer_version ?? null,
  liveDisclaimerAcceptedAt: dto.live_disclaimer_accepted_at ?? null,
  liveMaxConsecutiveLosses: dto.live_max_consecutive_losses ?? null,
  pendingSettlements: (dto.pending_settlements ?? []).map(toPendingSettlement),
  riskConfig: dto.risk_config ? toRiskConfig(dto.risk_config) : null,
  executionGuards: dto.execution_guards ? toExecutionGuards(dto.execution_guards) : null,
  requiredWarmupBars: dto.required_warmup_bars ?? 0,
  requiredHtfTimeframes: [...(dto.required_htf_timeframes ?? [])],
  allowMinLotFloorOverride: Boolean(dto.allow_min_lot_floor_override),
  demoMandate: dto.demo_mandate ? toDemoMandate(dto.demo_mandate) : null,
  positionStates: (dto.position_states ?? []).map(toPositionManagementState),
  consecutiveLosses: dto.consecutive_losses ?? 0,
  simPaperTradesCount: dto.sim_paper_trades_count ?? 0,
  minPaperTrades: dto.min_paper_trades,
  paperTradesCount: dto.paper_trades_count,
  dailyRealizedLossUsd: dto.daily_realized_loss_usd,
  openPositions: (dto.open_positions ?? []).map((p) => ({
    positionTicket: p.position_ticket,
    symbol: p.symbol,
    side: p.side,
    volumeLots: p.volume_lots,
    entryPrice: p.entry_price,
    sl: p.sl ?? null,
    tp: p.tp ?? null,
  })),
  pendingCommands: (dto.pending_commands ?? []).map((c) => ({
    commandId: c.command_id,
    brokerCommandId: c.broker_command_id,
    symbol: c.symbol,
    side: c.side,
    volumeLots: c.volume_lots,
  })),
  activeMandateId: dto.active_mandate_id ?? null,
  hasUnresolvedMismatch: Boolean(dto.has_unresolved_mismatch),
  lastBarTime: dto.last_bar_time ?? null,
  lastEvaluatedBarTime: dto.last_evaluated_bar_time ?? null,
  lastManagedAt: dto.last_managed_at ?? null,
  lastError: dto.last_error ?? null,
  runnerError: dto.runner_error ?? null,
  createdAt: dto.created_at ?? null,
  updatedAt: dto.updated_at ?? null,
})

export const toExecutionEvent = (dto: EventDto): ExecutionEvent => ({
  id: dto.id,
  seq: dto.seq,
  eventType: dto.event_type,
  payload: dto.payload ?? {},
  prevHash: dto.prev_hash,
  recordHash: dto.record_hash,
  createdAt: dto.created_at,
})

export const toCapabilities = (dto: CapabilitiesDto): BrokerCapabilities => ({
  broker: dto.broker,
  hedgingMode: dto.hedging_mode,
  closeByTicketRequired: dto.close_by_ticket_required,
  market: dto.market,
  limit: dto.limit,
  stop: dto.stop,
  bracket: dto.bracket,
  oco: dto.oco,
  trailing: dto.trailing,
})

export const toKillSwitchStatus = (dto: KillSwitchDto): KillSwitchStatus => ({
  active: dto.active,
  reason: dto.reason,
  activatedAt: dto.activated_at ?? null,
  updatedAt: dto.updated_at,
  haltedDeployments: dto.halted_deployments ?? null,
})

const base = '/execution'
const enc = (v: string) => encodeURIComponent(v)

export const executionApi = {
  async getCapabilities(broker: string): Promise<BrokerCapabilities> {
    const data = await useApiClient().get<CapabilitiesDto>(`${base}/capabilities/${enc(broker)}`)
    return toCapabilities(data)
  },

  async listDeployments(page = 1, pageSize = 50): Promise<PageResult<Deployment>> {
    const data = await useApiClient().get<{ items: DeploymentDto[]; pagination: PaginationDto }>(
      `${base}/deployments`,
      { page, page_size: pageSize },
    )
    return { items: data.items.map(toDeployment), pagination: toPageMeta(data.pagination) }
  },

  async createDeployment(payload: CreateDeploymentInput): Promise<Deployment> {
    const body: Record<string, unknown> = {
      name: payload.name,
      strategy_id: payload.strategyId,
      strategy_version_id: payload.strategyVersionId ?? null,
      symbol: payload.symbol,
      timeframe: payload.timeframe,
      account_ref: payload.accountRef,
      min_paper_trades: payload.minPaperTrades ?? 10,
    }
    if (payload.modeTarget !== undefined) body.mode_target = payload.modeTarget
    if (payload.brokerSymbol !== undefined) body.broker_symbol = payload.brokerSymbol
    if (payload.baselineBacktestRunId !== undefined) body.baseline_backtest_run_id = payload.baselineBacktestRunId
    if (payload.riskConfig !== undefined) {
      body.risk_config = payload.riskConfig ? toRiskConfigDto(payload.riskConfig) : null
    }
    if (payload.executionGuards !== undefined) {
      body.execution_guards = payload.executionGuards ? toExecutionGuardsDto(payload.executionGuards) : null
    }
    if (payload.allowMinLotFloorOverride !== undefined) {
      body.allow_min_lot_floor_override = payload.allowMinLotFloorOverride
    }
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(`${base}/deployments`, body)
    return toDeployment(data.deployment)
  },

  async fromBacktest(runId: string, payload: CreateFromBacktestInput): Promise<Deployment> {
    const body: Record<string, unknown> = {
      account_ref: payload.accountRef,
    }
    if (payload.name !== undefined) body.name = payload.name
    if (payload.brokerSymbol !== undefined) body.broker_symbol = payload.brokerSymbol
    if (payload.minPaperTrades !== undefined) body.min_paper_trades = payload.minPaperTrades
    if (payload.allowMinLotFloorOverride !== undefined) {
      body.allow_min_lot_floor_override = payload.allowMinLotFloorOverride
    }
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/from-backtest/${enc(runId)}`,
      body,
    )
    return toDeployment(data.deployment)
  },

  async getPreflight(deploymentId: string): Promise<PreflightReport> {
    const data = await useApiClient().get<PreflightReportDto>(
      `${base}/deployments/${enc(deploymentId)}/preflight`,
    )
    return toPreflightReport(data)
  },

  async syncPreflightCandles(deploymentId: string): Promise<PreflightSyncResult> {
    const data = await useApiClient().post<PreflightSyncResultDto>(
      `${base}/deployments/${enc(deploymentId)}/preflight/sync-candles`,
    )
    return {
      deploymentId: data.deployment_id,
      jobs: (data.jobs ?? []).map((j) => ({
        commandId: j.command_id,
        brokerCommandId: j.broker_command_id,
        symbol: j.symbol,
        timeframe: j.timeframe,
        status: j.status,
      })),
    }
  },

  async startBrokerDemo(deploymentId: string, payload: StartBrokerDemoInput): Promise<Deployment> {
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/${enc(deploymentId)}/start-broker-demo`,
      {
        max_daily_loss_usd: payload.maxDailyLossUsd,
        max_position_lots: payload.maxPositionLots,
        max_open_positions: payload.maxOpenPositions,
        max_consecutive_losses: payload.maxConsecutiveLosses,
        auto_pause_on_breach: payload.autoPauseOnBreach,
        allow_min_lot_floor_override: payload.allowMinLotFloorOverride,
      },
    )
    return toDeployment(data.deployment)
  },

  async flattenDeployment(deploymentId: string): Promise<FlattenResult> {
    const data = await useApiClient().post<{
      deployment: DeploymentDto
      command_id: string
      broker_command_id: string
      status: string
    }>(`${base}/deployments/${enc(deploymentId)}/flatten`)
    return {
      deployment: toDeployment(data.deployment),
      commandId: data.command_id,
      brokerCommandId: data.broker_command_id,
      status: data.status,
    }
  },

  async getParityDrift(deploymentId: string): Promise<ParityDriftReport> {
    const data = await useApiClient().get<ParityDriftReportDto>(
      `${base}/deployments/${enc(deploymentId)}/parity`,
    )
    return toParityDriftReport(data)
  },

  async startPaper(deploymentId: string): Promise<Deployment> {
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/${enc(deploymentId)}/start-paper`,
    )
    return toDeployment(data.deployment)
  },

  async pauseDeployment(deploymentId: string): Promise<Deployment> {
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/${enc(deploymentId)}/pause`,
    )
    return toDeployment(data.deployment)
  },

  async stepDeployment(deploymentId: string): Promise<StepResult> {
    const data = await useApiClient().post<StepResultDto>(
      `${base}/deployments/${enc(deploymentId)}/step`,
    )
    return {
      deployment: toDeployment(data.deployment),
      executedOrders: data.executed_orders,
      clamps: data.clamps as ClampEvent[],
      mismatches: data.mismatches.map((m) => ({
        symbol: m.symbol,
        positionTicket: m.position_ticket ?? null,
        reason: m.reason,
      })),
    }
  },

  async reconcileDeployment(
    deploymentId: string,
  ): Promise<{ deployment: Deployment; mismatches: BookMismatch[]; ok: boolean }> {
    const data = await useApiClient().post<{
      deployment: DeploymentDto
      mismatches: { symbol: string; position_ticket: number | null; reason: string }[]
      ok: boolean
    }>(`${base}/deployments/${enc(deploymentId)}/reconcile`)
    return {
      deployment: toDeployment(data.deployment),
      mismatches: data.mismatches.map((m) => ({
        symbol: m.symbol,
        positionTicket: m.position_ticket ?? null,
        reason: m.reason,
      })),
      ok: data.ok,
    }
  },

  async getLiveDisclaimer(): Promise<LiveRiskDisclaimer> {
    const data = await useApiClient().get<LiveRiskDisclaimerDto>(`${base}/live-disclaimer`)
    return toLiveRiskDisclaimer(data)
  },

  async getLivePreflight(
    deploymentId: string,
    targetAccountRef?: string,
    targetBrokerSymbol?: string,
  ): Promise<LivePreflightReport> {
    const query: Record<string, string> = {}
    if (targetAccountRef && targetAccountRef.trim()) query.target_account_ref = targetAccountRef.trim()
    if (targetBrokerSymbol && targetBrokerSymbol.trim()) query.target_broker_symbol = targetBrokerSymbol.trim()
    const data = await useApiClient().get<LivePreflightReportDto>(
      `${base}/deployments/${enc(deploymentId)}/live-preflight`,
      Object.keys(query).length > 0 ? query : undefined,
    )
    return toLivePreflightReport(data)
  },

  async promoteLive(deploymentId: string, mandate: PromoteLiveInput): Promise<Deployment> {
    const body: Record<string, unknown> = {
      expected_trade_mode: mandate.expectedTradeMode,
      max_daily_loss_usd: mandate.maxDailyLossUsd,
      max_position_lots: mandate.maxPositionLots,
      max_open_positions: mandate.maxOpenPositions,
      allowed_symbols: mandate.allowedSymbols,
      expires_at: mandate.expiresAt,
      consent_phrase: mandate.consentPhrase,
    }
    if (mandate.targetAccountRef !== undefined) body.target_account_ref = mandate.targetAccountRef
    if (mandate.targetBrokerSymbol !== undefined) body.target_broker_symbol = mandate.targetBrokerSymbol
    if (mandate.maxConsecutiveLosses !== undefined) body.max_consecutive_losses = mandate.maxConsecutiveLosses
    if (mandate.expectedTradeMode === 'real') {
      // Backend P0 safety rule: real accounts strictly forbid min-lot floor overrides.
      body.allow_min_lot_floor_override = false
    } else if (mandate.allowMinLotFloorOverride !== undefined) {
      body.allow_min_lot_floor_override = mandate.allowMinLotFloorOverride
    }
    if (mandate.disclaimerAcceptance !== undefined) {
      body.disclaimer_acceptance = mandate.disclaimerAcceptance
        ? {
            disclaimer_version: mandate.disclaimerAcceptance.disclaimerVersion,
            disclaimer_sha256: mandate.disclaimerAcceptance.disclaimerSha256,
            accepted_clauses: [...mandate.disclaimerAcceptance.acceptedClauses],
            acknowledged_account_ref: mandate.disclaimerAcceptance.acknowledgedAccountRef,
          }
        : null
    }
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/${enc(deploymentId)}/promote-live`,
      body,
    )
    return toDeployment(data.deployment)
  },

  async resumeLive(deploymentId: string): Promise<Deployment> {
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/${enc(deploymentId)}/resume-live`,
    )
    return toDeployment(data.deployment)
  },

  async listEvents(deploymentId: string): Promise<{ items: ExecutionEvent[]; chainValid: boolean }> {
    const data = await useApiClient().get<{ items: EventDto[]; chain_valid: boolean }>(
      `${base}/deployments/${enc(deploymentId)}/events`,
    )
    return { items: data.items.map(toExecutionEvent), chainValid: data.chain_valid }
  },

  async getKillSwitch(): Promise<KillSwitchStatus> {
    const data = await useApiClient().get<KillSwitchDto>(`${base}/kill-switch`)
    return toKillSwitchStatus(data)
  },

  async haltAll(reason: string): Promise<KillSwitchStatus> {
    const data = await useApiClient().post<KillSwitchDto>(`${base}/kill-switch/halt`, { reason })
    return toKillSwitchStatus(data)
  },

  async resumeAll(): Promise<KillSwitchStatus> {
    const data = await useApiClient().post<KillSwitchDto>(`${base}/kill-switch/resume`)
    return toKillSwitchStatus(data)
  },
}
