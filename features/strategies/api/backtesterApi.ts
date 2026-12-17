import { useApiClient } from '~/composables/useApiClient'
import type {
  BacktestEquityPoint,
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  CandleSymbolInfo,
  CandleSyncJob,
  PageResult,
  RiskMetrics,
} from '../types'
import { toPageMeta } from './strategiesApi'

interface PaginationDto {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

interface RiskMetricsDto {
  total_trades: number
  winning_trades: number
  losing_trades: number
  win_rate_pct: number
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
  template_key: string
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
  created_at: string
  started_at: string | null
  completed_at: string | null
  updated_at: string
}

interface BacktestRunDetailDto extends BacktestRunSummaryDto {
  params: Record<string, number>
  equity_curve: EquityPointDto[]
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
  templateKey: dto.template_key,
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
  createdAt: dto.created_at,
  startedAt: dto.started_at ?? null,
  completedAt: dto.completed_at ?? null,
  updatedAt: dto.updated_at,
})

export const toBacktestRunDetail = (dto: BacktestRunDetailDto): BacktestRunDetail => ({
  ...toBacktestRunSummary(dto),
  params: { ...(dto.params ?? {}) },
  equityCurve: (dto.equity_curve ?? []).map(toEquityPoint),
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

  async createRun(payload: {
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
  }): Promise<BacktestRunDetail> {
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

    const data = await useApiClient().post<{ run: BacktestRunDetailDto }>(`${base}/runs`, body)
    return toBacktestRunDetail(data.run)
  },

  async listRuns(page = 1, pageSize = 50): Promise<PageResult<BacktestRunSummary>> {
    const data = await useApiClient().get<{ items: BacktestRunSummaryDto[]; pagination: PaginationDto }>(
      `${base}/runs`,
      { page, page_size: pageSize },
    )
    return { items: data.items.map(toBacktestRunSummary), pagination: toPageMeta(data.pagination) }
  },

  async getRun(runId: string): Promise<BacktestRunDetail> {
    const data = await useApiClient().get<{ run: BacktestRunDetailDto }>(`${base}/runs/${enc(runId)}`)
    return toBacktestRunDetail(data.run)
  },

  async listRunTrades(runId: string, page = 1, pageSize = 100): Promise<PageResult<BacktestTrade>> {
    const data = await useApiClient().get<{ items: SimulatedTradeDto[]; pagination: PaginationDto }>(
      `${base}/runs/${enc(runId)}/trades`,
      { page, page_size: pageSize },
    )
    return { items: data.items.map(toBacktestTrade), pagination: toPageMeta(data.pagination) }
  },
}
