import {
  DSL_TIMEFRAMES,
  INDICATOR_TYPES,
  type AtrAdjustment,
  type ConditionNode,
  type DslTimeframe,
  type ExecutionGuards,
  type IndicatorSpec,
  type IndicatorType,
  type Operand,
  type PriceComparator,
  type PriceField,
  type RiskConfig,
  type SizingMode,
  type SlMode,
  type StrategyConfigExport,
  type StrategyDefinition,
  type StrategyKind,
  type TpMode,
  type TrailMode,
} from '../types'

export interface AtrAdjustmentDto {
  atr_indicator_id: string
  multiplier: number | string
}

export type OperandDto =
  | {
      kind: 'price'
      field: string
      offset: number
      atr_adjustment?: AtrAdjustmentDto | null
    }
  | {
      kind: 'indicator'
      indicator_id: string
      output: string
      offset: number
      atr_adjustment?: AtrAdjustmentDto | null
    }
  | {
      kind: 'constant'
      value: number | string
      atr_adjustment?: AtrAdjustmentDto | null
    }

export type ConditionNodeDto =
  | { op: 'AND'; children: ConditionNodeDto[] }
  | { op: 'OR'; children: ConditionNodeDto[] }
  | { op: 'NOT'; child: ConditionNodeDto }
  | { op: 'GT' | 'LT' | 'CROSSES_ABOVE' | 'CROSSES_BELOW'; left: OperandDto; right: OperandDto }
  | { op: 'BETWEEN'; target: OperandDto; min: OperandDto; max: OperandDto }
  | { op: 'IN_SESSION_UTC'; start_hour_utc: number; end_hour_utc: number }
  | {
      op: 'PRICE_RELATION'
      price_field: string
      price_offset: number
      comparator: string
      target: OperandDto
    }

export interface IndicatorSpecDto {
  id: string
  type: string
  params?: Record<string, string | number>
  [key: string]: unknown
}

export interface StrategyDefinitionDto {
  schema_version?: number
  base_timeframe: string
  supported_symbols: string[]
  indicators: IndicatorSpecDto[]
  rules: {
    long_entry: ConditionNodeDto | null
    short_entry: ConditionNodeDto | null
    long_exit?: ConditionNodeDto | null
    short_exit?: ConditionNodeDto | null
  }
  conflict_policy?: string
}

const PARAM_DTO_TO_CAMEL: Record<string, string> = {
  period: 'period',
  source: 'source',
  std_dev: 'stdDev',
  fast_period: 'fastPeriod',
  slow_period: 'slowPeriod',
  signal_period: 'signalPeriod',
  session_start_utc: 'sessionStartUtc',
  session_end_utc: 'sessionEndUtc',
  htf: 'htf',
  left_bars: 'leftBars',
  right_lag: 'rightLag',
  min_body_atr: 'minBodyAtr',
  max_age_bars: 'maxAgeBars',
  atr_period: 'atrPeriod',
  rank_window: 'rankWindow',
}

const PARAM_CAMEL_TO_DTO: Record<string, string> = {
  period: 'period',
  source: 'source',
  stdDev: 'std_dev',
  fastPeriod: 'fast_period',
  slowPeriod: 'slow_period',
  signalPeriod: 'signal_period',
  sessionStartUtc: 'session_start_utc',
  sessionEndUtc: 'session_end_utc',
  htf: 'htf',
  leftBars: 'left_bars',
  rightLag: 'right_lag',
  minBodyAtr: 'min_body_atr',
  maxAgeBars: 'max_age_bars',
  atrPeriod: 'atr_period',
  rankWindow: 'rank_window',
}

const snakeToCamel = (key: string): string =>
  PARAM_DTO_TO_CAMEL[key] ?? key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase())

const camelToSnake = (key: string): string =>
  PARAM_CAMEL_TO_DTO[key] ?? key.replace(/[A-Z]/g, (ch) => `_${ch.toLowerCase()}`)

export const toDslTimeframe = (val: string | null | undefined): DslTimeframe => {
  if (val && (DSL_TIMEFRAMES as readonly string[]).includes(val)) return val as DslTimeframe
  return 'M15'
}

export const toIndicatorType = (val: string | null | undefined): IndicatorType => {
  if (val && (INDICATOR_TYPES as readonly string[]).includes(val)) return val as IndicatorType
  return 'EMA'
}

