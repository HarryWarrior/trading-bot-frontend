import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HELP_TOURS, TOUR_ROUTE_KEYS } from '~/features/help'

const root = join(__dirname, '..', '..', '..')
const read = (...parts: string[]) => readFileSync(join(root, ...parts), 'utf-8')

describe('contextual help cross-page wiring', () => {
  it('mounts HelpHeaderTrigger, HelpGlossaryDrawer, and HelpTutorialTour in layouts/default.vue', () => {
    const layout = read('layouts', 'default.vue')
    expect(layout).toContain('<HelpHeaderTrigger')
    expect(layout).toContain('<HelpGlossaryDrawer')
    expect(layout).toContain('<HelpTutorialTour')
  })

  it('mounts HelpFirstVisitBanner on all 4 target pages with aligned route keys', () => {
    expect(read('pages', 'strategies', 'index.vue')).toContain('<HelpFirstVisitBanner route-key="strategies"')
    expect(read('pages', 'strategies', 'builder.vue')).toContain('<HelpFirstVisitBanner route-key="strategies"')
    expect(read('pages', 'mt5.vue')).toContain('<HelpFirstVisitBanner route-key="mt5"')
    expect(read('pages', 'journal.vue')).toContain('<HelpFirstVisitBanner route-key="analytics"')
    expect(read('pages', 'trades.vue')).toContain('<HelpFirstVisitBanner route-key="journal"')
  })

  it('ensures every tour step data-help-id selector exists in the corresponding target feature/page templates', () => {
    const sourcesByTour: Record<string, string> = {
      strategies: [
        read('pages', 'strategies', 'index.vue'),
        read('features', 'strategies', 'components', 'StrategyCatalogPanel.vue'),
        read('features', 'strategies', 'components', 'BacktestRunPanel.vue'),
        read('features', 'strategies', 'components', 'DeploymentPanel.vue'),
      ].join('\n'),
      mt5: [
        read('pages', 'mt5.vue'),
        read('features', 'mt5-connection', 'components', 'Mt5BridgeTokenPanel.vue'),
        read('features', 'mt5-connection', 'components', 'Mt5BridgeEaDownload.vue'),
        read('features', 'mt5-connection', 'components', 'Mt5BridgeSetupSteps.vue'),
        read('features', 'mt5-connection', 'components', 'Mt5BridgeAccountList.vue'),
      ].join('\n'),
      analytics: [
        read('pages', 'journal.vue'),
        read('features', 'analytics', 'components', 'AnalyticsDashboard.vue'),
        read('features', 'analytics', 'components', 'KpiGrid.vue'),
      ].join('\n'),
      journal: [
        read('pages', 'trades.vue'),
        read('features', 'journal', 'components', 'TradesPanel.vue'),
      ].join('\n'),
    }

    for (const key of TOUR_ROUTE_KEYS) {
      const bundle = sourcesByTour[key]
      for (const step of HELP_TOURS[key].steps) {
        const match = step.targetSelector.match(/^\[data-help-id="([a-z0-9-]+)"\]$/)
        expect(match, `Invalid selector ${step.targetSelector}`).not.toBeNull()
        const id = match![1]
        expect(bundle, `Missing data-help-id="${id}" in ${key} templates`).toContain(`data-help-id="${id}"`)
      }
      expect(bundle).toContain('<AppHelpTooltip')
      expect(bundle).toContain('@learn-more="openGlossary"')
    }
  })

  it('keeps HelpGlossaryDrawer 300ms debounced and Escape-dismissible without v-html', () => {
    const drawer = read('features', 'help', 'components', 'HelpGlossaryDrawer.vue')
    expect(drawer).toContain('300')
    expect(drawer).toContain('Escape')
    expect(drawer).not.toContain('v-html')
  })
})
