import { useApiClient } from '~/composables/useApiClient'
import type {
  PageMeta,
  PageResult,
  StrategyParamSpec,
  StrategyTemplate,
  StrategyVersion,
  UserStrategy,
} from '../types'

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
}

interface StrategyDto {
  id: string
  name: string
  template_key: string
  description: string | null
  active_version: number
  created_at: string
  updated_at: string
}

interface VersionDto {
  id: string
  strategy_id: string
  version_number: number
  template_key: string
  params: Record<string, number>
  causality_mode: string
  notes: string | null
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
  }
}

export const toStrategy = (dto: StrategyDto): UserStrategy => ({
  id: dto.id,
  name: dto.name,
  templateKey: dto.template_key,
  description: dto.description ?? null,
  activeVersion: dto.active_version,
  createdAt: dto.created_at,
  updatedAt: dto.updated_at,
})

export const toStrategyVersion = (dto: VersionDto): StrategyVersion => ({
  id: dto.id,
  strategyId: dto.strategy_id,
  versionNumber: dto.version_number,
  templateKey: dto.template_key,
  params: { ...dto.params },
  causalityMode: dto.causality_mode,
  notes: dto.notes ?? null,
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
  }): Promise<{ strategy: UserStrategy; version: StrategyVersion }> {
    const data = await useApiClient().post<{ strategy: StrategyDto; version: VersionDto }>(base, {
      name: payload.name,
      template_key: payload.templateKey,
      params: payload.params,
      description: payload.description ?? null,
      notes: payload.notes ?? null,
    })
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
  ): Promise<StrategyVersion> {
    const data = await useApiClient().post<{ version: VersionDto }>(
      `${base}/${enc(strategyId)}/versions`,
      { params, notes: notes ?? null },
    )
    return toStrategyVersion(data.version)
  },
}