const toPriceField = (val: string | null | undefined): PriceField => {
  if (val === 'open' || val === 'high' || val === 'low' || val === 'close') return val
  return 'close'
}

const toPriceComparator = (val: string | null | undefined): PriceComparator => {
  if (val === 'GT' || val === 'LT' || val === 'GTE' || val === 'LTE') return val
  return 'GT'
}

export const toIndicatorSpec = (dto: IndicatorSpecDto): IndicatorSpec => {
  const rawParams: Record<string, unknown> = dto.params && typeof dto.params === 'object'
    ? dto.params
    : Object.fromEntries(Object.entries(dto).filter(([k]) => k !== 'id' && k !== 'type'))

  const params: Record<string, string | number> = {}
  for (const [k, v] of Object.entries(rawParams)) {
    if (typeof v === 'string' || typeof v === 'number') {
      params[snakeToCamel(k)] = v
    }
  }
  return {
    id: dto.id,
    type: toIndicatorType(dto.type),
    params,
  }
}

export const toIndicatorSpecDto = (spec: IndicatorSpec): IndicatorSpecDto => {
  const params: Record<string, string | number> = {}
  for (const [k, v] of Object.entries(spec.params)) {
    params[camelToSnake(k)] = v
  }
  return {
    id: spec.id,
    type: spec.type,
    params,
  }
}

const toAtrAdjustment = (dto: AtrAdjustmentDto | null | undefined): AtrAdjustment | null => {
  if (!dto) return null
  return {
    atrIndicatorId: dto.atr_indicator_id,
    multiplier: Number(dto.multiplier) || 0,
  }
}

const toAtrAdjustmentDto = (adj: AtrAdjustment | null | undefined): AtrAdjustmentDto | undefined => {
  if (!adj) return undefined
  return {
    atr_indicator_id: adj.atrIndicatorId,
    multiplier: adj.multiplier,
  }
}

export const toOperand = (dto: OperandDto): Operand => {
  const atrAdjustment = toAtrAdjustment(dto.atr_adjustment)
  if (dto.kind === 'price') {
    return {
      kind: 'price',
      field: toPriceField(dto.field),
      offset: Number(dto.offset) || 0,
      atrAdjustment,
    }
  }
  if (dto.kind === 'indicator') {
    return {
      kind: 'indicator',
      indicatorId: dto.indicator_id,
      output: dto.output,
      offset: Number(dto.offset) || 0,
      atrAdjustment,
    }
  }
  return {
    kind: 'constant',
    value: Number(dto.value),
    atrAdjustment,
  }
}

export const toOperandDto = (op: Operand): OperandDto => {
  const atrAdj = toAtrAdjustmentDto(op.atrAdjustment)
  if (op.kind === 'price') {
    const out: OperandDto = { kind: 'price', field: op.field, offset: op.offset }
    if (atrAdj) out.atr_adjustment = atrAdj
    return out
  }
  if (op.kind === 'indicator') {
    const out: OperandDto = {
      kind: 'indicator',
      indicator_id: op.indicatorId,
      output: op.output,
      offset: op.offset,
    }
    if (atrAdj) out.atr_adjustment = atrAdj
    return out
  }
  const out: OperandDto = { kind: 'constant', value: op.value }
  if (atrAdj) out.atr_adjustment = atrAdj
  return out
}

export const toConditionNode = (dto: ConditionNodeDto): ConditionNode => {
  switch (dto.op) {
    case 'AND':
      return { op: 'AND', children: (dto.children ?? []).map(toConditionNode) }
    case 'OR':
      return { op: 'OR', children: (dto.children ?? []).map(toConditionNode) }
    case 'NOT':
      return { op: 'NOT', child: toConditionNode(dto.child) }
    case 'GT':
    case 'LT':
    case 'CROSSES_ABOVE':
    case 'CROSSES_BELOW':
      return { op: dto.op, left: toOperand(dto.left), right: toOperand(dto.right) }
    case 'BETWEEN':
      return {
        op: 'BETWEEN',
        target: toOperand(dto.target),
        min: toOperand(dto.min),
        max: toOperand(dto.max),
      }
    case 'IN_SESSION_UTC':
      return {
        op: 'IN_SESSION_UTC',
        startHourUtc: Number(dto.start_hour_utc) || 0,
        endHourUtc: Number(dto.end_hour_utc) || 0,
      }
    case 'PRICE_RELATION':
      return {
        op: 'PRICE_RELATION',
        priceField: toPriceField(dto.price_field),
        priceOffset: Number(dto.price_offset) || 0,
        comparator: toPriceComparator(dto.comparator),
        target: toOperand(dto.target),
      }
  }
}

