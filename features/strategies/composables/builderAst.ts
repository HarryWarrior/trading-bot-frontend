import type {
  BuilderLimits,
  ConditionNode,
  ConditionOp,
  DslTimeframe,
  DslValidationIssue,
  IndicatorSpec,
  IndicatorType,
  Operand,
  StrategyDefinition,
} from '../types'

export const DEFAULT_BUILDER_LIMITS: BuilderLimits = {
  maxIndicators: 12,
  maxAstDepth: 6,
  maxAstNodes: 64,
  maxLookbackOffset: 50,
}

export const TIMEFRAME_MINUTES: Record<DslTimeframe, number> = {
  M5: 5,
  M15: 15,
  M30: 30,
  H1: 60,
  H4: 240,
  D1: 1440,
}

export const isHigherTimeframeValid = (htf: string, baseTimeframe: DslTimeframe): boolean => {
  const htfMin = TIMEFRAME_MINUTES[htf as DslTimeframe]
  const baseMin = TIMEFRAME_MINUTES[baseTimeframe]
  if (!htfMin || !baseMin) return false
  return htfMin > baseMin
}

export const nextValidHigherTimeframe = (baseTimeframe: DslTimeframe): DslTimeframe => {
  const baseMin = TIMEFRAME_MINUTES[baseTimeframe] ?? 15
  const candidates: DslTimeframe[] = ['M15', 'M30', 'H1', 'H4', 'D1']
  return candidates.find((tf) => TIMEFRAME_MINUTES[tf] > baseMin) ?? 'D1'
}

export const DEFAULT_INDICATOR_OUTPUTS: Record<IndicatorType, string[]> = {
  EMA: ['value'],
  SMA: ['value'],
  RSI: ['value'],
  ATR: ['value'],
  ADX: ['adx', 'plus_di', 'minus_di'],
  BollingerBands: ['upper', 'middle', 'lower', 'bandwidth'],
  DonchianChannel: ['high', 'low', 'middle'],
  MACD: ['line', 'signal', 'hist'],
  SessionRangeBox: ['high', 'low', 'midpoint', 'is_ready'],
  HigherTimeframeEMA: ['value'],
  SwingPivotStructure: [
    'last_swing_high',
    'last_swing_low',
    'trend_state',
    'bos_confirmed',
    'choch_confirmed',
  ],
  FairValueGap: [
    'bull_top',
    'bull_mid',
    'bull_bottom',
    'bull_active',
    'bear_top',
    'bear_mid',
    'bear_bottom',
    'bear_active',
  ],
  SessionVWAP: ['vwap', 'upper_1sd', 'lower_1sd', 'z_distance'],
  AtrPercentileRegime: ['percentile', 'atr_ratio'],
}

export const INDICATOR_HELP_TOPICS: Record<IndicatorType, string> = {
  EMA: 'fast_period',
  SMA: 'slow_period',
  RSI: 'rsi_period',
  ATR: 'atr_period',
  ADX: 'custom_dsl_builder',
  BollingerBands: 'custom_dsl_builder',
  DonchianChannel: 'custom_dsl_builder',
  MACD: 'custom_dsl_builder',
  SessionRangeBox: 'session_range_box',
  HigherTimeframeEMA: 'higher_timeframe_ema',
  SwingPivotStructure: 'swing_pivot_structure',
  FairValueGap: 'fair_value_gap',
  SessionVWAP: 'session_vwap',
  AtrPercentileRegime: 'atr_percentile_regime',
}

export const createDefaultIndicatorParams = (
  type: IndicatorType,
  baseTimeframe: DslTimeframe = 'M15',
): Record<string, string | number> => {
  switch (type) {
    case 'EMA':
    case 'SMA':
      return { period: 20, source: 'close' }
    case 'RSI':
      return { period: 14, source: 'close' }
    case 'ATR':
    case 'ADX':
      return { period: 14 }
    case 'BollingerBands':
      return { period: 20, stdDev: 2.0, source: 'close' }
    case 'DonchianChannel':
      return { period: 20 }
    case 'MACD':
      return { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 }
    case 'SessionRangeBox':
      return { sessionStartUtc: 0, sessionEndUtc: 7 }
    case 'HigherTimeframeEMA':
      return { htf: nextValidHigherTimeframe(baseTimeframe), period: 50, source: 'close' }
    case 'SwingPivotStructure':
      return { leftBars: 5, rightLag: 3 }
    case 'FairValueGap':
      return { minBodyAtr: 0.75, maxAgeBars: 30, atrPeriod: 14 }
    case 'SessionVWAP':
      return { sessionStartUtc: 0 }
    case 'AtrPercentileRegime':
      return { atrPeriod: 14, rankWindow: 100 }
  }
}

