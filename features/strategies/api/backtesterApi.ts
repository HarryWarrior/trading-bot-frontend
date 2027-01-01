import { useApiClient } from '~/composables/useApiClient'
import type {
  AssetClass,
  BacktestBatchAggregate,
  BacktestBatchDetail,
  BacktestBatchSummary,
  BacktestEquityPoint,
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  BatchStatus,
  BatchSymbolItem,
  BenchmarkSuite,
  BootstrapCI,
  CandleSymbolInfo,
  CandleSyncJob,
  CostSensitivityPoint,
  CostSensitivityReport,
  CreateBacktestBatchInput,
  CreateBacktestRunInput,
  DataIntegrityReport,
  MissingFillPolicy,
  NormalizedEquitySeries,
  PageResult,
  PeriodMetrics,
  PeriodStabilityReport,
  RepresentativePicks,
  RiskMetrics,
  RunBenchmarks,
  RunCostSensitivity,
  SpecSource,
  SymbolSpecOverride,
  TradeChartContext,
  ValidationConfig,
  ValidationMode,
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

export { toExecutionGuards, toExecutionGuardsDto }

interface PaginationDto {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

interface BenchmarkConfigDto {
  include_buy_and_hold: boolean
  random_trials: number
  random_seed_base: number
}

interface ValidationConfigDto {
  validation_mode: string
  oos_ratio: number
  val_ratio: number
  walk_forward_folds: number
  embargo_bars: number
  missing_fill_policy: string
  benchmark_config: BenchmarkConfigDto
  cost_sweep_multipliers: number[]
  bootstrap_blocks: number | null
  effective_trials_count: number | null
}

interface SymbolSpecOverrideDto {
  pip_size: number | null
  tick_size: number | null
  lot_step: number | null
  min_lot: number | null
  max_lot: number | null
  contract_size: number | null
  swap_long_per_lot_night: number | null
  swap_short_per_lot_night: number | null
  triple_swap_weekday: number
  rollover_hour_utc: number
}

interface DataIntegrityReportDto {
  bars_count: number
  start_utc: string | null
  end_utc: string | null
  is_strictly_monotonic: boolean
  duplicate_timestamps_count: number
  missing_calendar_bars_count: number
  ohlc_invariant_valid: boolean
  non_positive_price_or_volume_count: number
  missing_fill_policy: string
  passed: boolean
}

interface RepresentativePicksDto {
  winning_tp: number | null
  losing_sl: number | null
  signal_close: number | null
}

interface RiskMetricsDto {
  total_trades: number
  winning_trades: number
  losing_trades: number
  win_rate_pct: number
  payoff_ratio?: number | null
  net_profit: number
  gross_profit: number
  gross_loss: number
  profit_factor: number | null
  expectancy: number
  max_drawdown_usd: number
  max_drawdown_pct: number
  sharpe_ratio: number
  sortino_ratio: number
  calmar_ratio: number
  cagr_pct: number
  ulcer_index: number
  var_95_pct: number
  cvar_95_pct: number
  avg_r?: number | null
  expectancy_r?: number | null
  sqn?: number | null
  total_swap_usd?: number
  skipped_risk_too_small_count?: number
  spread_blocked_count?: number
  exposure_pct?: number
  turnover_per_30d?: number
}

interface EquityPointDto {
  time: string
  balance: number
  equity: number
  drawdown_pct: number
}

interface BacktestRunSummaryDto {
  id: string
  strategy_id: string
  strategy_version_id: string
  strategy_kind?: string
  template_key: string | null
  definition_sha256?: string | null
  symbol: string
  timeframe: string
  initial_balance: number
  spread_points: number
  commission_per_lot: number
  slippage_points: number
  status: string
  progress_pct: number
  ambiguous_bars_count: number
  reconciliation_ok: boolean | null
  reconciliation_delta: number | null
  error_message: string | null
  metrics: RiskMetricsDto | null
  validation_mode?: string
  warnings?: string[]
  data_integrity_passed?: boolean | null
  representative_picks?: RepresentativePicksDto | null
  is_favorite?: boolean
  start_date?: string | null
  end_date?: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
  updated_at: string
}

interface BacktestRunDetailDto extends BacktestRunSummaryDto {
  params: Record<string, number>
  equity_curve: EquityPointDto[]
  risk_config?: RiskConfigDto | null
  execution_guards?: ExecutionGuardsDto | null
  validation_config?: ValidationConfigDto | null
  symbol_spec?: SymbolSpecOverrideDto | null
  data_integrity?: DataIntegrityReportDto | null
  is_metrics?: RiskMetricsDto | null
  oos_metrics?: RiskMetricsDto | null
}

interface SimulatedTradeDto {
  trade_number: number
  symbol: string
  side: string
  volume_lots: number
  entry_time: string
  entry_price: number
  exit_time: string
  exit_price: number
  sl: number | null
  tp: number | null
  exit_reason: string
  gross_pnl: number
  commission: number
  net_pnl: number
  intra_bar_ambiguous: boolean
  initial_sl?: number | null
  final_sl?: number | null
  initial_risk_usd?: number | null
  r_multiple?: number | null
  swap_usd?: number
  be_triggered_at?: string | null
}

interface BenchmarkEquityPointDto {
  time: string
  equity: number
}

interface BenchmarkSuiteDto {
  buy_and_hold: {
    final_balance: number
    return_pct: number
    max_drawdown_pct: number
    sharpe_ratio: number
    exposure_pct: number
    n_trades: number
  }
  random_monte_carlo: {
    trials: number
    mean_return_pct: number
    median_return_pct: number
    p_random_beats_bh: number
    strategy_skill_percentile: number
    p05_equity_curve: BenchmarkEquityPointDto[]
    median_equity_curve: BenchmarkEquityPointDto[]
    p95_equity_curve: BenchmarkEquityPointDto[]
  }
  strategy_exposure_pct: number
  turnover_per_30d: number
  delta_vs_bh_pp: number
}

interface PeriodMetricsDto {
  label: string
  start_utc: string
  end_utc: string
  bars_count: number
  return_pct: number
  bh_return_pct: number
  delta_vs_bh_pp: number
  sharpe_ratio: number
  max_drawdown_pct: number
  n_trades: number
  exposure_pct: number
  is_sharpe_ratio: number | null
}

interface BootstrapCIDto {
  return_pct_low: number
  return_pct_high: number
  sharpe_low: number
  sharpe_high: number
  block_length: number
  n_resamples: number
}

interface PeriodStabilityReportDto {
  validation_mode: string
  embargo_bars: number
  periods: PeriodMetricsDto[]
  overfitting_ratio: number | null
  effective_trials_count: number
  deflated_sharpe_ratio: number | null
  bootstrap_ci_95: BootstrapCIDto | null
  overfit_warning: boolean
}

interface RunBenchmarksDto {
  run_id: string
  data_integrity: DataIntegrityReportDto | null
  benchmark_suite: BenchmarkSuiteDto | null
  period_stability: PeriodStabilityReportDto | null
}

interface CostSensitivityPointDto {
  multiplier: number
  effective_commission_bps: number
  effective_spread_pips: number
  return_pct: number
  net_pnl_usd: number
  sharpe_ratio: number
  n_trades: number
  cost_drag_pp: number
}

interface CostSensitivityReportDto {
  points: CostSensitivityPointDto[]
  cost_drag_pp_at_1x: number
  breakeven_friction_multiplier: number | null
}

interface RunCostSensitivityDto {
  run_id: string
  cost_sensitivity: CostSensitivityReportDto | null
}

interface TradeContextSummaryDto {
  trade_number: number
  symbol: string
  side: string
  volume_lots: number
  entry_time: string
  exit_time: string
  entry_price: number
  exit_price: number
  sl_price: number | null
  initial_sl: number | null
  final_sl: number | null
  tp_price: number | null
  be_triggered_at: string | null
  initial_risk_usd: number | null
  r_multiple: number | null
  gross_pnl: number
  commission: number
  swap_usd: number
  net_pnl: number
  exit_reason: string
  intra_bar_ambiguous: boolean
}

interface TradeContextBarDto {
  time: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

interface TradeChartContextDto {
  trade: TradeContextSummaryDto
  bars: TradeContextBarDto[]
  entry_bar_index: number
  exit_bar_index: number
  window_truncated: boolean
  anchor_gap_bars: number
}

interface CandleSymbolDto {
  symbol: string
  timeframe: string
  count: number
  first_time: string | null
  last_time: string | null
}

interface CandleSyncJobDto {
  command_id: string
  account_ref: string
  status: string
  message: string
  symbol: string
  timeframe: string
}

type CandleSyncResponseDto = CandleSyncJobDto | { job: CandleSyncJobDto }

const unwrapCandleSyncDto = (data: CandleSyncResponseDto): CandleSyncJobDto =>
  'job' in data ? data.job : data

const toValidationMode = (val: string | null | undefined): ValidationMode => {
  if (val === 'is_oos_split' || val === 'train_val_test' || val === 'walk_forward') return val
  return 'single'
}

const toMissingFillPolicy = (val: string | null | undefined): MissingFillPolicy =>
  val === 'ffill' ? 'ffill' : 'none'

export const toValidationConfig = (dto: ValidationConfigDto): ValidationConfig => ({
  validationMode: toValidationMode(dto.validation_mode),
  oosRatio: dto.oos_ratio ?? 0.3,
  valRatio: dto.val_ratio ?? 0.15,
  walkForwardFolds: dto.walk_forward_folds ?? 4,
  embargoBars: dto.embargo_bars ?? 24,
  missingFillPolicy: toMissingFillPolicy(dto.missing_fill_policy),
  benchmarkConfig: {
    includeBuyAndHold: dto.benchmark_config?.include_buy_and_hold ?? true,
    randomTrials: dto.benchmark_config?.random_trials ?? 200,
    randomSeedBase: dto.benchmark_config?.random_seed_base ?? 1000,
  },
  costSweepMultipliers: [...(dto.cost_sweep_multipliers ?? [0, 1.0, 1.5, 2.0, 3.0])],
  bootstrapBlocks: dto.bootstrap_blocks ?? null,
  effectiveTrialsCount: dto.effective_trials_count ?? null,
})

const toValidationConfigDto = (v: ValidationConfig): ValidationConfigDto => ({
  validation_mode: v.validationMode,
  oos_ratio: v.oosRatio,
  val_ratio: v.valRatio,
  walk_forward_folds: v.walkForwardFolds,
  embargo_bars: v.embargoBars,
  missing_fill_policy: v.missingFillPolicy,
  benchmark_config: {
    include_buy_and_hold: v.benchmarkConfig.includeBuyAndHold,
    random_trials: v.benchmarkConfig.randomTrials,
    random_seed_base: v.benchmarkConfig.randomSeedBase,
  },
  cost_sweep_multipliers: [...v.costSweepMultipliers],
  bootstrap_blocks: v.bootstrapBlocks,
  effective_trials_count: v.effectiveTrialsCount,
})

export const toSymbolSpecOverride = (dto: SymbolSpecOverrideDto): SymbolSpecOverride => ({
  pipSize: dto.pip_size ?? null,
  tickSize: dto.tick_size ?? null,
  lotStep: dto.lot_step ?? null,
  minLot: dto.min_lot ?? null,
  maxLot: dto.max_lot ?? null,
  contractSize: dto.contract_size ?? null,
  swapLongPerLotNight: dto.swap_long_per_lot_night ?? null,
  swapShortPerLotNight: dto.swap_short_per_lot_night ?? null,
  tripleSwapWeekday: dto.triple_swap_weekday ?? 2,
  rolloverHourUtc: dto.rollover_hour_utc ?? 21,
})

const toSymbolSpecOverrideDto = (s: Partial<SymbolSpecOverride>): SymbolSpecOverrideDto => ({
  pip_size: s.pipSize ?? null,
  tick_size: s.tickSize ?? null,
  lot_step: s.lotStep ?? null,
  min_lot: s.minLot ?? null,
  max_lot: s.maxLot ?? null,
  contract_size: s.contractSize ?? null,
  swap_long_per_lot_night: s.swapLongPerLotNight ?? null,
  swap_short_per_lot_night: s.swapShortPerLotNight ?? null,
  triple_swap_weekday: s.tripleSwapWeekday ?? 2,
  rollover_hour_utc: s.rolloverHourUtc ?? 21,
})

export const toDataIntegrityReport = (dto: DataIntegrityReportDto): DataIntegrityReport => ({
  barsCount: dto.bars_count,
  startUtc: dto.start_utc ?? null,
  endUtc: dto.end_utc ?? null,
  isStrictlyMonotonic: Boolean(dto.is_strictly_monotonic),
  duplicateTimestampsCount: dto.duplicate_timestamps_count,
  missingCalendarBarsCount: dto.missing_calendar_bars_count,
  ohlcInvariantValid: Boolean(dto.ohlc_invariant_valid),
  nonPositivePriceOrVolumeCount: dto.non_positive_price_or_volume_count,
  missingFillPolicy: toMissingFillPolicy(dto.missing_fill_policy),
  passed: Boolean(dto.passed),
})

export const toRepresentativePicks = (dto: RepresentativePicksDto): RepresentativePicks => ({
  winningTp: dto.winning_tp ?? null,
  losingSl: dto.losing_sl ?? null,
  signalClose: dto.signal_close ?? null,
})

export const toCandleSyncJob = (dto: CandleSyncJobDto): CandleSyncJob => ({
  commandId: dto.command_id,
  accountRef: dto.account_ref,
  status: dto.status,
  message: dto.message ?? '',
  symbol: dto.symbol,
  timeframe: dto.timeframe,
})

export const toRiskMetrics = (dto: RiskMetricsDto): RiskMetrics => ({
  totalTrades: dto.total_trades,
  winningTrades: dto.winning_trades,
  losingTrades: dto.losing_trades,
  winRatePct: dto.win_rate_pct,
  payoffRatio: dto.payoff_ratio ?? null,
  netProfit: dto.net_profit,
  grossProfit: dto.gross_profit,
  grossLoss: dto.gross_loss,
  profitFactor: dto.profit_factor ?? null,
  expectancy: dto.expectancy,
  maxDrawdownUsd: dto.max_drawdown_usd,
  maxDrawdownPct: dto.max_drawdown_pct,
  sharpeRatio: dto.sharpe_ratio,
  sortinoRatio: dto.sortino_ratio,
  calmarRatio: dto.calmar_ratio,
  cagrPct: dto.cagr_pct,
  ulcerIndex: dto.ulcer_index,
  var95Pct: dto.var_95_pct,
  cvar95Pct: dto.cvar_95_pct,
  avgR: dto.avg_r ?? null,
  expectancyR: dto.expectancy_r ?? null,
  sqn: dto.sqn ?? null,
  totalSwapUsd: dto.total_swap_usd ?? 0,
  skippedRiskTooSmallCount: dto.skipped_risk_too_small_count ?? 0,
  spreadBlockedCount: dto.spread_blocked_count ?? 0,
  exposurePct: dto.exposure_pct ?? 0,
  turnoverPer30d: dto.turnover_per_30d ?? 0,
})

export const toEquityPoint = (dto: EquityPointDto): BacktestEquityPoint => ({
  time: dto.time,
  balance: dto.balance,
  equity: dto.equity,
  drawdownPct: dto.drawdown_pct,
})

export const toBacktestRunSummary = (dto: BacktestRunSummaryDto): BacktestRunSummary => ({
  id: dto.id,
  strategyId: dto.strategy_id,
  strategyVersionId: dto.strategy_version_id,
  strategyKind: dto.strategy_kind === 'custom_dsl' ? 'custom_dsl' : dto.strategy_kind === 'template' ? 'template' : undefined,
  templateKey: dto.template_key ?? null,
  definitionSha256: dto.definition_sha256 ?? null,
  symbol: dto.symbol,
  timeframe: dto.timeframe,
  initialBalance: dto.initial_balance,
  spreadPoints: dto.spread_points,
  commissionPerLot: dto.commission_per_lot,
  slippagePoints: dto.slippage_points,
  status: dto.status,
  progressPct: dto.progress_pct,
  ambiguousBarsCount: dto.ambiguous_bars_count,
  reconciliationOk: dto.reconciliation_ok ?? null,
  reconciliationDelta: dto.reconciliation_delta ?? null,
  errorMessage: dto.error_message ?? null,
  metrics: dto.metrics ? toRiskMetrics(dto.metrics) : null,
  validationMode: toValidationMode(dto.validation_mode),
  warnings: [...(dto.warnings ?? [])],
  dataIntegrityPassed: dto.data_integrity_passed ?? null,
  representativePicks: dto.representative_picks ? toRepresentativePicks(dto.representative_picks) : null,
  isFavorite: Boolean(dto.is_favorite),
  startDate: dto.start_date ?? null,
  endDate: dto.end_date ?? null,
  createdAt: dto.created_at,
  startedAt: dto.started_at ?? null,
  completedAt: dto.completed_at ?? null,
  updatedAt: dto.updated_at,
})

export const toBacktestRunDetail = (dto: BacktestRunDetailDto): BacktestRunDetail => ({
  ...toBacktestRunSummary(dto),
  params: { ...(dto.params ?? {}) },
  equityCurve: (dto.equity_curve ?? []).map(toEquityPoint),
  riskConfig: dto.risk_config ? toRiskConfig(dto.risk_config) : null,
  executionGuards: dto.execution_guards ? toExecutionGuards(dto.execution_guards) : null,
  validationConfig: dto.validation_config ? toValidationConfig(dto.validation_config) : null,
  symbolSpec: dto.symbol_spec ? toSymbolSpecOverride(dto.symbol_spec) : null,
  dataIntegrity: dto.data_integrity ? toDataIntegrityReport(dto.data_integrity) : null,
  isMetrics: dto.is_metrics ? toRiskMetrics(dto.is_metrics) : null,
  oosMetrics: dto.oos_metrics ? toRiskMetrics(dto.oos_metrics) : null,
})

export const toBacktestTrade = (dto: SimulatedTradeDto): BacktestTrade => ({
  tradeNumber: dto.trade_number,
  symbol: dto.symbol,
  side: dto.side,
  volumeLots: dto.volume_lots,
  entryTime: dto.entry_time,
  entryPrice: dto.entry_price,
  exitTime: dto.exit_time,
  exitPrice: dto.exit_price,
  sl: dto.sl ?? null,
  tp: dto.tp ?? null,
  exitReason: dto.exit_reason,
  grossPnl: dto.gross_pnl,
  commission: dto.commission,
  netPnl: dto.net_pnl,
  intraBarAmbiguous: Boolean(dto.intra_bar_ambiguous),
  initialSl: dto.initial_sl ?? null,
  finalSl: dto.final_sl ?? null,
  initialRiskUsd: dto.initial_risk_usd ?? null,
  rMultiple: dto.r_multiple ?? null,
  swapUsd: dto.swap_usd ?? 0,
  beTriggeredAt: dto.be_triggered_at ?? null,
})

export const toBenchmarkSuite = (dto: BenchmarkSuiteDto): BenchmarkSuite => ({
  buyAndHold: {
    finalBalance: dto.buy_and_hold.final_balance,
    returnPct: dto.buy_and_hold.return_pct,
    maxDrawdownPct: dto.buy_and_hold.max_drawdown_pct,
    sharpeRatio: dto.buy_and_hold.sharpe_ratio,
    exposurePct: dto.buy_and_hold.exposure_pct,
    nTrades: dto.buy_and_hold.n_trades,
  },
  randomMonteCarlo: {
    trials: dto.random_monte_carlo.trials,
    meanReturnPct: dto.random_monte_carlo.mean_return_pct,
    medianReturnPct: dto.random_monte_carlo.median_return_pct,
    pRandomBeatsBh: dto.random_monte_carlo.p_random_beats_bh,
    strategySkillPercentile: dto.random_monte_carlo.strategy_skill_percentile,
    p05EquityCurve: (dto.random_monte_carlo.p05_equity_curve ?? []).map((p) => ({ time: p.time, equity: p.equity })),
    medianEquityCurve: (dto.random_monte_carlo.median_equity_curve ?? []).map((p) => ({ time: p.time, equity: p.equity })),
    p95EquityCurve: (dto.random_monte_carlo.p95_equity_curve ?? []).map((p) => ({ time: p.time, equity: p.equity })),
  },
  strategyExposurePct: dto.strategy_exposure_pct,
  turnoverPer30d: dto.turnover_per_30d,
  deltaVsBhPp: dto.delta_vs_bh_pp,
})

const toPeriodMetrics = (dto: PeriodMetricsDto): PeriodMetrics => ({
  label: dto.label,
  startUtc: dto.start_utc,
  endUtc: dto.end_utc,
  barsCount: dto.bars_count,
  returnPct: dto.return_pct,
  bhReturnPct: dto.bh_return_pct,
  deltaVsBhPp: dto.delta_vs_bh_pp,
  sharpeRatio: dto.sharpe_ratio,
  maxDrawdownPct: dto.max_drawdown_pct,
  nTrades: dto.n_trades,
  exposurePct: dto.exposure_pct,
  isSharpeRatio: dto.is_sharpe_ratio ?? null,
})

const toBootstrapCI = (dto: BootstrapCIDto): BootstrapCI => ({
  returnPctLow: dto.return_pct_low,
  returnPctHigh: dto.return_pct_high,
  sharpeLow: dto.sharpe_low,
  sharpeHigh: dto.sharpe_high,
  blockLength: dto.block_length,
  nResamples: dto.n_resamples,
})

export const toPeriodStabilityReport = (dto: PeriodStabilityReportDto): PeriodStabilityReport => ({
  validationMode: toValidationMode(dto.validation_mode),
  embargoBars: dto.embargo_bars,
  periods: (dto.periods ?? []).map(toPeriodMetrics),
  overfittingRatio: dto.overfitting_ratio ?? null,
  effectiveTrialsCount: dto.effective_trials_count,
  deflatedSharpeRatio: dto.deflated_sharpe_ratio ?? null,
  bootstrapCi95: dto.bootstrap_ci_95 ? toBootstrapCI(dto.bootstrap_ci_95) : null,
  overfitWarning: Boolean(dto.overfit_warning),
})

export const toRunBenchmarks = (dto: RunBenchmarksDto): RunBenchmarks => ({
  runId: dto.run_id,
  dataIntegrity: dto.data_integrity ? toDataIntegrityReport(dto.data_integrity) : null,
  benchmarkSuite: dto.benchmark_suite ? toBenchmarkSuite(dto.benchmark_suite) : null,
  periodStability: dto.period_stability ? toPeriodStabilityReport(dto.period_stability) : null,
})

const toCostSensitivityPoint = (dto: CostSensitivityPointDto): CostSensitivityPoint => ({
  multiplier: dto.multiplier,
  effectiveCommissionBps: dto.effective_commission_bps,
  effectiveSpreadPips: dto.effective_spread_pips,
  returnPct: dto.return_pct,
  netPnlUsd: dto.net_pnl_usd,
  sharpeRatio: dto.sharpe_ratio,
  nTrades: dto.n_trades,
  costDragPp: dto.cost_drag_pp,
})

export const toCostSensitivityReport = (dto: CostSensitivityReportDto): CostSensitivityReport => ({
  points: (dto.points ?? []).map(toCostSensitivityPoint),
  costDragPpAt1x: dto.cost_drag_pp_at_1x,
  breakevenFrictionMultiplier: dto.breakeven_friction_multiplier ?? null,
})

export const toRunCostSensitivity = (dto: RunCostSensitivityDto): RunCostSensitivity => ({
  runId: dto.run_id,
  costSensitivity: dto.cost_sensitivity ? toCostSensitivityReport(dto.cost_sensitivity) : null,
})

export const toTradeChartContext = (dto: TradeChartContextDto): TradeChartContext => ({
  trade: {
    tradeNumber: dto.trade.trade_number,
    symbol: dto.trade.symbol,
    side: dto.trade.side,
    volumeLots: dto.trade.volume_lots,
    entryTime: dto.trade.entry_time,
    exitTime: dto.trade.exit_time,
    entryPrice: dto.trade.entry_price,
    exitPrice: dto.trade.exit_price,
    slPrice: dto.trade.sl_price ?? null,
    initialSl: dto.trade.initial_sl ?? null,
    finalSl: dto.trade.final_sl ?? null,
    tpPrice: dto.trade.tp_price ?? null,
    beTriggeredAt: dto.trade.be_triggered_at ?? null,
    initialRiskUsd: dto.trade.initial_risk_usd ?? null,
    rMultiple: dto.trade.r_multiple ?? null,
    grossPnl: dto.trade.gross_pnl,
    commission: dto.trade.commission,
    swapUsd: dto.trade.swap_usd ?? 0,
    netPnl: dto.trade.net_pnl,
    exitReason: dto.trade.exit_reason,
    intraBarAmbiguous: Boolean(dto.trade.intra_bar_ambiguous),
  },
  bars: (dto.bars ?? []).map((b) => ({
    time: b.time,
    open: b.open,
    high: b.high,
    low: b.low,
    close: b.close,
    volume: b.volume,
  })),
  entryBarIndex: dto.entry_bar_index,
  exitBarIndex: dto.exit_bar_index,
  windowTruncated: Boolean(dto.window_truncated),
  anchorGapBars: dto.anchor_gap_bars ?? 0,
})

const base = '/backtester'
const enc = (id: string) => encodeURIComponent(id)
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/

const formatRunDate = (value: string | null | undefined, boundary: 'start' | 'end'): string | null => {
  const trimmed = value?.trim()
  if (!trimmed) return null
  if (DATE_ONLY_RE.test(trimmed)) {
    return boundary === 'start' ? `${trimmed}T00:00:00Z` : `${trimmed}T23:59:59Z`
  }
  return trimmed
}

export const backtesterApi = {
  async importCandlesCsv(
    symbol: string,
    timeframe: string,
    csvContent: string,
  ): Promise<{ symbol: string; timeframe: string; candlesImported: number }> {
    const data = await useApiClient().post<{ symbol: string; timeframe: string; candles_imported: number }>(
      `${base}/candles/import`,
      { symbol, timeframe, csv_content: csvContent },
    )
    return { symbol: data.symbol, timeframe: data.timeframe, candlesImported: data.candles_imported }
  },

  async listCandleSymbols(): Promise<CandleSymbolInfo[]> {
    const data = await useApiClient().get<{ items: CandleSymbolDto[]; pagination: PaginationDto }>(
      `${base}/candles/symbols`,
    )
    return data.items.map((c) => ({
      symbol: c.symbol,
      timeframe: c.timeframe,
      count: c.count,
      firstTime: c.first_time ?? null,
      lastTime: c.last_time ?? null,
    }))
  },

  async syncCandles(payload: {
    symbol: string
    timeframe: string
    startDate?: string | null
    endDate?: string | null
    accountRef?: string | null
  }): Promise<CandleSyncJob> {
    const startDate = formatRunDate(payload.startDate, 'start')
    const endDate = formatRunDate(payload.endDate, 'end')
    const body: Record<string, unknown> = {
      symbol: payload.symbol,
      timeframe: payload.timeframe,
    }
    if (startDate) body.start_date = startDate
    if (endDate) body.end_date = endDate
    if (payload.accountRef?.trim()) body.account_ref = payload.accountRef.trim()

    const data = await useApiClient().post<CandleSyncResponseDto>(`${base}/candles/sync`, body)
    return toCandleSyncJob(unwrapCandleSyncDto(data))
  },

  async getCandleSyncStatus(commandId: string): Promise<CandleSyncJob> {
    const data = await useApiClient().get<CandleSyncResponseDto>(
      `${base}/candles/sync/${enc(commandId)}`,
    )
    return toCandleSyncJob(unwrapCandleSyncDto(data))
  },

  async createRun(payload: CreateBacktestRunInput): Promise<BacktestRunDetail> {
    const startDate = formatRunDate(payload.startDate, 'start')
    const endDate = formatRunDate(payload.endDate, 'end')
    const body: Record<string, unknown> = {
      strategy_id: payload.strategyId,
      strategy_version_id: payload.strategyVersionId ?? null,
      symbol: payload.symbol,
      timeframe: payload.timeframe,
      initial_balance: payload.initialBalance,
      spread_points: payload.spreadPoints ?? 12,
      commission_per_lot: payload.commissionPerLot ?? 7,
      slippage_points: payload.slippagePoints ?? 2,
    }
    if (startDate) body.start_date = startDate
    if (endDate) body.end_date = endDate
    if (payload.runSync !== undefined) body.run_sync = payload.runSync
    if (payload.paramsOverride) body.params_override = payload.paramsOverride
    if (payload.riskConfig) body.risk_config = toRiskConfigDto(payload.riskConfig)
    if (payload.executionGuards) body.execution_guards = toExecutionGuardsDto(payload.executionGuards)
    if (payload.validationConfig) body.validation_config = toValidationConfigDto(payload.validationConfig)
    if (payload.symbolSpec) body.symbol_spec = toSymbolSpecOverrideDto(payload.symbolSpec)

    const data = await useApiClient().post<{ run: BacktestRunDetailDto }>(`${base}/runs`, body)
    return toBacktestRunDetail(data.run)
  },

  async listRuns(page = 1, pageSize = 50, favoritesOnly = false): Promise<PageResult<BacktestRunSummary>> {
    const query: Record<string, unknown> = { page, page_size: pageSize }
    if (favoritesOnly) query.favorites_only = true
    const data = await useApiClient().get<{ items: BacktestRunSummaryDto[]; pagination: PaginationDto }>(
      `${base}/runs`,
      query,
    )
    return { items: data.items.map(toBacktestRunSummary), pagination: toPageMeta(data.pagination) }
  },

  async getRun(runId: string): Promise<BacktestRunDetail> {
    const data = await useApiClient().get<{ run: BacktestRunDetailDto }>(`${base}/runs/${enc(runId)}`)
    return toBacktestRunDetail(data.run)
  },

  async setRunFavorite(runId: string, isFavorite: boolean): Promise<BacktestRunDetail> {
    const data = await useApiClient().patch<{ run: BacktestRunDetailDto } | BacktestRunDetailDto>(
      `${base}/runs/${enc(runId)}/favorite`,
      { is_favorite: isFavorite },
    )
    const dto = 'run' in data ? data.run : data
    return toBacktestRunDetail(dto)
  },

  async listRunTrades(runId: string, page = 1, pageSize = 20): Promise<PageResult<BacktestTrade>> {
    const data = await useApiClient().get<{ items: SimulatedTradeDto[]; pagination: PaginationDto }>(
      `${base}/runs/${enc(runId)}/trades`,
      { page, page_size: pageSize },
    )
    return { items: data.items.map(toBacktestTrade), pagination: toPageMeta(data.pagination) }
  },

  async getRunBenchmarks(runId: string): Promise<RunBenchmarks> {
    const data = await useApiClient().get<RunBenchmarksDto>(`${base}/runs/${enc(runId)}/benchmarks`)
    return toRunBenchmarks(data)
  },

  async getRunCostSensitivity(runId: string): Promise<RunCostSensitivity> {
    const data = await useApiClient().get<RunCostSensitivityDto>(`${base}/runs/${enc(runId)}/cost-sensitivity`)
    return toRunCostSensitivity(data)
  },

  async getTradeChartContext(
    runId: string,
    tradeNumber: number,
    barsBefore = 60,
    barsAfter = 30,
  ): Promise<TradeChartContext> {
    const data = await useApiClient().get<TradeChartContextDto>(
      `${base}/runs/${enc(runId)}/trades/${tradeNumber}/context`,
      { bars_before: barsBefore, bars_after: barsAfter },
    )
    return toTradeChartContext(data)
  },

  async createBatch(payload: CreateBacktestBatchInput): Promise<BacktestBatchDetail> {
    const startDate = formatRunDate(payload.startDate, 'start')
    const endDate = formatRunDate(payload.endDate, 'end')
    const body: Record<string, unknown> = {
      strategy_id: payload.strategyId,
      strategy_version_id: payload.strategyVersionId ?? null,
      symbols: payload.symbols,
      timeframe: payload.timeframe,
      initial_balance: payload.initialBalance,
      spread_points: payload.spreadPoints ?? 12,
      commission_per_lot: payload.commissionPerLot ?? 7,
      slippage_points: payload.slippagePoints ?? 2,
    }
    if (startDate) body.start_date = startDate
    if (endDate) body.end_date = endDate
    if (payload.runSync !== undefined) body.run_sync = payload.runSync
    if (payload.paramsOverride) body.params_override = payload.paramsOverride
    if (payload.riskConfig) body.risk_config = toRiskConfigDto(payload.riskConfig)
    if (payload.executionGuards) body.execution_guards = toExecutionGuardsDto(payload.executionGuards)
    if (payload.validationConfig) body.validation_config = toValidationConfigDto(payload.validationConfig)
    if (payload.perSymbolSpecs && Object.keys(payload.perSymbolSpecs).length > 0) {
      const specsDto: Record<string, SymbolSpecOverrideDto> = {}
      for (const [sym, spec] of Object.entries(payload.perSymbolSpecs)) {
        specsDto[sym] = toSymbolSpecOverrideDto(spec)
      }
      body.per_symbol_specs = specsDto
    }
    const data = await useApiClient().post<{ batch: BacktestBatchDetailDto }>(`${base}/batches`, body)
    return toBacktestBatchDetail(data.batch)
  },

  async listBatches(
    page = 1,
    pageSize = 20,
    strategyId?: string | null,
    favoritesOnly = false,
  ): Promise<PageResult<BacktestBatchSummary>> {
    const query: Record<string, unknown> = { page, page_size: pageSize }
    if (strategyId) query.strategy_id = strategyId
    if (favoritesOnly) query.favorites_only = true
    const data = await useApiClient().get<{ items: BacktestBatchSummaryDto[]; pagination: PaginationDto }>(
      `${base}/batches`,
      query,
    )
    return { items: data.items.map(toBacktestBatchSummary), pagination: toPageMeta(data.pagination) }
  },

  async getBatch(batchId: string): Promise<BacktestBatchDetail> {
    const data = await useApiClient().get<{ batch: BacktestBatchDetailDto }>(`${base}/batches/${enc(batchId)}`)
    return toBacktestBatchDetail(data.batch)
  },

  async setBatchFavorite(batchId: string, isFavorite: boolean): Promise<BacktestBatchDetail> {
    const data = await useApiClient().patch<{ batch: BacktestBatchDetailDto }>(
      `${base}/batches/${enc(batchId)}/favorite`,
      { is_favorite: isFavorite },
    )
    return toBacktestBatchDetail(data.batch)
  },
}

interface BatchSymbolItemDto {
  symbol: string
  run_id: string
  asset_class: string
  spec_source: string
  status: string
  error_message: string | null
  net_profit: number | null
  return_pct: number | null
  profit_factor: number | null
  sharpe_ratio: number | null
  max_drawdown_pct: number | null
  win_rate_pct: number | null
  expectancy_r: number | null
  total_trades: number
  passed: boolean
}

interface NormalizedPointDto {
  time: string
  return_pct: number
}

interface NormalizedEquitySeriesDto {
  symbol: string
  points: NormalizedPointDto[]
}

interface BacktestBatchAggregateDto {
  total_symbols: number
  completed_symbols: number
  failed_symbols: number
  passed_symbols: number
  pass_rate_pct: number
  median_profit_factor: number | null
  mean_expectancy_r: number | null
  mean_return_pct: number | null
  worst_max_drawdown_pct: number | null
  best_symbol: string | null
  worst_symbol: string | null
  symbol_curves: NormalizedEquitySeriesDto[]
  composite_curve: NormalizedPointDto[]
}

interface BacktestBatchSummaryDto {
  id: string
  strategy_id: string
  strategy_version_id: string
  strategy_name: string
  timeframe: string
  symbols: string[]
  initial_balance: number
  status: string
  total_symbols: number
  completed_symbols: number
  failed_symbols: number
  passed_symbols: number
  pass_rate_pct: number
  mean_return_pct: number | null
  median_profit_factor: number | null
  best_symbol: string | null
  is_favorite: boolean
  created_at: string
  started_at: string | null
  completed_at: string | null
  start_date: string | null
  end_date: string | null
}

interface BacktestBatchDetailDto extends BacktestBatchSummaryDto {
  items: BatchSymbolItemDto[]
  aggregate: BacktestBatchAggregateDto | null
  error_message: string | null
}

const toBatchSymbolItem = (d: BatchSymbolItemDto): BatchSymbolItem => ({
  symbol: d.symbol,
  runId: d.run_id,
  assetClass: (d.asset_class || 'forex') as AssetClass,
  specSource: (d.spec_source === 'override' ? 'override' : 'default') as SpecSource,
  status: d.status,
  errorMessage: d.error_message ?? null,
  netProfit: d.net_profit ?? null,
  returnPct: d.return_pct ?? null,
  profitFactor: d.profit_factor ?? null,
  sharpeRatio: d.sharpe_ratio ?? null,
  maxDrawdownPct: d.max_drawdown_pct ?? null,
  winRatePct: d.win_rate_pct ?? null,
  expectancyR: d.expectancy_r ?? null,
  totalTrades: d.total_trades ?? 0,
  passed: Boolean(d.passed),
})

const toBatchAggregate = (d: BacktestBatchAggregateDto): BacktestBatchAggregate => ({
  totalSymbols: d.total_symbols,
  completedSymbols: d.completed_symbols,
  failedSymbols: d.failed_symbols,
  passedSymbols: d.passed_symbols,
  passRatePct: d.pass_rate_pct,
  medianProfitFactor: d.median_profit_factor ?? null,
  meanExpectancyR: d.mean_expectancy_r ?? null,
  meanReturnPct: d.mean_return_pct ?? null,
  worstMaxDrawdownPct: d.worst_max_drawdown_pct ?? null,
  bestSymbol: d.best_symbol ?? null,
  worstSymbol: d.worst_symbol ?? null,
  symbolCurves: (d.symbol_curves ?? []).map(
    (s): NormalizedEquitySeries => ({
      symbol: s.symbol,
      points: (s.points ?? []).map((p) => ({ time: p.time, returnPct: p.return_pct })),
    }),
  ),
  compositeCurve: (d.composite_curve ?? []).map((p) => ({ time: p.time, returnPct: p.return_pct })),
})

const toBacktestBatchSummary = (d: BacktestBatchSummaryDto): BacktestBatchSummary => ({
  id: d.id,
  strategyId: d.strategy_id,
  strategyVersionId: d.strategy_version_id,
  strategyName: d.strategy_name ?? '',
  timeframe: d.timeframe,
  symbols: d.symbols ?? [],
  initialBalance: d.initial_balance,
  status: d.status as BatchStatus,
  totalSymbols: d.total_symbols,
  completedSymbols: d.completed_symbols,
  failedSymbols: d.failed_symbols,
  passedSymbols: d.passed_symbols,
  passRatePct: d.pass_rate_pct,
  meanReturnPct: d.mean_return_pct ?? null,
  medianProfitFactor: d.median_profit_factor ?? null,
  bestSymbol: d.best_symbol ?? null,
  isFavorite: Boolean(d.is_favorite),
  createdAt: d.created_at,
  startedAt: d.started_at ?? null,
  completedAt: d.completed_at ?? null,
  startDate: d.start_date ?? null,
  endDate: d.end_date ?? null,
})

const toBacktestBatchDetail = (d: BacktestBatchDetailDto): BacktestBatchDetail => ({
  ...toBacktestBatchSummary(d),
  items: (d.items ?? []).map(toBatchSymbolItem),
  aggregate: d.aggregate ? toBatchAggregate(d.aggregate) : null,
  errorMessage: d.error_message ?? null,
})
