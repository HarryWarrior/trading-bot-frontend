import { useApiClient } from '~/composables/useApiClient'
import type {
  BuilderIndicatorParamSchema,
  BuilderIndicatorSpec,
  BuilderLimits,
  BuilderOperatorSpec,
  ConditionOp,
  DslValidationIssue,
  ExecutionGuards,
  PromotionGateCheck,
  PromotionReadiness,
  RiskConfig,
  StarterBlueprint,
  StrategyBuilderCatalog,
  StrategyConfigExport,
  StrategyDefinition,
  StrategyDslValidation,
  StrategyVersion,
  UserStrategy,
} from '../types'
import {
  buildPortableStrategyExportPayload,
  parseImportedStrategyConfigJson,
  parsePortableStrategyBundleJson,
  serializeStrategyConfigExport,
  toConditionNode,
  toConditionNodeDto,
  toDslTimeframe,
  toIndicatorSpec,
  toIndicatorSpecDto,
  toIndicatorType,
  toOperand,
  toOperandDto,
  toStrategyConfigExport,
  toStrategyDefinition,
  toStrategyDefinitionDto,
  type StrategyConfigExportDto,
  type StrategyDefinitionDto,
} from './dslMappers'
import {
  toExecutionGuards,
  toExecutionGuardsDto,
  toRiskConfig,
  toRiskConfigDto,
  toStrategy,
  toStrategyVersion,
  type ExecutionGuardsDto,
  type RiskConfigDto,
  type StrategyDto,
  type VersionDto,
} from './strategiesApi'

export {
  buildPortableStrategyExportPayload,
  parseImportedStrategyConfigJson,
  parsePortableStrategyBundleJson,
  serializeStrategyConfigExport,
  toConditionNode,
  toConditionNodeDto,
  toIndicatorSpec,
  toIndicatorSpecDto,
  toOperand,
  toOperandDto,
  toStrategyConfigExport,
  toStrategyDefinition,
  toStrategyDefinitionDto,
}

interface BuilderIndicatorParamSchemaDto {
  type?: string
  min?: number
  max?: number
  default?: string | number
  options?: string[]
  values?: string[]
}

interface BuilderIndicatorSpecDto {
  type: string
  label: string
  help_topic_id: string
  params_schema?: Record<string, BuilderIndicatorParamSchemaDto>
  outputs?: string[]
  warmup_formula_desc?: string
}

interface BuilderOperatorSpecDto {
  op: string
  label: string
  category?: string
  help_topic_id: string
  arity?: string | number
}

interface BuilderLimitsDto {
  max_indicators?: number
  max_ast_depth?: number
  max_ast_nodes?: number
  max_lookback_offset?: number
}

interface StarterBlueprintDto {
  key: string
  name: string
  description: string
  market_regime?: string
  recommended_symbols?: string[]
  recommended_timeframe?: string
  rationale?: string
  definition: StrategyDefinitionDto
  risk_config?: RiskConfigDto | null
  execution_guards?: ExecutionGuardsDto | null
}

interface BuilderCatalogDto {
  indicators?: BuilderIndicatorSpecDto[]
  operators?: BuilderOperatorSpecDto[]
  timeframes?: string[]
  limits?: BuilderLimitsDto
  blueprints?: StarterBlueprintDto[]
}

interface DslValidationIssueDto {
  path: string
  code: string
  message: string
}

interface ValidateDslOutDto {
  valid: boolean
  warmup_bars: number
  definition_sha256?: string | null
  node_count: number
  ast_depth: number
  warnings?: string[]
  errors?: DslValidationIssueDto[]
  rule_summary_en?: string
  rule_summary_es?: string
}

interface PromotionGateCheckDto {
  key: string
  label: string
  passed: boolean
  detail: string
}

interface PromotionReadinessOutDto {
  strategy_id: string
  version_id: string
  definition_sha256?: string | null
  matched_run_id?: string | null
  paper_ready: boolean
  live_ready: boolean
  checks?: PromotionGateCheckDto[]
  blocking_reasons?: string[]
}

