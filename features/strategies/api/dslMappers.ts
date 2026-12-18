import {
  DSL_TIMEFRAMES,
  INDICATOR_TYPES,
  type AtrAdjustment,
  type ConditionNode,
  type DslTimeframe,
  type IndicatorSpec,
  type IndicatorType,
  type Operand,
  type PriceComparator,
  type PriceField,
  type StrategyDefinition,
} from '../types/builder'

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
