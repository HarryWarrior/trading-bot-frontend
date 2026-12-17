/** View types for the Spec 003 Strategies, Backtester, and Execution feature. */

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

export interface StrategyTemplate {
  key: string
  name: string
  description: string
  defaultParams: Record<string, number>
  paramSchema: Record<string, StrategyParamSpec>
  supportedTimeframes: string[]
}

export interface UserStrategy {
  id: string
  name: string
  templateKey: string
  description: string | null
  activeVersion: number
  createdAt: string
  updatedAt: string
}

export interface StrategyVersion {
  id: string
  strategyId: string
  versionNumber: number
  templateKey: string
  params: Record<string, number>
  causalityMode: string
  notes: string | null
  createdAt: string
}

export interface RiskMetrics {
  totalTrades: number
  winningTrades: number
  losingTrades: number
  winRatePct: number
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
}

export interface BacktestRunSummary {
  id: string
  strategyId: string
  strategyVersionId: string
  templateKey: string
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
  createdAt: string
  startedAt: string | null
  completedAt: string | null
  updatedAt: string
}

export interface BacktestRunDetail extends BacktestRunSummary {
  params: Record<string, number>
  equityCurve: BacktestEquityPoint[]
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

export interface Deployment {
  id: string
  name: string
  strategyId: string
  strategyVersionId: string
  templateKey: string
  symbol: string
  timeframe: string
  accountRef: string
  mode: 'paper' | 'live'
  status: string
  minPaperTrades: number
  paperTradesCount: number
  dailyRealizedLossUsd: number
  openPositions: OpenDeploymentPosition[]
  pendingCommands: PendingDeploymentCommand[]
  activeMandateId: string | null
  hasUnresolvedMismatch: boolean
  lastBarTime: string | null
  lastError: string | null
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
