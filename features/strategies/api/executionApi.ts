import { useApiClient } from '~/composables/useApiClient'
import type {
  BookMismatch,
  BrokerCapabilities,
  ClampEvent,
  Deployment,
  ExecutionEvent,
  KillSwitchStatus,
  PageResult,
  PromoteLiveInput,
  StepResult,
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

interface DeploymentDto {
  id: string
  name: string
  strategy_id: string
  strategy_version_id: string
  strategy_kind?: string
  template_key: string | null
  definition_sha256?: string | null
  symbol: string
  timeframe: string
  account_ref: string
  mode: string
  status: string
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
  last_error: string | null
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

export const toDeployment = (dto: DeploymentDto): Deployment => ({
  id: dto.id,
  name: dto.name,
  strategyId: dto.strategy_id,
  strategyVersionId: dto.strategy_version_id,
  strategyKind: dto.strategy_kind === 'custom_dsl' ? 'custom_dsl' : dto.strategy_kind === 'template' ? 'template' : undefined,
  templateKey: dto.template_key ?? null,
  definitionSha256: dto.definition_sha256 ?? null,
  symbol: dto.symbol,
  timeframe: dto.timeframe,
  accountRef: dto.account_ref,
  mode: dto.mode === 'live' ? 'live' : 'paper',
  status: dto.status,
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
  lastError: dto.last_error ?? null,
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

  async createDeployment(payload: {
    name: string
    strategyId: string
    strategyVersionId?: string | null
    symbol: string
    timeframe: string
    accountRef: string
    minPaperTrades?: number
  }): Promise<Deployment> {
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(`${base}/deployments`, {
      name: payload.name,
      strategy_id: payload.strategyId,
      strategy_version_id: payload.strategyVersionId ?? null,
      symbol: payload.symbol,
      timeframe: payload.timeframe,
      account_ref: payload.accountRef,
      min_paper_trades: payload.minPaperTrades ?? 10,
    })
    return toDeployment(data.deployment)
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

  async promoteLive(deploymentId: string, mandate: PromoteLiveInput): Promise<Deployment> {
    const data = await useApiClient().post<{ deployment: DeploymentDto }>(
      `${base}/deployments/${enc(deploymentId)}/promote-live`,
      {
        expected_trade_mode: mandate.expectedTradeMode,
        max_daily_loss_usd: mandate.maxDailyLossUsd,
        max_position_lots: mandate.maxPositionLots,
        max_open_positions: mandate.maxOpenPositions,
        allowed_symbols: mandate.allowedSymbols,
        expires_at: mandate.expiresAt,
        consent_phrase: mandate.consentPhrase,
      },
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
