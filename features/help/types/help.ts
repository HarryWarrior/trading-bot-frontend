export type HelpLocale = 'en' | 'es'

export interface HelpLocaleCopy {
  en: string
  es: string
}

export type HelpTopicCategory = 'strategies' | 'mt5' | 'analytics' | 'journal'

export type TourRouteKey = 'strategies' | 'mt5' | 'analytics' | 'journal'

export type HelpTopicId =
  | 'sl_mode'
  | 'target_rr'
  | 'be_trigger_r'
  | 'trail_mode'
  | 'max_spread_to_sl_ratio'
  | 'is_oos_split'
  | 'embargo_bars'
  | 'expectancy_r'
  | 'sqn'
  | 'quantifiability_score'
  | 'in_sample_bias'
  | 'fast_period'
  | 'slow_period'
  | 'atr_period'
  | 'sl_atr_mult'
  | 'tp_atr_mult'
  | 'volume_lots'
  | 'point'
  | 'rsi_period'
  | 'oversold'
  | 'overbought'
  | 'box_start_utc'
  | 'box_end_utc'
  | 'trade_start_utc'
  | 'trade_end_utc'
  | 'sl_pips_cap'
  | 'higher_timeframe_ema'
  | 'session_range_box'
  | 'crosses_above'
  | 'lookback_offset'
  | 'warmup_bars'
  | 'custom_dsl_builder'
  | 'promotion_readiness'
  | 'price_relation'
  | 'atr_adjustment'
  | 'swing_pivot_structure'
  | 'fair_value_gap'
  | 'session_vwap'
  | 'atr_percentile_regime'
  | 'strategy_export_json'
  | 'broker_demo'
  | 'magic_number'
  | 'parity_drift'
  | 'live_risk_disclaimer'
  | 'no_auto_resume'
  | 'multi_market_backtest'
  | 'ingest_token'
  | 'allow_webrequest'
  | 'ea_heartbeat'
  | 'hedging_ticket'
  | 'allow_real_execution'
  | 'profit_factor'
  | 'max_drawdown'
  | 'sharpe_sortino'
  | 'hourly_edge'
  | 'round_trip'
  | 'r_multiple'
  | 'behavioral_leaks'
  | 'evidence_grounding'

export interface HelpTopicEntry {
  id: HelpTopicId
  category: HelpTopicCategory
  title: HelpLocaleCopy
  summary: HelpLocaleCopy
  whyItMatters: HelpLocaleCopy
  formula?: HelpLocaleCopy
  example?: HelpLocaleCopy
}

export interface LocalizedHelpTopic {
  id: HelpTopicId | string
  category: HelpTopicCategory | 'general'
  title: string
  summary: string
  whyItMatters: string
  formula?: string
  example?: string
  isFallback?: boolean
}

export interface TutorialStep {
  id: string
  targetSelector: string
  title: HelpLocaleCopy
  body: HelpLocaleCopy
  topicId?: HelpTopicId
}

export interface HelpTourDefinition {
  routeKey: TourRouteKey
  title: HelpLocaleCopy
  description: HelpLocaleCopy
  steps: TutorialStep[]
}

export interface PersistedHelpState {
  completedTours: TourRouteKey[]
  dismissedBanners: TourRouteKey[]
}