export const toConditionNodeDto = (node: ConditionNode): ConditionNodeDto => {
  switch (node.op) {
    case 'AND':
      return { op: 'AND', children: node.children.map(toConditionNodeDto) }
    case 'OR':
      return { op: 'OR', children: node.children.map(toConditionNodeDto) }
    case 'NOT':
      return { op: 'NOT', child: toConditionNodeDto(node.child) }
    case 'GT':
    case 'LT':
    case 'CROSSES_ABOVE':
    case 'CROSSES_BELOW':
      return { op: node.op, left: toOperandDto(node.left), right: toOperandDto(node.right) }
    case 'BETWEEN':
      return {
        op: 'BETWEEN',
        target: toOperandDto(node.target),
        min: toOperandDto(node.min),
        max: toOperandDto(node.max),
      }
    case 'IN_SESSION_UTC':
      return {
        op: 'IN_SESSION_UTC',
        start_hour_utc: node.startHourUtc,
        end_hour_utc: node.endHourUtc,
      }
    case 'PRICE_RELATION':
      return {
        op: 'PRICE_RELATION',
        price_field: node.priceField,
        price_offset: node.priceOffset,
        comparator: node.comparator,
        target: toOperandDto(node.target),
      }
  }
}

export const toStrategyDefinition = (dto: StrategyDefinitionDto): StrategyDefinition => ({
  schemaVersion: 1,
  baseTimeframe: toDslTimeframe(dto.base_timeframe),
  supportedSymbols: [...(dto.supported_symbols ?? [])],
  indicators: (dto.indicators ?? []).map(toIndicatorSpec),
  rules: {
    longEntry: dto.rules?.long_entry ? toConditionNode(dto.rules.long_entry) : null,
    shortEntry: dto.rules?.short_entry ? toConditionNode(dto.rules.short_entry) : null,
    longExit: dto.rules?.long_exit ? toConditionNode(dto.rules.long_exit) : null,
    shortExit: dto.rules?.short_exit ? toConditionNode(dto.rules.short_exit) : null,
  },
  conflictPolicy: 'skip',
})

export const toStrategyDefinitionDto = (def: StrategyDefinition): StrategyDefinitionDto => ({
  schema_version: 1,
  base_timeframe: def.baseTimeframe,
  supported_symbols: [...def.supportedSymbols],
  indicators: def.indicators.map(toIndicatorSpecDto),
  rules: {
    long_entry: def.rules.longEntry ? toConditionNodeDto(def.rules.longEntry) : null,
    short_entry: def.rules.shortEntry ? toConditionNodeDto(def.rules.shortEntry) : null,
    long_exit: def.rules.longExit ? toConditionNodeDto(def.rules.longExit) : null,
    short_exit: def.rules.shortExit ? toConditionNodeDto(def.rules.shortExit) : null,
  },
  conflict_policy: def.conflictPolicy ?? 'skip',
})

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

export interface StrategyConfigExportDto {
  export_schema_version: number
  exported_at: string
  strategy: {
    id: string
    name: string
    description: string | null
    kind: string
    template_key: string | null
    blueprint_key: string | null
  }
  version: {
    id: string
    version_number: number
    causality_mode: string
    notes: string | null
    params: Record<string, unknown>
    definition: StrategyDefinitionDto | null
    definition_sha256: string | null
    warmup_bars: number
    risk_config: RiskConfigDto | null
    execution_guards: ExecutionGuardsDto | null
  }
  rule_summary_en: string
  rule_summary_es: string
}

const resolveExportKind = (val: string | null | undefined, templateKey: string | null | undefined): StrategyKind => {
  if (val === 'custom_dsl') return 'custom_dsl'
  if (val === 'template') return 'template'
  return templateKey ? 'template' : 'custom_dsl'
}