const VALID_OPS = new Set<string>([
  'AND',
  'OR',
  'NOT',
  'GT',
  'LT',
  'CROSSES_ABOVE',
  'CROSSES_BELOW',
  'BETWEEN',
  'IN_SESSION_UTC',
  'PRICE_RELATION',
])

const toConditionOp = (val: string | null | undefined): ConditionOp =>
  val && VALID_OPS.has(val) ? (val as ConditionOp) : 'GT'

const toOperatorCategory = (val: string | null | undefined): BuilderOperatorSpec['category'] => {
  if (val === 'logical' || val === 'temporal') return val
  return 'comparison'
}

export const toBuilderIndicatorSpec = (dto: BuilderIndicatorSpecDto): BuilderIndicatorSpec => {
  const paramsSchema: Record<string, BuilderIndicatorParamSchema> = {}
  for (const [key, field] of Object.entries(dto.params_schema ?? {})) {
    paramsSchema[key] = {
      type: field.type ?? 'int',
      min: field.min,
      max: field.max,
      default: field.default,
      options: field.options ? [...field.options] : field.values ? [...field.values] : undefined,
    }
  }
  return {
    type: toIndicatorType(dto.type),
    label: dto.label,
    helpTopicId: dto.help_topic_id,
    paramsSchema,
    outputs: [...(dto.outputs ?? ['value'])],
    warmupFormulaDesc: dto.warmup_formula_desc ?? '',
  }
}

export const toBuilderOperatorSpec = (dto: BuilderOperatorSpecDto): BuilderOperatorSpec => ({
  op: toConditionOp(dto.op),
  label: dto.label,
  category: toOperatorCategory(dto.category),
  helpTopicId: dto.help_topic_id,
  arity: dto.arity !== undefined && dto.arity !== null ? String(dto.arity) : '',
})

export const toBuilderLimits = (dto?: BuilderLimitsDto | null): BuilderLimits => ({
  maxIndicators: dto?.max_indicators ?? 12,
  maxAstDepth: dto?.max_ast_depth ?? 6,
  maxAstNodes: dto?.max_ast_nodes ?? 64,
  maxLookbackOffset: dto?.max_lookback_offset ?? 50,
})

export const toStarterBlueprint = (dto: StarterBlueprintDto): StarterBlueprint => ({
  key: dto.key,
  name: dto.name,
  description: dto.description,
  marketRegime: dto.market_regime ?? 'trend',
  recommendedSymbols: [...(dto.recommended_symbols ?? ['EURUSD'])],
  recommendedTimeframe: toDslTimeframe(dto.recommended_timeframe),
  rationale: dto.rationale ?? '',
  definition: toStrategyDefinition(dto.definition),
  riskConfig: dto.risk_config ? toRiskConfig(dto.risk_config) : null,
  executionGuards: dto.execution_guards ? toExecutionGuards(dto.execution_guards) : null,
})

export const toBuilderCatalog = (dto: BuilderCatalogDto): StrategyBuilderCatalog => ({
  indicators: (dto.indicators ?? []).map(toBuilderIndicatorSpec),
  operators: (dto.operators ?? []).map(toBuilderOperatorSpec),
  timeframes: (dto.timeframes ?? ['M5', 'M15', 'M30', 'H1', 'H4', 'D1']).map(toDslTimeframe),
  limits: toBuilderLimits(dto.limits),
  blueprints: (dto.blueprints ?? []).map(toStarterBlueprint),
})

export const toDslValidation = (dto: ValidateDslOutDto): StrategyDslValidation => ({
  valid: Boolean(dto.valid),
  warmupBars: Number(dto.warmup_bars) || 0,
  definitionSha256: dto.definition_sha256 ?? null,
  nodeCount: Number(dto.node_count) || 0,
  astDepth: Number(dto.ast_depth) || 0,
  warnings: [...(dto.warnings ?? [])],
  errors: (dto.errors ?? []).map((e): DslValidationIssue => ({
    path: e.path,
    code: e.code,
    message: e.message,
  })),
  ruleSummaryEn: dto.rule_summary_en ?? '',
  ruleSummaryEs: dto.rule_summary_es ?? '',
})

