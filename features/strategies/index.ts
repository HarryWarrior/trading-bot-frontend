export { strategiesApi } from './api/strategiesApi'
export { backtesterApi } from './api/backtesterApi'
export { executionApi } from './api/executionApi'
export { useStrategiesStore, isPromotionEligible, DEFAULT_TRADES_PAGE_SIZE } from './stores/strategies'
export { useKillSwitchStore } from './stores/killSwitch'
export { useStrategies } from './composables/useStrategies'
export { useKillSwitch } from './composables/useKillSwitch'
export { useQuoteStream, evaluateQuoteStaleness, resolveQuoteWsUrl } from './composables/useQuoteStream'
export {
  strategyErrorKey,
  deploymentStatusVariant,
  resolveMarketRegimeVariant,
  createDefaultRiskConfig,
  createDefaultExecutionGuards,
  createDefaultValidationConfig,
  buildTradeContextCacheKey,
  formatNullableMetric,
  BACKTEST_DATE_PRESETS,
  computeBacktestDatePreset,
  toDateOnly,
} from './composables/strategyView'
export type { BacktestDatePreset } from './composables/strategyView'
export type * from './types'
