/** View types for the Strategies, Backtester (Spec 003 + Spec 010), Custom Builder (Spec 014), and Execution features. */
import type { StrategyDefinition } from './builder'

export * from './builder'

export type StrategyKind = 'template' | 'custom_dsl'

export interface PageMeta {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface PageResult<T> {
  items: T[]
  pagination: PageMeta
}

export interface StrategyParamSpec {
  type: 'int' | 'float'
  min: number
  max: number
}

export type MarketRegime = 'trend' | 'range' | 'session_breakout'
export type SlMode = 'atr_multiple' | 'pips'
export type TpMode = 'rr_multiple' | 'atr_multiple' | 'pips'
export type SizingMode = 'fixed_lots' | 'risk_pct_equity' | 'risk_usd_fixed'
export type TrailMode = 'none' | 'atr' | 'r_multiple'
export type ValidationMode = 'single' | 'is_oos_split' | 'train_val_test' | 'walk_forward'
export type MissingFillPolicy = 'none' | 'ffill'

export interface RiskConfig {
  slMode: SlMode
  slAtrMult: number | null
  slPips: number | null
  tpMode: TpMode
  targetRr: number | null
  tpAtrMult: number | null
  tpPips: number | null
  sizingMode: SizingMode
  fixedLots: number | null
  riskPct: number | null
  riskUsd: number | null
  beTriggerR: number | null
  beOffsetPips: number
  trailMode: TrailMode
  trailAtrMult: number | null
  trailRMult: number | null
}

export interface ExecutionGuards {
  sessionStartUtc: number | null
  sessionEndUtc: number | null
  maxSpreadPips: number | null
  maxSpreadToSlRatio: number
}

export interface BenchmarkConfig {
  includeBuyAndHold: boolean
  randomTrials: number
  randomSeedBase: number
}

export interface ValidationConfig {
  validationMode: ValidationMode
  oosRatio: number
  valRatio: number
  walkForwardFolds: number
  embargoBars: number
  missingFillPolicy: MissingFillPolicy
  benchmarkConfig: BenchmarkConfig
  costSweepMultipliers: number[]
  bootstrapBlocks: number | null
  effectiveTrialsCount: number | null
}

export interface SymbolSpecOverride {
  pipSize: number | null
  tickSize: number | null
  lotStep: number | null
  minLot: number | null
  maxLot: number | null
  contractSize: number | null
  swapLongPerLotNight: number | null
  swapShortPerLotNight: number | null
  tripleSwapWeekday: number
  rolloverHourUtc: number
}

export interface CreateBacktestRunInput {
  strategyId: string
  strategyVersionId?: string | null
  symbol: string
  timeframe: string
  initialBalance: number
  spreadPoints?: number
  commissionPerLot?: number
  slippagePoints?: number
  startDate?: string | null
  endDate?: string | null
  runSync?: boolean
  paramsOverride?: Record<string, number>
  riskConfig?: RiskConfig | null
  executionGuards?: ExecutionGuards | null
  validationConfig?: ValidationConfig | null
  symbolSpec?: SymbolSpecOverride | null
}

export interface StrategyTemplate {
  key: string
  name: string
  description: string
  defaultParams: Record<string, number>
  paramSchema: Record<string, StrategyParamSpec>
  supportedTimeframes: string[]
  marketRegime: MarketRegime
  recommendedRiskConfig: RiskConfig | null
}

export interface UserStrategy {
  id: string
  name: string
  kind?: StrategyKind
  templateKey: string | null
  blueprintKey?: string | null
  description: string | null
  activeVersion: number
  activeVersionId?: string | null
  isFavorite?: boolean
  isLocked?: boolean
  lockedAt?: string | null
  lockedReason?: string | null
  createdAt: string
  updatedAt: string
}

export interface StrategyVersion {
  id: string
  strategyId: string
  versionNumber: number
  templateKey: string | null
  params: Record<string, number>
  causalityMode: string
  notes: string | null
  definition?: StrategyDefinition | null
  definitionSha256?: string | null
  warmupBars?: number
  lastRigorRunId?: string | null
  riskConfig?: RiskConfig | null
  executionGuards?: ExecutionGuards | null
  createdAt: string
}

export interface DataIntegrityReport {
  barsCount: number
  startUtc: string | null
  endUtc: string | null
  isStrictlyMonotonic: boolean
  duplicateTimestampsCount: number
  missingCalendarBarsCount: number
  ohlcInvariantValid: boolean
  nonPositivePriceOrVolumeCount: number
  missingFillPolicy: MissingFillPolicy
  passed: boolean
}

export interface RepresentativePicks {
  winningTp: number | null
  losingSl: number | null
  signalClose: number | null
}

export interface RiskMetrics {
  totalTrades: number
  winningTrades: number
  losingTrades: number
  winRatePct: number
  payoffRatio: number | null
  netProfit: number
  grossProfit: number
  grossLoss: number
  profitFactor: number | null
  expectancy: number
  maxDrawdownUsd: number
  maxDrawdownPct: number
  sharpeRatio: number
  sortinoRatio: number
  calmarRatio: number
  cagrPct: number
  ulcerIndex: number
  var95Pct: number
  cvar95Pct: number
  avgR: number | null
  expectancyR: number | null
  sqn: number | null
  totalSwapUsd: number
  skippedRiskTooSmallCount: number
  spreadBlockedCount: number
  exposurePct: number
  turnoverPer30d: number
}

export interface BacktestEquityPoint {
  time: string
  balance: number
  equity: number
  drawdownPct: number
}

export interface BacktestTrade {
  tradeNumber: number
  symbol: string
  side: string
  volumeLots: number
  entryTime: string
  entryPrice: number
  exitTime: string
  exitPrice: number
  sl: number | null
  tp: number | null
  exitReason: string
  grossPnl: number
  commission: number
  netPnl: number
  intraBarAmbiguous: boolean
  initialSl: number | null
  finalSl: number | null
  initialRiskUsd: number | null
  rMultiple: number | null
  swapUsd: number
  beTriggeredAt: string | null
}

export interface BacktestRunSummary {
  id: string
  strategyId: string
  strategyVersionId: string
  strategyKind?: StrategyKind
  templateKey: string | null
  definitionSha256?: string | null
  symbol: string
  timeframe: string
  initialBalance: number
  spreadPoints: number
  commissionPerLot: number
  slippagePoints: number
  status: string
  progressPct: number
  ambiguousBarsCount: number
  reconciliationOk: boolean | null
  reconciliationDelta: number | null
  errorMessage: string | null
  metrics: RiskMetrics | null
  validationMode: ValidationMode
  warnings: string[]
  dataIntegrityPassed: boolean | null
  representativePicks: RepresentativePicks | null
  isFavorite: boolean
  startDate: string | null
  endDate: string | null
  createdAt: string
  startedAt: string | null
  completedAt: string | null
  updatedAt: string
}

export interface BacktestRunDetail extends BacktestRunSummary {
  params: Record<string, number>
  equityCurve: BacktestEquityPoint[]
  riskConfig: RiskConfig | null
  executionGuards: ExecutionGuards | null
  validationConfig: ValidationConfig | null
  symbolSpec: SymbolSpecOverride | null
  dataIntegrity: DataIntegrityReport | null
  isMetrics: RiskMetrics | null
  oosMetrics: RiskMetrics | null
}

export type BatchStatus = 'pending' | 'running' | 'completed' | 'partial_failed' | 'failed'
export type AssetClass = 'forex' | 'forex_jpy' | 'metals' | 'indices' | 'energy' | 'crypto'
export type SpecSource = 'override' | 'default'

export interface CreateBacktestBatchInput {
  strategyId: string
  strategyVersionId?: string | null
  symbols: string[]
  timeframe: string
  initialBalance: number
  spreadPoints?: number
  commissionPerLot?: number
  slippagePoints?: number
  startDate?: string | null
  endDate?: string | null
  runSync?: boolean
  riskConfig?: RiskConfig | null
  executionGuards?: ExecutionGuards | null
  validationConfig?: ValidationConfig | null
  perSymbolSpecs?: Record<string, Partial<SymbolSpecOverride>> | null
  paramsOverride?: Record<string, number> | null
}

export interface BatchSymbolItem {
  symbol: string
  runId: string
  assetClass: AssetClass
  specSource: SpecSource
  status: string
  errorMessage: string | null
  netProfit: number | null
  returnPct: number | null
  profitFactor: number | null
  sharpeRatio: number | null
  maxDrawdownPct: number | null
  winRatePct: number | null
  expectancyR: number | null
  totalTrades: number
  passed: boolean
}

export interface NormalizedReturnPoint {
  time: string
  returnPct: number
}

export interface NormalizedEquitySeries {
  symbol: string
  points: NormalizedReturnPoint[]
}

export interface BacktestBatchAggregate {
  totalSymbols: number
  completedSymbols: number
  failedSymbols: number
  passedSymbols: number
  passRatePct: number
  medianProfitFactor: number | null
  meanExpectancyR: number | null
  meanReturnPct: number | null
  worstMaxDrawdownPct: number | null
  bestSymbol: string | null
  worstSymbol: string | null
  symbolCurves: NormalizedEquitySeries[]
  compositeCurve: NormalizedReturnPoint[]
}

export interface BacktestBatchSummary {
  id: string
  strategyId: string
  strategyVersionId: string
  strategyName: string
  timeframe: string
  symbols: string[]
  initialBalance: number
  status: BatchStatus
  totalSymbols: number
  completedSymbols: number
  failedSymbols: number
  passedSymbols: number
  passRatePct: number
  meanReturnPct: number | null
  medianProfitFactor: number | null
  bestSymbol: string | null
  isFavorite: boolean
  createdAt: string
  startedAt: string | null
  completedAt: string | null
  startDate: string | null
  endDate: string | null
}

export interface BacktestBatchDetail extends BacktestBatchSummary {
  items: BatchSymbolItem[]
  aggregate: BacktestBatchAggregate | null
  errorMessage: string | null
}

export interface BenchmarkEquityPoint {
  time: string
  equity: number
}

export interface BuyAndHoldBenchmark {
  finalBalance: number
  returnPct: number
  maxDrawdownPct: number
  sharpeRatio: number
  exposurePct: number
  nTrades: number
}

export interface RandomMonteCarloBenchmark {
  trials: number
  meanReturnPct: number
  medianReturnPct: number
  pRandomBeatsBh: number
  strategySkillPercentile: number
  p05EquityCurve: BenchmarkEquityPoint[]
  medianEquityCurve: BenchmarkEquityPoint[]
  p95EquityCurve: BenchmarkEquityPoint[]
}

export interface BenchmarkSuite {
  buyAndHold: BuyAndHoldBenchmark
  randomMonteCarlo: RandomMonteCarloBenchmark
  strategyExposurePct: number
  turnoverPer30d: number
  deltaVsBhPp: number
}

export interface PeriodMetrics {
  label: string
  startUtc: string
  endUtc: string
  barsCount: number
  returnPct: number
  bhReturnPct: number
  deltaVsBhPp: number
  sharpeRatio: number
  maxDrawdownPct: number
  nTrades: number
  exposurePct: number
  isSharpeRatio: number | null
}

export interface BootstrapCI {
  returnPctLow: number
  returnPctHigh: number
  sharpeLow: number
  sharpeHigh: number
  blockLength: number
  nResamples: number
}

export interface PeriodStabilityReport {
  validationMode: ValidationMode
  embargoBars: number
  periods: PeriodMetrics[]
  overfittingRatio: number | null
  effectiveTrialsCount: number
  deflatedSharpeRatio: number | null
  bootstrapCi95: BootstrapCI | null
  overfitWarning: boolean
}

export interface RunBenchmarks {
  runId: string
  dataIntegrity: DataIntegrityReport | null
  benchmarkSuite: BenchmarkSuite | null
  periodStability: PeriodStabilityReport | null
}

export interface CostSensitivityPoint {
  multiplier: number
  effectiveCommissionBps: number
  effectiveSpreadPips: number
  returnPct: number
  netPnlUsd: number
  sharpeRatio: number
  nTrades: number
  costDragPp: number
}

export interface CostSensitivityReport {
  points: CostSensitivityPoint[]
  costDragPpAt1x: number
  breakevenFrictionMultiplier: number | null
}

export interface RunCostSensitivity {
  runId: string
  costSensitivity: CostSensitivityReport | null
}

export interface TradeContextSummary {
  tradeNumber: number
  symbol: string
  side: string
  volumeLots: number
  entryTime: string
  exitTime: string
  entryPrice: number
  exitPrice: number
  slPrice: number | null
  initialSl: number | null
  finalSl: number | null
  tpPrice: number | null
  beTriggeredAt: string | null
  initialRiskUsd: number | null
  rMultiple: number | null
  grossPnl: number
  commission: number
  swapUsd: number
  netPnl: number
  exitReason: string
  intraBarAmbiguous: boolean
}

export interface TradeContextBar {
  time: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface TradeChartContext {
  trade: TradeContextSummary
  bars: TradeContextBar[]
  entryBarIndex: number
  exitBarIndex: number
  windowTruncated: boolean
  anchorGapBars: number
}

export interface StoreErrorInfo {
  code: string
  message: string
  status: number | null
  requestId: string | null
}

export interface CandleSymbolInfo {
  symbol: string
  timeframe: string
  count: number
  firstTime: string | null
  lastTime: string | null
}

export interface CandleSyncJob {
  commandId: string
  accountRef: string
  status: string
  message: string
  symbol: string
  timeframe: string
}

export interface OpenDeploymentPosition {
  positionTicket: number
  symbol: string
  side: string
  volumeLots: number
  entryPrice: number
  sl: number | null
  tp: number | null
}

export interface PendingDeploymentCommand {
  commandId: string
  brokerCommandId: string
  symbol: string
  side: string
  volumeLots: number
}

export type DeploymentMode = 'paper' | 'sim_paper' | 'broker_demo' | 'live'

export interface DemoMandate {
  maxDailyLossUsd: number
  maxPositionLots: number
  maxOpenPositions: number
  maxConsecutiveLosses: number
  autoPauseOnBreach: boolean
  allowMinLotFloorOverride: boolean
}

export interface StartBrokerDemoInput {
  maxDailyLossUsd: number
  maxPositionLots: number
  maxOpenPositions: number
  maxConsecutiveLosses: number
  autoPauseOnBreach: boolean
  allowMinLotFloorOverride: boolean
}

export interface CreateDeploymentInput {
  name: string
  strategyId: string
  strategyVersionId?: string | null
  symbol: string
  timeframe: string
  accountRef: string
  minPaperTrades?: number
  modeTarget?: 'sim_paper' | 'broker_demo'
  brokerSymbol?: string | null
  baselineBacktestRunId?: string | null
  riskConfig?: RiskConfig | null
  executionGuards?: ExecutionGuards | null
  allowMinLotFloorOverride?: boolean
}

export interface CreateFromBacktestInput {
  accountRef: string
  name?: string
  brokerSymbol?: string
  minPaperTrades?: number
  allowMinLotFloorOverride?: boolean
}

export interface PositionManagementState {
  deploymentId: string
  positionTicket: number
  symbol: string
  side: string
  volumeLots?: number
  entryPrice: number
  initialSl: number | null
  initialRiskDist: number | null
  currentSl: number | null
  currentTp: number | null
  unrealizedPnlUsd?: number | null
  beTriggered: boolean
  beTriggeredAt: string | null
  lastModifyCommandId: string | null
}

export type PreflightCheckKey =
  | 'ea_heartbeat_fresh'
  | 'trade_mode_is_demo'
  | 'order_execution_enabled'
  | 'broker_symbol_verified'
  | 'warmup_bars_ready'
  | 'promotion_readiness_passed'
  | 'kill_switch_clear'

export interface PreflightCheck {
  key: PreflightCheckKey | string
  label: string
  passed: boolean
  detail: string
}

export interface PreflightReport {
  deploymentId: string
  ready: boolean
  requiredWarmupBars: number
  availableBars: number
  blockingReasons: string[]
  checks: PreflightCheck[]
}

export interface PreflightSyncJob {
  commandId: string
  brokerCommandId: string
  symbol: string
  timeframe: string
  status: string
}

export interface PreflightSyncResult {
  deploymentId: string
  jobs: PreflightSyncJob[]
}

export interface FlattenResult {
  deployment: Deployment
  commandId: string
  brokerCommandId: string
  status: string
}

export type ParityDriftStatus = 'in_sync' | 'mild_drift' | 'high_drift'

export interface ParityMetricsSnapshot {
  trades: number
  winRatePct: number | null
  avgR: number | null
  expectancyR: number | null
  profitFactor: number | null
  avgSpreadPoints: number | null
  avgSlippagePoints: number | null
  fillRatePct: number | null
  returnPct: number | null
  maxDrawdownPct: number | null
}

export interface ParityDriftReport {
  deploymentId: string
  baselineBacktestRunId: string | null
  status: ParityDriftStatus
  sufficientSample: boolean
  unpricedClosuresCount: number
  baseline: ParityMetricsSnapshot | null
  actual: ParityMetricsSnapshot | null
}

export interface PendingSettlement {
  positionTicket: number
  initialSl: number | null
  initialRiskDist: number | null
  entryPrice: number
  volumeLots: number
  tickValue: number | null
}

export interface LiveDisclaimerClause {
  key: string
  labelEn: string
  labelEs: string
}

export interface LiveRiskDisclaimer {
  version: string
  sha256: string
  titleEn: string
  titleEs: string
  bodyEn: string
  bodyEs: string
  requiredClauses: LiveDisclaimerClause[]
}

export interface LiveDisclaimerAcceptanceInput {
  disclaimerVersion: string
  disclaimerSha256: string
  acceptedClauses: string[]
  acknowledgedAccountRef: string
}

export type LivePreflightCheckKey =
  | 'ea_heartbeat_fresh'
  | 'trade_mode_is_real'
  | 'ea_real_execution_unlocked'
  | 'broker_symbol_verified'
  | 'warmup_bars_ready'
  | 'promotion_readiness_passed'
  | 'demo_gate_and_parity_passed'
  | 'kill_switch_clear'

export interface LivePreflightReport {
  deploymentId: string
  targetAccountRef: string
  targetBrokerSymbol: string
  ready: boolean
  requiredWarmupBars: number
  availableBars: number
  blockingReasons: string[]
  checks: PreflightCheck[]
}

export interface Deployment {
  id: string
  name: string
  strategyId: string
  strategyVersionId: string
  strategyKind?: StrategyKind
  templateKey: string | null
  definitionSha256?: string | null
  symbol: string
  canonicalSymbol?: string
  brokerSymbol?: string
  timeframe: string
  accountRef: string
  sourceDemoAccountRef?: string | null
  mode: DeploymentMode
  status: string
  magicNumber?: number | null
  baselineBacktestRunId?: string | null
  requiresManualResume?: boolean
  liveDisclaimerVersion?: string | null
  liveDisclaimerAcceptedAt?: string | null
  liveMaxConsecutiveLosses?: number | null
  pendingSettlements?: PendingSettlement[]
  riskConfig?: RiskConfig | null
  executionGuards?: ExecutionGuards | null
  requiredWarmupBars?: number
  requiredHtfTimeframes?: string[]
  allowMinLotFloorOverride?: boolean
  demoMandate?: DemoMandate | null
  positionStates?: PositionManagementState[]
  consecutiveLosses?: number
  simPaperTradesCount?: number
  minPaperTrades: number
  paperTradesCount: number
  dailyRealizedLossUsd: number
  openPositions: OpenDeploymentPosition[]
  pendingCommands: PendingDeploymentCommand[]
  activeMandateId: string | null
  hasUnresolvedMismatch: boolean
  lastBarTime: string | null
  lastEvaluatedBarTime?: string | null
  lastManagedAt?: string | null
  lastError: string | null
  runnerError?: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface ClampEvent {
  field: string
  requested: string
  clamped: string
  reason: string
}

export interface BookMismatch {
  symbol: string
  positionTicket: number | null
  reason: string
}

export interface StepResult {
  deployment: Deployment
  executedOrders: number
  clamps: ClampEvent[]
  mismatches: BookMismatch[]
}

export interface ExecutionEvent {
  id: string
  seq: number
  eventType: string
  payload: Record<string, unknown>
  prevHash: string
  recordHash: string
  createdAt: string
}

export interface BrokerCapabilities {
  broker: string
  hedgingMode: boolean
  closeByTicketRequired: boolean
  market: boolean
  limit: boolean
  stop: boolean
  bracket: boolean
  oco: boolean
  trailing: boolean
}

export interface KillSwitchStatus {
  active: boolean
  reason: string
  activatedAt: string | null
  updatedAt: string
  haltedDeployments: number | null
}

export interface PromoteLiveInput {
  expectedTradeMode: 'demo' | 'contest' | 'real'
  maxDailyLossUsd: number
  maxPositionLots: number
  maxOpenPositions: number
  allowedSymbols: string[]
  expiresAt: string
  consentPhrase: string
  targetAccountRef?: string
  targetBrokerSymbol?: string
  maxConsecutiveLosses?: number
  allowMinLotFloorOverride?: boolean
  disclaimerAcceptance?: LiveDisclaimerAcceptanceInput | null
}

export interface LiveQuoteTick {
  accountRef: string
  symbol: string
  bid?: number
  ask?: number
  spreadPoints?: number
  tickTime?: string
}

export interface DataQualityStatus {
  isStale: boolean
  ageSeconds: number
  reason: string
}