export const toStrategyConfigExport = (dto: StrategyConfigExportDto): StrategyConfigExport => ({
  exportSchemaVersion: Number(dto.export_schema_version) || 1,
  exportedAt: dto.exported_at ?? new Date().toISOString(),
  strategy: {
    id: dto.strategy.id,
    name: dto.strategy.name,
    description: dto.strategy.description ?? null,
    kind: resolveExportKind(dto.strategy.kind, dto.strategy.template_key),
    templateKey: dto.strategy.template_key ?? null,
    blueprintKey: dto.strategy.blueprint_key ?? null,
  },
  version: {
    id: dto.version.id,
    versionNumber: Number(dto.version.version_number) || 1,
    causalityMode: dto.version.causality_mode ?? 'closed_bar',
    notes: dto.version.notes ?? null,
    params: { ...(dto.version.params ?? {}) },
    definition: dto.version.definition ? toStrategyDefinition(dto.version.definition) : null,
    definitionSha256: dto.version.definition_sha256 ?? null,
    warmupBars: Number(dto.version.warmup_bars) || 0,
    riskConfig: dto.version.risk_config ? toRiskConfig(dto.version.risk_config) : null,
    executionGuards: dto.version.execution_guards ? toExecutionGuards(dto.version.execution_guards) : null,
  },
  ruleSummaryEn: dto.rule_summary_en ?? '',
  ruleSummaryEs: dto.rule_summary_es ?? '',
})

export interface PortableStrategyExportInput {
  strategyId?: string | null
  name: string
  description?: string | null
  kind?: StrategyKind
  templateKey?: string | null
  blueprintKey?: string | null
  versionId?: string | null
  versionNumber?: number
  causalityMode?: string
  notes?: string | null
  params?: Record<string, unknown>
  definition: StrategyDefinition | null
  definitionSha256?: string | null
  warmupBars?: number
  riskConfig?: RiskConfig | null
  executionGuards?: ExecutionGuards | null
  ruleSummaryEn?: string
  ruleSummaryEs?: string
  exportedAt?: string
}

const isStrategyConfigExport = (
  input: PortableStrategyExportInput | StrategyConfigExport,
): input is StrategyConfigExport =>
  'exportSchemaVersion' in input && 'strategy' in input && 'version' in input

export const buildPortableStrategyExportPayload = (
  input: PortableStrategyExportInput | StrategyConfigExport,
): StrategyConfigExportDto => {
  if (isStrategyConfigExport(input)) {
    return {
      export_schema_version: input.exportSchemaVersion || 1,
      exported_at: input.exportedAt,
      strategy: {
        id: input.strategy.id,
        name: input.strategy.name,
        description: input.strategy.description ?? null,
        kind: input.strategy.kind,
        template_key: input.strategy.templateKey ?? null,
        blueprint_key: input.strategy.blueprintKey ?? null,
      },
      version: {
        id: input.version.id,
        version_number: input.version.versionNumber,
        causality_mode: input.version.causalityMode,
        notes: input.version.notes ?? null,
        params: { ...(input.version.params ?? {}) },
        definition: input.version.definition ? toStrategyDefinitionDto(input.version.definition) : null,
        definition_sha256: input.version.definitionSha256 ?? null,
        warmup_bars: input.version.warmupBars ?? 0,
        risk_config: input.version.riskConfig ? toRiskConfigDto(input.version.riskConfig) : null,
        execution_guards: input.version.executionGuards
          ? toExecutionGuardsDto(input.version.executionGuards)
          : null,
      },
      rule_summary_en: input.ruleSummaryEn ?? '',
      rule_summary_es: input.ruleSummaryEs ?? '',
    }
  }

  return {
    export_schema_version: 1,
    exported_at: input.exportedAt ?? new Date().toISOString(),
    strategy: {
      id: input.strategyId || 'draft',
      name: input.name.trim() || 'Custom Strategy',
      description: input.description ?? null,
      kind: input.kind ?? 'custom_dsl',
      template_key: input.templateKey ?? null,
      blueprint_key: input.blueprintKey ?? null,
    },
    version: {
      id: input.versionId || 'draft',
      version_number: input.versionNumber ?? 1,
      causality_mode: input.causalityMode ?? 'closed_bar',
      notes: input.notes ?? null,
      params: { ...(input.params ?? {}) },
      definition: input.definition ? toStrategyDefinitionDto(input.definition) : null,
      definition_sha256: input.definitionSha256 ?? null,
      warmup_bars: input.warmupBars ?? 0,
      risk_config: input.riskConfig ? toRiskConfigDto(input.riskConfig) : null,
      execution_guards: input.executionGuards ? toExecutionGuardsDto(input.executionGuards) : null,
    },
    rule_summary_en: input.ruleSummaryEn ?? '',
    rule_summary_es: input.ruleSummaryEs ?? '',
  }
}