export const createUniqueIndicatorId = (
  type: IndicatorType,
  existing: IndicatorSpec[],
): string => {
  const prefixMap: Record<IndicatorType, string> = {
    EMA: 'ema',
    SMA: 'sma',
    RSI: 'rsi',
    ATR: 'atr',
    ADX: 'adx',
    BollingerBands: 'bb',
    DonchianChannel: 'dc',
    MACD: 'macd',
    SessionRangeBox: 'session_box',
    HigherTimeframeEMA: 'htf_ema',
    SwingPivotStructure: 'swing',
    FairValueGap: 'fvg',
    SessionVWAP: 'vwap',
    AtrPercentileRegime: 'vol_regime',
  }
  const base = prefixMap[type] ?? 'ind'
  const used = new Set(existing.map((i) => i.id))
  if (!used.has(base)) return base
  let idx = 2
  while (used.has(`${base}_${idx}`)) idx += 1
  return `${base}_${idx}`
}

export const countConditionNodes = (node: ConditionNode | null | undefined): number => {
  if (!node) return 0
  if (node.op === 'AND' || node.op === 'OR') {
    return 1 + node.children.reduce((acc, child) => acc + countConditionNodes(child), 0)
  }
  if (node.op === 'NOT') {
    return 1 + countConditionNodes(node.child)
  }
  return 1
}

export const computeConditionDepth = (node: ConditionNode | null | undefined): number => {
  if (!node) return 0
  if (node.op === 'AND' || node.op === 'OR') {
    if (node.children.length === 0) return 1
    return 1 + Math.max(...node.children.map(computeConditionDepth))
  }
  if (node.op === 'NOT') {
    return 1 + computeConditionDepth(node.child)
  }
  return 1
}

export const computeDefinitionStats = (
  def: StrategyDefinition,
): { nodeCount: number; astDepth: number } => {
  const roots = [
    def.rules.longEntry,
    def.rules.shortEntry,
    def.rules.longExit,
    def.rules.shortExit,
  ]
  const nodeCount = roots.reduce((sum, r) => sum + countConditionNodes(r), 0)
  const astDepth = Math.max(0, ...roots.map((r) => computeConditionDepth(r)))
  return { nodeCount, astDepth }
}

export const createEmptyOperand = (
  kind: Operand['kind'] = 'price',
  indicators: IndicatorSpec[] = [],
): Operand => {
  if (kind === 'indicator' && indicators.length > 0) {
    const first = indicators[0]
    const outputs = DEFAULT_INDICATOR_OUTPUTS[first.type] ?? ['value']
    return {
      kind: 'indicator',
      indicatorId: first.id,
      output: outputs[0] ?? 'value',
      offset: 0,
      atrAdjustment: null,
    }
  }
  if (kind === 'constant') {
    return { kind: 'constant', value: 0, atrAdjustment: null }
  }
  return { kind: 'price', field: 'close', offset: 0, atrAdjustment: null }
}

