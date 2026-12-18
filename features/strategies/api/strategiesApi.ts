import { useApiClient } from '~/composables/useApiClient'
import type {
  ExecutionGuards,
  MarketRegime,
  PageMeta,
  PageResult,
  RiskConfig,
  SizingMode,
  SlMode,
  StrategyKind,
  StrategyParamSpec,
  StrategyTemplate,
  StrategyVersion,
  TpMode,
  TrailMode,
  UserStrategy,
} from '../types'
import { toStrategyDefinition, type StrategyDefinitionDto } from './dslMappers'

interface PaginationDto {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface RiskConfigDto {
  sl_mode: string
  sl_atr_mult: number | null
  sl_pips: number | null
  tp_mode: string
  target_rr: number | null
  tp_atr_mult: number | null
  tp_pips: number | null
  sizing_mode: string
  fixed_lots: number | null
  risk_pct: number | null
  risk_usd: number | null
  be_trigger_r: number | null
  be_offset_pips: number
  trail_mode: string
  trail_atr_mult: number | null
  trail_r_mult: number | null
}

export interface ExecutionGuardsDto {
  session_start_utc: number | null
  session_end_utc: number | null
  max_spread_pips: number | null
  max_spread_to_sl_ratio: number
}

interface TemplateDto {
  key: string
  name: string
  description: string
  default_params: Record<string, number>
  param_schema: Record<string, { type: string; min: number; max: number }>
  supported_timeframes: string[]
  market_regime?: string | null
  recommended_risk_config?: RiskConfigDto | null
}

export interface StrategyDto {
  id: string
  name: string
  kind?: string
  template_key: string | null
  blueprint_key?: string | null
  description: string | null
  active_version: number
  active_version_id?: string | null
  created_at: string
  updated_at: string
}

export interface VersionDto {
  id: string
  strategy_id: string
  version_number: number
  template_key: string | null
  params: Record<string, number>
  causality_mode: string
  notes: string | null
  definition?: StrategyDefinitionDto | null
  definition_sha256?: string | null
  warmup_bars?: number
  last_rigor_run_id?: string | null
  risk_config?: RiskConfigDto | null
  execution_guards?: ExecutionGuardsDto | null
  created_at: string
}

export const toPageMeta = (dto: PaginationDto): PageMeta => ({
  page: dto.page,
  pageSize: dto.page_size,
  totalItems: dto.total_items,
  totalPages: dto.total_pages,
  hasNext: dto.has_next,
  hasPrev: dto.has_prev,
})

const toSlMode = (val: string | null | undefined): SlMode =>
  val === 'pips' ? 'pips' : 'atr_multiple'

const toTpMode = (val: string | null | undefined): TpMode => {
  if (val === 'atr_multiple' || val === 'pips') return val
  return 'rr_multiple'
}

const toSizingMode = (val: string | null | undefined): SizingMode => {
  if (val === 'risk_pct_equity' || val === 'risk_usd_fixed') return val
  return 'fixed_lots'
}

const toTrailMode = (val: string | null | undefined): TrailMode => {
  if (val === 'atr' || val === 'r_multiple') return val
  return 'none'
}

const toMarketRegime = (val: string | null | undefined): MarketRegime => {
  if (val === 'range' || val === 'session_breakout') return val
  return 'trend'
}

export const toRiskConfig = (dto: RiskConfigDto): RiskConfig => ({
  slMode: toSlMode(dto.sl_mode),
  slAtrMult: dto.sl_atr_mult ?? null,
  slPips: dto.sl_pips ?? null,
  tpMode: toTpMode(dto.tp_mode),
  targetRr: dto.target_rr ?? null,
  tpAtrMult: dto.tp_atr_mult ?? null,
  tpPips: dto.tp_pips ?? null,
  sizingMode: toSizingMode(dto.sizing_mode),
  fixedLots: dto.fixed_lots ?? null,
  riskPct: dto.risk_pct ?? null,
  riskUsd: dto.risk_usd ?? null,
  beTriggerR: dto.be_trigger_r ?? null,
  beOffsetPips: dto.be_offset_pips ?? 0,
  trailMode: toTrailMode(dto.trail_mode),
  trailAtrMult: dto.trail_atr_mult ?? null,
  trailRMult: dto.trail_r_mult ?? null,
})

export const toRiskConfigDto = (cfg: RiskConfig): RiskConfigDto => ({
  sl_mode: cfg.slMode,
  sl_atr_mult: cfg.slAtrMult,
  sl_pips: cfg.slPips,
  tp_mode: cfg.tpMode,
  target_rr: cfg.targetRr,
  tp_atr_mult: cfg.tpAtrMult,
  tp_pips: cfg.tpPips,
  sizing_mode: cfg.sizingMode,
  fixed_lots: cfg.fixedLots,
  risk_pct: cfg.riskPct,
  risk_usd: cfg.riskUsd,
  be_trigger_r: cfg.beTriggerR,
  be_offset_pips: cfg.beOffsetPips,
  trail_mode: cfg.trailMode,
  trail_atr_mult: cfg.trailAtrMult,
  trail_r_mult: cfg.trailRMult,
})

export const toExecutionGuards = (dto: ExecutionGuardsDto): ExecutionGuards => ({
  sessionStartUtc: dto.session_start_utc ?? null,
  sessionEndUtc: dto.session_end_utc ?? null,
  maxSpreadPips: dto.max_spread_pips ?? null,
  maxSpreadToSlRatio: dto.max_spread_to_sl_ratio ?? 0.15,
})

export const toExecutionGuardsDto = (g: ExecutionGuards): ExecutionGuardsDto => ({
  session_start_utc: g.sessionStartUtc,
  session_end_utc: g.sessionEndUtc,
  max_spread_pips: g.maxSpreadPips,
  max_spread_to_sl_ratio: g.maxSpreadToSlRatio,
})

export const toStrategyTemplate = (dto: TemplateDto): StrategyTemplate => {
  const schema: Record<string, StrategyParamSpec> = {}
  for (const [k, v] of Object.entries(dto.param_schema ?? {})) {
    schema[k] = { type: v.type === 'int' ? 'int' : 'float', min: v.min, max: v.max }
  }
  return {
    key: dto.key,
    name: dto.name,
    description: dto.description,
    defaultParams: { ...dto.default_params },
    paramSchema: schema,
    supportedTimeframes: [...dto.supported_timeframes],
    marketRegime: toMarketRegime(dto.market_regime),
    recommendedRiskConfig: dto.recommended_risk_config ? toRiskConfig(dto.recommended_risk_config) : null,
  }
}

const toStrategyKind = (val: string | null | undefined, templateKey: string | null): StrategyKind => {
  if (val === 'custom_dsl') return 'custom_dsl'
  if (val === 'template') return 'template'
  return templateKey ? 'template' : 'custom_dsl'
}

export const toStrategy = (dto: StrategyDto): UserStrategy => ({
  id: dto.id,
  name: dto.name,
  kind: toStrategyKind(dto.kind, dto.template_key),
  templateKey: dto.template_key ?? null,
  blueprintKey: dto.blueprint_key ?? null,
  description: dto.description ?? null,
  activeVersion: dto.active_version,
  activeVersionId: dto.active_version_id ?? null,
  createdAt: dto.created_at,
  updatedAt: dto.updated_at,
})

export const toStrategyVersion = (dto: VersionDto): StrategyVersion => ({
  id: dto.id,
  strategyId: dto.strategy_id,
  versionNumber: dto.version_number,
  templateKey: dto.template_key ?? null,
  params: { ...(dto.params ?? {}) },
  causalityMode: dto.causality_mode,
  notes: dto.notes ?? null,
  definition: dto.definition ? toStrategyDefinition(dto.definition) : null,
  definitionSha256: dto.definition_sha256 ?? null,
  warmupBars: dto.warmup_bars,
  lastRigorRunId: dto.last_rigor_run_id ?? null,
  riskConfig: dto.risk_config ? toRiskConfig(dto.risk_config) : null,
  executionGuards: dto.execution_guards ? toExecutionGuards(dto.execution_guards) : null,
  createdAt: dto.created_at,
})

const base = '/strategies'
const enc = (id: string) => encodeURIComponent(id)

export const strategiesApi = {
  async listCatalog(): Promise<StrategyTemplate[]> {
    const data = await useApiClient().get<{ items: TemplateDto[] }>(`${base}/catalog`)
    return data.items.map(toStrategyTemplate)
  },

  async listStrategies(page = 1, pageSize = 50): Promise<PageResult<UserStrategy>> {
    const data = await useApiClient().get<{ items: StrategyDto[]; pagination: PaginationDto }>(base, {
      page,
      page_size: pageSize,
    })
    return { items: data.items.map(toStrategy), pagination: toPageMeta(data.pagination) }
  },

  async createStrategy(payload: {
    name: string
    templateKey: string
    params: Record<string, number>
    description?: string | null
    notes?: string | null
    riskConfig?: RiskConfig | null
    executionGuards?: ExecutionGuards | null
  }): Promise<{ strategy: UserStrategy; version: StrategyVersion }> {
    const body: Record<string, unknown> = {
      name: payload.name,
      template_key: payload.templateKey,
      params: payload.params,
      description: payload.description ?? null,
      notes: payload.notes ?? null,
    }
    if (payload.riskConfig !== undefined) {
      body.risk_config = payload.riskConfig ? toRiskConfigDto(payload.riskConfig) : null
    }
    if (payload.executionGuards !== undefined) {
      body.execution_guards = payload.executionGuards ? toExecutionGuardsDto(payload.executionGuards) : null
    }
    const data = await useApiClient().post<{ strategy: StrategyDto; version: VersionDto }>(base, body)
    return { strategy: toStrategy(data.strategy), version: toStrategyVersion(data.version) }
  },

  async getStrategy(id: string): Promise<{ strategy: UserStrategy; versions: StrategyVersion[] }> {
    const data = await useApiClient().get<{ strategy: StrategyDto; versions: VersionDto[] }>(`${base}/${enc(id)}`)
    return { strategy: toStrategy(data.strategy), versions: data.versions.map(toStrategyVersion) }
  },

  async addVersion(
    strategyId: string,
    params: Record<string, number>,
    notes?: string | null,
    options?: {
      riskConfig?: RiskConfig | null
      executionGuards?: ExecutionGuards | null
    },
  ): Promise<StrategyVersion> {
    const body: Record<string, unknown> = { params, notes: notes ?? null }
    if (options?.riskConfig !== undefined) {
      body.risk_config = options.riskConfig ? toRiskConfigDto(options.riskConfig) : null
    }
    if (options?.executionGuards !== undefined) {
      body.execution_guards = options.executionGuards ? toExecutionGuardsDto(options.executionGuards) : null
    }
    const data = await useApiClient().post<{ version: VersionDto }>(
      `${base}/${enc(strategyId)}/versions`,
      body,
    )
    return toStrategyVersion(data.version)
  },
}
