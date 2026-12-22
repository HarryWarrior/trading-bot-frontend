import type { ExecutionGuards, MarketRegime, RiskConfig, StrategyKind } from './index'

export const DSL_TIMEFRAMES = ['M5', 'M15', 'M30', 'H1', 'H4', 'D1'] as const
export type DslTimeframe = (typeof DSL_TIMEFRAMES)[number]

export const INDICATOR_TYPES = [
  'EMA',
  'SMA',
  'RSI',
  'ATR',
  'ADX',
  'BollingerBands',
  'DonchianChannel',
  'MACD',
  'SessionRangeBox',
  'HigherTimeframeEMA',
  'SwingPivotStructure',
  'FairValueGap',
  'SessionVWAP',
  'AtrPercentileRegime',
] as const
export type IndicatorType = (typeof INDICATOR_TYPES)[number]

export type PriceField = 'open' | 'high' | 'low' | 'close'
export type PriceComparator = 'GT' | 'LT' | 'GTE' | 'LTE'

export type ConditionOp =
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'GT'
  | 'LT'
  | 'CROSSES_ABOVE'
  | 'CROSSES_BELOW'
  | 'BETWEEN'
  | 'IN_SESSION_UTC'
  | 'PRICE_RELATION'

export interface IndicatorSpec {
  id: string
  type: IndicatorType
  params: Record<string, string | number>
}

export interface AtrAdjustment {
  atrIndicatorId: string
  multiplier: number
}

export interface PriceFieldOperand {
  kind: 'price'
  field: PriceField
  offset: number
  atrAdjustment?: AtrAdjustment | null
}

export interface IndicatorOutputOperand {
  kind: 'indicator'
  indicatorId: string
  output: string
  offset: number
  atrAdjustment?: AtrAdjustment | null
}

export interface ConstantOperand {
  kind: 'constant'
  value: number
  atrAdjustment?: AtrAdjustment | null
}

export type Operand = PriceFieldOperand | IndicatorOutputOperand | ConstantOperand

export interface AndConditionNode {
  op: 'AND'
  children: ConditionNode[]
}

export interface OrConditionNode {
  op: 'OR'
  children: ConditionNode[]
}

export interface NotConditionNode {
  op: 'NOT'
  child: ConditionNode
}

export interface BinaryComparisonNode {
  op: 'GT' | 'LT' | 'CROSSES_ABOVE' | 'CROSSES_BELOW'
  left: Operand
  right: Operand
}

export interface BetweenConditionNode {
  op: 'BETWEEN'
  target: Operand
  min: Operand
  max: Operand
}

export interface InSessionUtcConditionNode {
  op: 'IN_SESSION_UTC'
  startHourUtc: number
  endHourUtc: number
}

export interface PriceRelationConditionNode {
  op: 'PRICE_RELATION'
  priceField: PriceField
  priceOffset: number
  comparator: PriceComparator
  target: Operand
}

export type ConditionNode =
  | AndConditionNode
  | OrConditionNode
  | NotConditionNode
  | BinaryComparisonNode
  | BetweenConditionNode
  | InSessionUtcConditionNode
  | PriceRelationConditionNode

export interface StrategyRules {
  longEntry: ConditionNode | null
  shortEntry: ConditionNode | null
  longExit: ConditionNode | null
  shortExit: ConditionNode | null
}

export interface StrategyDefinition {
  schemaVersion: 1
  baseTimeframe: DslTimeframe
  supportedSymbols: string[]
  indicators: IndicatorSpec[]
  rules: StrategyRules
  conflictPolicy: 'skip'
}

export interface BuilderIndicatorParamSchema {
  type: 'int' | 'float' | 'enum' | string
  min?: number
  max?: number
  default?: string | number
  options?: string[]
}

export interface BuilderIndicatorSpec {
  type: IndicatorType
  label: string
  helpTopicId: string
  paramsSchema: Record<string, BuilderIndicatorParamSchema>
  outputs: string[]
  warmupFormulaDesc: string
}

export interface BuilderOperatorSpec {
  op: ConditionOp
  label: string
  category: 'logical' | 'comparison' | 'temporal'
  helpTopicId: string
  arity: string
}

export interface BuilderLimits {
  maxIndicators: number
  maxAstDepth: number
  maxAstNodes: number
  maxLookbackOffset: number
}

export interface StarterBlueprint {
  key: string
  name: string
  description: string
  marketRegime: MarketRegime | string
  recommendedSymbols: string[]
  recommendedTimeframe: DslTimeframe
  rationale: string
  definition: StrategyDefinition
  riskConfig: RiskConfig | null
  executionGuards: ExecutionGuards | null
}

export interface StrategyBuilderCatalog {
  indicators: BuilderIndicatorSpec[]
  operators: BuilderOperatorSpec[]
  timeframes: DslTimeframe[]
  limits: BuilderLimits
  blueprints: StarterBlueprint[]
}

export interface DslValidationIssue {
  path: string
  code: string
  message: string
}

export interface StrategyDslValidation {
  valid: boolean
  warmupBars: number
  definitionSha256: string | null
  nodeCount: number
  astDepth: number
  warnings: string[]
  errors: DslValidationIssue[]
  ruleSummaryEn: string
  ruleSummaryEs: string
}

export interface PromotionGateCheck {
  key: string
  label: string
  passed: boolean
  detail: string
}

export interface PromotionReadiness {
  strategyId: string
  versionId: string
  definitionSha256: string | null
  matchedRunId: string | null
  paperReady: boolean
  liveReady: boolean
  checks: PromotionGateCheck[]
  blockingReasons: string[]
}

export interface StrategyConfigExportStrategy {
  id: string
  name: string
  description: string | null
  kind: StrategyKind
  templateKey: string | null
  blueprintKey: string | null
}

export interface StrategyConfigExportVersion {
  id: string
  versionNumber: number
  causalityMode: string
  notes: string | null
  params: Record<string, unknown>
  definition: StrategyDefinition | null
  definitionSha256: string | null
  warmupBars: number
  riskConfig: RiskConfig | null
  executionGuards: ExecutionGuards | null
}

export interface StrategyConfigExport {
  exportSchemaVersion: number
  exportedAt: string
  strategy: StrategyConfigExportStrategy
  version: StrategyConfigExportVersion
  ruleSummaryEn: string
  ruleSummaryEs: string
}
