import { describe, expect, it } from 'vitest'
import {
  HELP_GLOSSARY,
  HELP_TOPICS,
  HELP_TOURS,
  TOUR_ROUTE_KEYS,
  helpMessages,
  resolveTourRouteKey,
} from '~/features/help'
import type { HelpTopicId } from '~/features/help'
import { useI18nStore } from '~/stores/i18n'
import { createPinia, setActivePinia } from 'pinia'

const REQUIRED_TOPIC_IDS: HelpTopicId[] = [
  // strategies (26)
  'sl_mode',
  'target_rr',
  'be_trigger_r',
  'trail_mode',
  'max_spread_to_sl_ratio',
  'is_oos_split',
  'embargo_bars',
  'expectancy_r',
  'sqn',
  'quantifiability_score',
  'in_sample_bias',
  'fast_period',
  'slow_period',
  'atr_period',
  'sl_atr_mult',
  'tp_atr_mult',
  'volume_lots',
  'point',
  'rsi_period',
  'oversold',
  'overbought',
  'box_start_utc',
  'box_end_utc',
  'trade_start_utc',
  'trade_end_utc',
  'sl_pips_cap',
  'higher_timeframe_ema',
  'session_range_box',
  'crosses_above',
  'lookback_offset',
  'warmup_bars',
  'custom_dsl_builder',
  'promotion_readiness',
  'price_relation',
  'atr_adjustment',
  'swing_pivot_structure',
  'fair_value_gap',
  'session_vwap',
  'atr_percentile_regime',
  'strategy_export_json',
  'broker_demo',
  'magic_number',
  'parity_drift',
  'live_risk_disclaimer',
  'no_auto_resume',
  // mt5 (5)
  'ingest_token',
  'allow_webrequest',
  'ea_heartbeat',
  'hedging_ticket',
  'allow_real_execution',
  // analytics (4)
  'profit_factor',
  'max_drawdown',
  'sharpe_sortino',
  'hourly_edge',
  // journal (4)
  'round_trip',
  'r_multiple',
  'behavioral_leaks',
  'evidence_grounding',
]

describe('help dictionary & tours EN/ES completeness', () => {
  it('covers all 38 required glossary topics with non-empty EN and ES translations', () => {
    expect(HELP_TOPICS.length).toBeGreaterThanOrEqual(REQUIRED_TOPIC_IDS.length)

    for (const id of REQUIRED_TOPIC_IDS) {
      const entry = HELP_GLOSSARY[id]
      expect(entry, `Missing glossary topic: ${id}`).toBeDefined()
      expect(entry.title.en.trim().length, `${id}.title.en`).toBeGreaterThan(2)
      expect(entry.title.es.trim().length, `${id}.title.es`).toBeGreaterThan(2)
      expect(entry.summary.en.trim().length, `${id}.summary.en`).toBeGreaterThan(10)
      expect(entry.summary.es.trim().length, `${id}.summary.es`).toBeGreaterThan(10)
      expect(entry.whyItMatters.en.trim().length, `${id}.whyItMatters.en`).toBeGreaterThan(10)
      expect(entry.whyItMatters.es.trim().length, `${id}.whyItMatters.es`).toBeGreaterThan(10)
      if (entry.formula) {
        expect(entry.formula.en.trim().length, `${id}.formula.en`).toBeGreaterThan(2)
        expect(entry.formula.es.trim().length, `${id}.formula.es`).toBeGreaterThan(2)
      }
      if (entry.example) {
        expect(entry.example.en.trim().length, `${id}.example.en`).toBeGreaterThan(5)
        expect(entry.example.es.trim().length, `${id}.example.es`).toBeGreaterThan(5)
      }
    }
  })

  it('provides complete EN and ES walkthrough steps for all 4 TourRouteKeys', () => {
    expect(TOUR_ROUTE_KEYS).toEqual(['strategies', 'mt5', 'analytics', 'journal'])

    for (const key of TOUR_ROUTE_KEYS) {
      const tour = HELP_TOURS[key]
      expect(tour, `Missing tour: ${key}`).toBeDefined()
      expect(tour.title.en.trim().length).toBeGreaterThan(3)
      expect(tour.title.es.trim().length).toBeGreaterThan(3)
      expect(tour.description.en.trim().length).toBeGreaterThan(10)
      expect(tour.description.es.trim().length).toBeGreaterThan(10)
      expect(tour.steps.length).toBeGreaterThanOrEqual(3)

      for (const step of tour.steps) {
        expect(step.id).toBeTruthy()
        expect(step.targetSelector).toMatch(/^\[data-help-id="[a-z0-9-]+"\]$/)
        expect(step.title.en.trim().length).toBeGreaterThan(3)
        expect(step.title.es.trim().length).toBeGreaterThan(3)
        expect(step.body.en.trim().length).toBeGreaterThan(10)
        expect(step.body.es.trim().length).toBeGreaterThan(10)
        if (step.topicId) {
          expect(HELP_GLOSSARY[step.topicId]).toBeDefined()
        }
      }
    }
  })

  it('has strict EN/ES key parity in helpMessages and spreads into i18n store', () => {
    const enKeys = Object.keys(helpMessages.en).sort()
    const esKeys = Object.keys(helpMessages.es).sort()
    expect(enKeys).toEqual(esKeys)

    for (const key of enKeys) {
      const k = key as keyof typeof helpMessages.en
      expect(helpMessages.en[k].trim().length, `${key}.en`).toBeGreaterThan(0)
      expect(helpMessages.es[k].trim().length, `${key}.es`).toBeGreaterThan(0)
    }

    setActivePinia(createPinia())
    const i18n = useI18nStore()
    for (const key of enKeys) {
      expect(i18n.t(key)).not.toBe(key)
    }
    i18n.setLocale('es')
    for (const key of esKeys) {
      expect(i18n.t(key)).not.toBe(key)
    }
  })

  it('maps routes accurately including /journal -> analytics and /trades -> journal', () => {
    expect(resolveTourRouteKey('/strategies')).toBe('strategies')
    expect(resolveTourRouteKey('/mt5')).toBe('mt5')
    expect(resolveTourRouteKey('/journal')).toBe('analytics')
    expect(resolveTourRouteKey('/analytics')).toBe('analytics')
    expect(resolveTourRouteKey('/trades')).toBe('journal')
    expect(resolveTourRouteKey('/journal/')).toBe('analytics')
    expect(resolveTourRouteKey('/trades?page=2')).toBe('journal')
    expect(resolveTourRouteKey('/login')).toBeNull()
    expect(resolveTourRouteKey('/upload')).toBeNull()
  })
})
