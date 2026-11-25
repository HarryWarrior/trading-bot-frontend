import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import { STRATEGY_ERROR_CODES, deploymentStatusVariant, strategyErrorKey } from '~/features/strategies/composables/strategyView'
import { evaluateQuoteStaleness } from '~/features/strategies/composables/useQuoteStream'

const root = join(__dirname, '..', '..', '..')
const read = (...p: string[]) => readFileSync(join(root, ...p), 'utf-8')
const component = (name: string) => read('features', 'strategies', 'components', `${name}.vue`)

describe('dev proxy & i18n', () => {
  it('routes strategies (8006), backtester (8007), and execution (8008) in nuxt.config.ts', () => {
    const cfg = read('nuxt.config.ts')
    expect(cfg).toContain('/api/v1/strategies')
    expect(cfg).toContain('localhost:8006')
    expect(cfg).toContain('/api/v1/backtester')
    expect(cfg).toContain('localhost:8007')
    expect(cfg).toContain('/api/v1/execution')
    expect(cfg).toContain('localhost:8008')
  })

  it('has full en/es parity for strategiesMessages and error mapping', () => {
    const enKeys = Object.keys(strategiesMessages.en)
    const esKeys = Object.keys(strategiesMessages.es)
    expect(enKeys).toEqual(esKeys)
    for (const code of [...STRATEGY_ERROR_CODES, 'OTHER', null]) {
      const k = strategyErrorKey(code)
      expect(strategiesMessages.en[k as keyof typeof strategiesMessages.en]).toBeTruthy()
      expect(strategiesMessages.es[k as keyof typeof strategiesMessages.es]).toBeTruthy()
    }
    expect(deploymentStatusVariant('live_running')).toBe('success')
    expect(deploymentStatusVariant('reconciling')).toBe('warning')
    expect(deploymentStatusVariant('halted')).toBe('danger')
  })

  it('evaluates market feed staleness fail-closed when tick exceeds limit', () => {
    const now = Date.parse('2026-03-02T12:05:00Z')
    expect(evaluateQuoteStaleness('2026-03-02T12:04:00Z', now, 180).isStale).toBe(false)
    expect(evaluateQuoteStaleness('2026-03-02T12:00:00Z', now, 180).isStale).toBe(true)
  })
})

describe('strategies UI safety and hexagonal rules', () => {
  it('BacktestRunPanel highlights ambiguous intra-bar count, reconciliation, and Plotly equity curve', () => {
    const panel = component('BacktestRunPanel')
    expect(panel).toContain('ambiguousBarsCount')
    expect(panel).toContain('reconciliationOk')
    expect(panel).toContain('plotly.js-dist-min')
    expect(panel).toContain('<AppMetricCard')
    expect(panel).toContain('<AppBadge')
  })

  it('MandateConfirmModal and DeploymentPanel enforce promotion gate, BookMismatch, and stale banners', () => {
    const depPanel = component('DeploymentPanel')
    expect(depPanel).toContain('<MandateConfirmModal')
    expect(depPanel).toContain('hasUnresolvedMismatch')
    expect(depPanel).toContain('dataQuality.isStale')
    expect(depPanel).toContain('chainValid')
    expect(depPanel).toContain('isPromotionEligible')

    const modal = component('MandateConfirmModal')
    expect(modal).toContain('<AppModal')
    expect(modal).toContain(':close-on-backdrop="false"')
    expect(modal).toContain("consentPhrase.value.trim() === 'promote-live'")
  })

  it('GlobalKillSwitchControl requires explicit confirmation before haltAll and AppHeader stays feature-agnostic', () => {
    const header = read('components', 'Common', 'AppHeader.vue')
    expect(header).toContain('<slot name="actions"')
    expect(header).not.toContain('~/features')

    const layout = read('layouts', 'default.vue')
    expect(layout).toContain('<GlobalKillSwitchControl')

    const sidebar = read('components', 'Common', 'AppSidebar.vue')
    expect(sidebar).toContain("'/strategies'")
    expect(sidebar).toContain("'nav.strategies'")

    const ks = component('GlobalKillSwitchControl')
    expect(ks).toContain('<AppModal')
    expect(ks).toContain('haltAll')
    expect(ks).toContain('HALT')
  })
})