export const createEmptyConditionNode = (
  op: ConditionOp,
  indicators: IndicatorSpec[] = [],
): ConditionNode => {
  const firstInd = indicators[0]
  const indOperand: Operand = firstInd
    ? createEmptyOperand('indicator', indicators)
    : { kind: 'price', field: 'close', offset: 0, atrAdjustment: null }

  switch (op) {
    case 'AND':
      return {
        op: 'AND',
        children: [createEmptyConditionNode('PRICE_RELATION', indicators)],
      }
    case 'OR':
      return {
        op: 'OR',
        children: [createEmptyConditionNode('PRICE_RELATION', indicators)],
      }
    case 'NOT':
      return {
        op: 'NOT',
        child: createEmptyConditionNode('PRICE_RELATION', indicators),
      }
    case 'GT':
    case 'LT':
    case 'CROSSES_ABOVE':
    case 'CROSSES_BELOW':
      return {
        op,
        left: indOperand,
        right: { kind: 'constant', value: 0, atrAdjustment: null },
      }
    case 'BETWEEN':
      return {
        op: 'BETWEEN',
        target: indOperand,
        min: { kind: 'constant', value: 30, atrAdjustment: null },
        max: { kind: 'constant', value: 70, atrAdjustment: null },
      }
    case 'IN_SESSION_UTC':
      return { op: 'IN_SESSION_UTC', startHourUtc: 7, endHourUtc: 16 }
    case 'PRICE_RELATION':
      return {
        op: 'PRICE_RELATION',
        priceField: 'close',
        priceOffset: 0,
        comparator: 'GT',
        target: firstInd
          ? createEmptyOperand('indicator', indicators)
          : { kind: 'constant', value: 0, atrAdjustment: null },
      }
  }
}

export const cloneOperand = (op: Operand): Operand => ({
  ...op,
  atrAdjustment: op.atrAdjustment ? { ...op.atrAdjustment } : null,
})

export const cloneConditionNode = (node: ConditionNode): ConditionNode => {
  switch (node.op) {
    case 'AND':
      return { op: 'AND', children: node.children.map(cloneConditionNode) }
    case 'OR':
      return { op: 'OR', children: node.children.map(cloneConditionNode) }
    case 'NOT':
      return { op: 'NOT', child: cloneConditionNode(node.child) }
    case 'GT':
    case 'LT':
    case 'CROSSES_ABOVE':
    case 'CROSSES_BELOW':
      return { op: node.op, left: cloneOperand(node.left), right: cloneOperand(node.right) }
    case 'BETWEEN':
      return {
        op: 'BETWEEN',
        target: cloneOperand(node.target),
        min: cloneOperand(node.min),
        max: cloneOperand(node.max),
      }
    case 'IN_SESSION_UTC':
      return { ...node }
    case 'PRICE_RELATION':
      return { ...node, target: cloneOperand(node.target) }
  }
}

export const cloneStrategyDefinition = (def: StrategyDefinition): StrategyDefinition => ({
  schemaVersion: 1,
  baseTimeframe: def.baseTimeframe,
  supportedSymbols: [...def.supportedSymbols],
  indicators: def.indicators.map((ind) => ({
    id: ind.id,
    type: ind.type,
    params: { ...ind.params },
  })),
  rules: {
    longEntry: def.rules.longEntry ? cloneConditionNode(def.rules.longEntry) : null,
    shortEntry: def.rules.shortEntry ? cloneConditionNode(def.rules.shortEntry) : null,
    longExit: def.rules.longExit ? cloneConditionNode(def.rules.longExit) : null,
    shortExit: def.rules.shortExit ? cloneConditionNode(def.rules.shortExit) : null,
  },
  conflictPolicy: def.conflictPolicy ?? 'skip',
})

export const createDefaultStrategyDefinition = (): StrategyDefinition => {
  const ema: IndicatorSpec = { id: 'ema_20', type: 'EMA', params: { period: 20, source: 'close' } }
  const atr: IndicatorSpec = { id: 'atr_14', type: 'ATR', params: { period: 14 } }
  return {
    schemaVersion: 1,
    baseTimeframe: 'M15',
    supportedSymbols: ['EURUSD', 'GBPUSD'],
    indicators: [ema, atr],
    rules: {
      longEntry: {
        op: 'AND',
        children: [
          {
            op: 'PRICE_RELATION',
            priceField: 'close',
            priceOffset: 0,
            comparator: 'GT',
            target: { kind: 'indicator', indicatorId: 'ema_20', output: 'value', offset: 0 },
          },
        ],
      },
      shortEntry: null,
      longExit: null,
      shortExit: null,
    },
    conflictPolicy: 'skip',
  }
}

export const indexValidationErrorsByPath = (
  errors: DslValidationIssue[],
): Record<string, DslValidationIssue[]> => {
  const map: Record<string, DslValidationIssue[]> = {}
  for (const err of errors) {
    const path = err.path || 'root'
    if (!map[path]) map[path] = []
    map[path].push(err)
  }
  return map
}