export const serializeStrategyConfigExport = (
  input: PortableStrategyExportInput | StrategyConfigExport,
): string => JSON.stringify(buildPortableStrategyExportPayload(input), null, 2)

export interface ImportedStrategyConfig {
  name?: string
  description?: string | null
  blueprintKey?: string | null
  definition: StrategyDefinition
  riskConfig: RiskConfig | null
  executionGuards: ExecutionGuards | null
}

export type ImportedPortableStrategyBundle =
  | {
      kind: 'custom_dsl'
      name: string
      description: string | null
      blueprintKey: string | null
      definition: StrategyDefinition
      riskConfig: RiskConfig | null
      executionGuards: ExecutionGuards | null
      notes: string | null
    }
  | {
      kind: 'template'
      name: string
      description: string | null
      templateKey: string
      params: Record<string, number>
      riskConfig: RiskConfig | null
      executionGuards: ExecutionGuards | null
      notes: string | null
    }

const isPlainObject = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && !Array.isArray(val)

const normalizeAtrAdjustmentInput = (raw: unknown): AtrAdjustmentDto | null => {
  if (!isPlainObject(raw)) return null
  const id = raw.atr_indicator_id ?? raw.atrIndicatorId
  if (typeof id !== 'string' || !id.trim()) return null
  return {
    atr_indicator_id: id,
    multiplier: Number(raw.multiplier) || 0,
  }
}

const normalizeOperandInput = (raw: unknown, path: string): OperandDto => {
  if (!isPlainObject(raw)) {
    throw new Error(`Invalid operand at ${path}: expected object.`)
  }
  const kind = raw.kind
  const atrAdj = normalizeAtrAdjustmentInput(raw.atr_adjustment ?? raw.atrAdjustment)
  if (kind === 'price') {
    const field = typeof raw.field === 'string' ? raw.field : 'close'
    const out: OperandDto = {
      kind: 'price',
      field,
      offset: Number(raw.offset) || 0,
    }
    if (atrAdj) out.atr_adjustment = atrAdj
    return out
  }
  if (kind === 'indicator') {
    const indicatorId = raw.indicator_id ?? raw.indicatorId
    if (typeof indicatorId !== 'string' || !indicatorId.trim()) {
      throw new Error(`Invalid indicator operand at ${path}: missing indicator_id.`)
    }
    const out: OperandDto = {
      kind: 'indicator',
      indicator_id: indicatorId,
      output: typeof raw.output === 'string' && raw.output ? raw.output : 'value',
      offset: Number(raw.offset) || 0,
    }
    if (atrAdj) out.atr_adjustment = atrAdj
    return out
  }
  if (kind === 'constant') {
    const val = Number(raw.value)
    if (!Number.isFinite(val)) {
      throw new Error(`Invalid constant operand at ${path}: value must be numeric.`)
    }
    const out: OperandDto = { kind: 'constant', value: val }
    if (atrAdj) out.atr_adjustment = atrAdj
    return out
  }
  throw new Error(`Unsupported operand kind "${String(kind)}" at ${path}.`)
}

const normalizeConditionNodeInput = (raw: unknown, path: string): ConditionNodeDto => {
  if (!isPlainObject(raw) || typeof raw.op !== 'string') {
    throw new Error(`Invalid condition node at ${path}.`)
  }
  const op = raw.op
  if (op === 'AND' || op === 'OR') {
    if (!Array.isArray(raw.children)) {
      throw new Error(`Condition ${op} at ${path} requires a "children" array.`)
    }
    return {
      op,
      children: raw.children.map((c, idx) => normalizeConditionNodeInput(c, `${path}.children[${idx}]`)),
    }
  }
  if (op === 'NOT') {
    return {
      op: 'NOT',
      child: normalizeConditionNodeInput(raw.child, `${path}.child`),
    }
  }
  if (op === 'GT' || op === 'LT' || op === 'CROSSES_ABOVE' || op === 'CROSSES_BELOW') {
    return {
      op,
      left: normalizeOperandInput(raw.left, `${path}.left`),
      right: normalizeOperandInput(raw.right, `${path}.right`),
    }
  }
  if (op === 'BETWEEN') {
    return {
      op: 'BETWEEN',
      target: normalizeOperandInput(raw.target, `${path}.target`),
      min: normalizeOperandInput(raw.min, `${path}.min`),
      max: normalizeOperandInput(raw.max, `${path}.max`),
    }
  }
  if (op === 'IN_SESSION_UTC') {
    return {
      op: 'IN_SESSION_UTC',
      start_hour_utc: Number(raw.start_hour_utc ?? raw.startHourUtc) || 0,
      end_hour_utc: Number(raw.end_hour_utc ?? raw.endHourUtc) || 0,
    }
  }
  if (op === 'PRICE_RELATION') {
    return {
      op: 'PRICE_RELATION',
      price_field: String(raw.price_field ?? raw.priceField ?? 'close'),
      price_offset: Number(raw.price_offset ?? raw.priceOffset) || 0,
      comparator: String(raw.comparator ?? 'GT'),
      target: normalizeOperandInput(raw.target, `${path}.target`),
    }
  }
  throw new Error(`Unsupported condition operator "${op}" at ${path}.`)
}