export const toPromotionReadiness = (dto: PromotionReadinessOutDto): PromotionReadiness => ({
  strategyId: dto.strategy_id,
  versionId: dto.version_id,
  definitionSha256: dto.definition_sha256 ?? null,
  matchedRunId: dto.matched_run_id ?? null,
  paperReady: Boolean(dto.paper_ready),
  liveReady: Boolean(dto.live_ready),
  checks: (dto.checks ?? []).map((c): PromotionGateCheck => ({
    key: c.key,
    label: c.label,
    passed: Boolean(c.passed),
    detail: c.detail,
  })),
  blockingReasons: [...(dto.blocking_reasons ?? [])],
})

const base = '/strategies'
const enc = (id: string) => encodeURIComponent(id)

export const strategyBuilderApi = {
  async getBuilderCatalog(): Promise<StrategyBuilderCatalog> {
    const data = await useApiClient().get<BuilderCatalogDto>(`${base}/builder/catalog`)
    return toBuilderCatalog(data)
  },

  async validateStrategyDsl(payload: {
    definition: StrategyDefinition
    riskConfig?: RiskConfig | null
    executionGuards?: ExecutionGuards | null
  }): Promise<StrategyDslValidation> {
    const body: Record<string, unknown> = {
      definition: toStrategyDefinitionDto(payload.definition),
    }
    if (payload.riskConfig !== undefined) {
      body.risk_config = payload.riskConfig ? toRiskConfigDto(payload.riskConfig) : null
    }
    if (payload.executionGuards !== undefined) {
      body.execution_guards = payload.executionGuards ? toExecutionGuardsDto(payload.executionGuards) : null
    }
    const data = await useApiClient().post<ValidateDslOutDto>(`${base}/builder/validate`, body)
    return toDslValidation(data)
  },

  async createCustomStrategy(payload: {
    name: string
    description?: string | null
    blueprintKey?: string | null
    definition: StrategyDefinition
    riskConfig?: RiskConfig | null
    executionGuards?: ExecutionGuards | null
    notes?: string | null
  }): Promise<{ strategy: UserStrategy; version: StrategyVersion }> {
    const body: Record<string, unknown> = {
      name: payload.name,
      kind: 'custom_dsl',
      template_key: null,
      blueprint_key: payload.blueprintKey ?? null,
      description: payload.description ?? null,
      notes: payload.notes ?? null,
      params: {},
      definition: toStrategyDefinitionDto(payload.definition),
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

  async createCustomStrategyVersion(
    strategyId: string,
    payload: {
      definition: StrategyDefinition
      riskConfig?: RiskConfig | null
      executionGuards?: ExecutionGuards | null
      notes?: string | null
    },
  ): Promise<StrategyVersion> {
    const body: Record<string, unknown> = {
      params: {},
      notes: payload.notes ?? null,
      definition: toStrategyDefinitionDto(payload.definition),
    }
    if (payload.riskConfig !== undefined) {
      body.risk_config = payload.riskConfig ? toRiskConfigDto(payload.riskConfig) : null
    }
    if (payload.executionGuards !== undefined) {
      body.execution_guards = payload.executionGuards ? toExecutionGuardsDto(payload.executionGuards) : null
    }
    const data = await useApiClient().post<{ version: VersionDto }>(
      `${base}/${enc(strategyId)}/versions`,
      body,
    )
    return toStrategyVersion(data.version)
  },

  async checkVersionPromotionReadiness(
    strategyId: string,
    versionId: string,
    runId?: string | null,
  ): Promise<PromotionReadiness> {
    const body: Record<string, unknown> = runId ? { run_id: runId } : {}
    const data = await useApiClient().post<PromotionReadinessOutDto>(
      `${base}/${enc(strategyId)}/versions/${enc(versionId)}/promotion-readiness`,
      body,
    )
    return toPromotionReadiness(data)
  },

  async exportStrategyVersion(
    strategyId: string,
    versionId: string,
  ): Promise<StrategyConfigExport> {
    const data = await useApiClient().get<StrategyConfigExportDto>(
      `${base}/${enc(strategyId)}/versions/${enc(versionId)}/export`,
    )
    return toStrategyConfigExport(data)
  },
}
