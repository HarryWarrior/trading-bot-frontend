import { useApiClient } from '~/composables/useApiClient'
import type {
  ExecutionGuards,
  MarketRegime,
  PageMeta,
  PageResult,
  RiskConfig,
  StrategyKind,
  StrategyParamSpec,
  StrategyTemplate,
  StrategyVersion,
  UserStrategy,
} from '../types'
import {
  toExecutionGuards,
  toExecutionGuardsDto,
  toRiskConfig,
  toRiskConfigDto,
  toStrategyDefinition,
  type ExecutionGuardsDto,
  type RiskConfigDto,
  type StrategyDefinitionDto,
} from './dslMappers'

export {
  toExecutionGuards,
  toExecutionGuardsDto,
  toRiskConfig,
  toRiskConfigDto,
  type ExecutionGuardsDto,
  type RiskConfigDto,
}

interface PaginationDto {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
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
  is_favorite?: boolean
  is_locked?: boolean
  locked_at?: string | null
  locked_reason?: string | null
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

const toMarketRegime = (val: string | null | undefined): MarketRegime => {
  if (val === 'range' || val === 'session_breakout') return val
  return 'trend'
}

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
  isFavorite: Boolean(dto.is_favorite),
  isLocked: Boolean(dto.is_locked),
  lockedAt: dto.locked_at ?? null,
  lockedReason: dto.locked_reason ?? null,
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

  async listStrategies(
    page = 1,
    pageSize = 50,
    options?: { favoritesOnly?: boolean; lockedOnly?: boolean },
  ): Promise<PageResult<UserStrategy>> {
    const query: Record<string, unknown> = {
      page,
      page_size: pageSize,
    }
    if (options?.favoritesOnly) query.favorites_only = true
    if (options?.lockedOnly) query.locked_only = true
    const data = await useApiClient().get<{ items: StrategyDto[]; pagination: PaginationDto }>(base, query)
    return { items: data.items.map(toStrategy), pagination: toPageMeta(data.pagination) }
  },

  async setStrategyFavorite(strategyId: string, isFavorite: boolean): Promise<UserStrategy> {
    const data = await useApiClient().patch<StrategyDto>(
      `${base}/${enc(strategyId)}/favorite`,
      { is_favorite: isFavorite },
    )
    return toStrategy(data)
  },

  async setStrategyLock(
    strategyId: string,
    isLocked: boolean,
    reason?: string | null,
  ): Promise<UserStrategy> {
    const body: Record<string, unknown> = { is_locked: isLocked }
    if (reason !== undefined) body.reason = reason
    const data = await useApiClient().patch<StrategyDto>(
      `${base}/${enc(strategyId)}/lock`,
      body,
    )
    return toStrategy(data)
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