const normalizeDefinitionInput = (raw: Record<string, unknown>): StrategyDefinitionDto => {
  const baseTf = raw.base_timeframe ?? raw.baseTimeframe
  if (typeof baseTf !== 'string' || !(DSL_TIMEFRAMES as readonly string[]).includes(baseTf)) {
    throw new Error('Strategy definition has an invalid or missing "base_timeframe".')
  }

  const rawIndicators = raw.indicators
  if (!Array.isArray(rawIndicators)) {
    throw new Error('Strategy definition is missing an "indicators" array.')
  }
  const indicators: IndicatorSpecDto[] = rawIndicators.map((item, idx) => {
    if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id.trim()) {
      throw new Error(`Invalid indicator at indicators[${idx}]: missing "id".`)
    }
    if (typeof item.type !== 'string' || !(INDICATOR_TYPES as readonly string[]).includes(item.type)) {
      throw new Error(`Unsupported indicator type "${String(item.type)}" at indicators[${idx}].`)
    }
    const rawParams = isPlainObject(item.params) ? item.params : {}
    const params: Record<string, string | number> = {}
    for (const [k, v] of Object.entries(rawParams)) {
      if (typeof v === 'string' || typeof v === 'number') {
        params[k] = v
      }
    }
    return { id: item.id.trim(), type: item.type, params }
  })

  const rawRules = raw.rules
  if (!isPlainObject(rawRules)) {
    throw new Error('Strategy definition is missing a "rules" object.')
  }
  const rawLongEntry = rawRules.long_entry ?? rawRules.longEntry ?? null
  const rawShortEntry = rawRules.short_entry ?? rawRules.shortEntry ?? null
  const rawLongExit = rawRules.long_exit ?? rawRules.longExit ?? null
  const rawShortExit = rawRules.short_exit ?? rawRules.shortExit ?? null

  const rawSymbols = raw.supported_symbols ?? raw.supportedSymbols
  const supportedSymbols = Array.isArray(rawSymbols)
    ? rawSymbols.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim().toUpperCase())
    : ['EURUSD']

  return {
    schema_version: 1,
    base_timeframe: baseTf,
    supported_symbols: supportedSymbols.length > 0 ? supportedSymbols : ['EURUSD'],
    indicators,
    rules: {
      long_entry: rawLongEntry ? normalizeConditionNodeInput(rawLongEntry, 'rules.long_entry') : null,
      short_entry: rawShortEntry ? normalizeConditionNodeInput(rawShortEntry, 'rules.short_entry') : null,
      long_exit: rawLongExit ? normalizeConditionNodeInput(rawLongExit, 'rules.long_exit') : null,
      short_exit: rawShortExit ? normalizeConditionNodeInput(rawShortExit, 'rules.short_exit') : null,
    },
    conflict_policy: String(raw.conflict_policy ?? raw.conflictPolicy ?? 'skip'),
  }
}

const normalizeRiskConfigInput = (raw: unknown): RiskConfig | null => {
  if (!isPlainObject(raw)) return null
  return toRiskConfig({
    sl_mode: String(raw.sl_mode ?? raw.slMode ?? 'atr_multiple'),
    sl_atr_mult: (raw.sl_atr_mult ?? raw.slAtrMult ?? null) as number | null,
    sl_pips: (raw.sl_pips ?? raw.slPips ?? null) as number | null,
    tp_mode: String(raw.tp_mode ?? raw.tpMode ?? 'rr_multiple'),
    target_rr: (raw.target_rr ?? raw.targetRr ?? null) as number | null,
    tp_atr_mult: (raw.tp_atr_mult ?? raw.tpAtrMult ?? null) as number | null,
    tp_pips: (raw.tp_pips ?? raw.tpPips ?? null) as number | null,
    sizing_mode: String(raw.sizing_mode ?? raw.sizingMode ?? 'fixed_lots'),
    fixed_lots: (raw.fixed_lots ?? raw.fixedLots ?? null) as number | null,
    risk_pct: (raw.risk_pct ?? raw.riskPct ?? null) as number | null,
    risk_usd: (raw.risk_usd ?? raw.riskUsd ?? null) as number | null,
    be_trigger_r: (raw.be_trigger_r ?? raw.beTriggerR ?? null) as number | null,
    be_offset_pips: Number(raw.be_offset_pips ?? raw.beOffsetPips ?? 0),
    trail_mode: String(raw.trail_mode ?? raw.trailMode ?? 'none'),
    trail_atr_mult: (raw.trail_atr_mult ?? raw.trailAtrMult ?? null) as number | null,
    trail_r_mult: (raw.trail_r_mult ?? raw.trailRMult ?? null) as number | null,
  })
}

const normalizeExecutionGuardsInput = (raw: unknown): ExecutionGuards | null => {
  if (!isPlainObject(raw)) return null
  return toExecutionGuards({
    session_start_utc: (raw.session_start_utc ?? raw.sessionStartUtc ?? null) as number | null,
    session_end_utc: (raw.session_end_utc ?? raw.sessionEndUtc ?? null) as number | null,
    max_spread_pips: (raw.max_spread_pips ?? raw.maxSpreadPips ?? null) as number | null,
    max_spread_to_sl_ratio: Number(raw.max_spread_to_sl_ratio ?? raw.maxSpreadToSlRatio ?? 0.15),
  })
}

export const parseImportedStrategyConfigJson = (rawJson: string): ImportedStrategyConfig => {
  const trimmed = rawJson.trim()
  if (!trimmed) {
    throw new Error('JSON input is empty.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error'
    throw new Error(`Invalid JSON: ${msg}`)
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Invalid strategy JSON: top-level value must be a JSON object.')
  }

  let rawDef: unknown
  let rawRisk: unknown = null
  let rawGuards: unknown = null
  let name: string | undefined
  let description: string | null | undefined
  let blueprintKey: string | null | undefined

  if (isPlainObject(parsed.version)) {
    const rawStrategyKind = isPlainObject(parsed.strategy) ? parsed.strategy.kind : undefined
    const rawTemplateKey = isPlainObject(parsed.strategy)
      ? (parsed.strategy.template_key ?? parsed.strategy.templateKey)
      : undefined
    if (rawStrategyKind === 'template' || (typeof rawTemplateKey === 'string' && rawTemplateKey && !isPlainObject(parsed.version.definition))) {
      throw new Error(
        `This JSON is a template strategy (${String(rawTemplateKey || 'template')}). Import it from Strategies > Catalog instead of the Custom DSL Builder.`,
      )
    }
    rawDef = parsed.version.definition
    if (!isPlainObject(rawDef)) {
      throw new Error('Export bundle is missing "version.definition".')
    }
    rawRisk = parsed.version.risk_config ?? parsed.version.riskConfig ?? null
    rawGuards = parsed.version.execution_guards ?? parsed.version.executionGuards ?? null
    if (isPlainObject(parsed.strategy)) {
      if (typeof parsed.strategy.name === 'string' && parsed.strategy.name.trim()) {
        name = parsed.strategy.name.trim()
      }
      if ('description' in parsed.strategy) {
        description = typeof parsed.strategy.description === 'string' ? parsed.strategy.description : null
      }
      if ('blueprint_key' in parsed.strategy || 'blueprintKey' in parsed.strategy) {
        const bp = parsed.strategy.blueprint_key ?? parsed.strategy.blueprintKey
        blueprintKey = typeof bp === 'string' ? bp : null
      }
    }
  } else if (isPlainObject(parsed.definition)) {
    rawDef = parsed.definition
    rawRisk = parsed.risk_config ?? parsed.riskConfig ?? null
    rawGuards = parsed.execution_guards ?? parsed.executionGuards ?? null
    if (typeof parsed.name === 'string' && parsed.name.trim()) {
      name = parsed.name.trim()
    }
    if ('description' in parsed) {
      description = typeof parsed.description === 'string' ? parsed.description : null
    }
    if ('blueprint_key' in parsed || 'blueprintKey' in parsed) {
      const bp = parsed.blueprint_key ?? parsed.blueprintKey
      blueprintKey = typeof bp === 'string' ? bp : null
    }
  } else if ('rules' in parsed && ('base_timeframe' in parsed || 'baseTimeframe' in parsed || 'indicators' in parsed)) {
    rawDef = parsed
  } else {
    throw new Error('Missing "definition" object in imported strategy JSON.')
  }

  if (!isPlainObject(rawDef)) {
    throw new Error('Missing "definition" object in imported strategy JSON.')
  }

  const normalizedDefDto = normalizeDefinitionInput(rawDef)
  const definition = toStrategyDefinition(normalizedDefDto)
  const riskConfig = normalizeRiskConfigInput(rawRisk)
  const executionGuards = normalizeExecutionGuardsInput(rawGuards)

  return {
    ...(name !== undefined ? { name } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(blueprintKey !== undefined ? { blueprintKey } : {}),
    definition,
    riskConfig,
    executionGuards,
  }
}

export const parsePortableStrategyBundleJson = (rawJson: string): ImportedPortableStrategyBundle => {
  const trimmed = rawJson.trim()
  if (!trimmed) {
    throw new Error('JSON input is empty.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error'
    throw new Error(`Invalid JSON: ${msg}`)
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Invalid strategy JSON: top-level value must be a JSON object.')
  }

  const strategyObj = isPlainObject(parsed.strategy) ? parsed.strategy : null
  const versionObj = isPlainObject(parsed.version) ? parsed.version : null
  const rawKind = strategyObj?.kind ?? parsed.kind
  const rawTemplateKey =
    strategyObj?.template_key ?? strategyObj?.templateKey ?? parsed.template_key ?? parsed.templateKey

  const isTemplate =
    rawKind === 'template' ||
    (typeof rawTemplateKey === 'string' &&
      rawTemplateKey.trim().length > 0 &&
      !isPlainObject(versionObj?.definition) &&
      !isPlainObject(parsed.definition))

  if (isTemplate) {
    if (typeof rawTemplateKey !== 'string' || !rawTemplateKey.trim()) {
      throw new Error('Template export bundle is missing "strategy.template_key".')
    }
    const rawParams = isPlainObject(versionObj?.params)
      ? versionObj.params
      : isPlainObject(parsed.params)
        ? parsed.params
        : {}
    const params: Record<string, number> = {}
    for (const [k, v] of Object.entries(rawParams)) {
      const num = Number(v)
      if (Number.isFinite(num)) {
        params[k] = num
      }
    }
    const nameRaw = strategyObj?.name ?? parsed.name
    const descRaw = strategyObj?.description ?? parsed.description
    const notesRaw = versionObj?.notes ?? parsed.notes
    return {
      kind: 'template',
      name: typeof nameRaw === 'string' && nameRaw.trim() ? nameRaw.trim() : rawTemplateKey.trim(),
      description: typeof descRaw === 'string' ? descRaw : null,
      templateKey: rawTemplateKey.trim(),
      params,
      riskConfig: normalizeRiskConfigInput(
        versionObj?.risk_config ?? versionObj?.riskConfig ?? parsed.risk_config ?? parsed.riskConfig ?? null,
      ),
      executionGuards: normalizeExecutionGuardsInput(
        versionObj?.execution_guards ??
          versionObj?.executionGuards ??
          parsed.execution_guards ??
          parsed.executionGuards ??
          null,
      ),
      notes: typeof notesRaw === 'string' ? notesRaw : null,
    }
  }

  const dsl = parseImportedStrategyConfigJson(trimmed)
  const notesRaw = versionObj?.notes ?? parsed.notes
  return {
    kind: 'custom_dsl',
    name: dsl.name?.trim() || 'Imported Custom Strategy',
    description: dsl.description ?? null,
    blueprintKey: dsl.blueprintKey ?? null,
    definition: dsl.definition,
    riskConfig: dsl.riskConfig,
    executionGuards: dsl.executionGuards,
    notes: typeof notesRaw === 'string' ? notesRaw : null,
  }
}
