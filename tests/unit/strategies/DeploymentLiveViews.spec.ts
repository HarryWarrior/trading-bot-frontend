import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import * as strategyViewModule from '~/features/strategies/composables/strategyView'
import type { Deployment, ParityDriftReport } from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readStrategyComp = (name: string) =>
  readFileSync(join(root, 'features', 'strategies', 'components', `${name}.vue`), 'utf-8')

const AppBadgeStub = {
  props: ['variant', 'size', 'dot'],
  template: '<span class="app-badge" :data-variant="variant"><slot /></span>',
}

const AppButtonStub = {
  props: ['variant', 'size', 'loading', 'disabled', 'type'],
  emits: ['click'],
  template: '<button :type="type || \'button\'" :disabled="disabled || loading" @click="$emit(\'click\', $event)"><slot name="startIcon" /><slot /><slot name="endIcon" /></button>',
}

const AppInputStub = {
  props: ['modelValue', 'label', 'type', 'size', 'placeholder', 'disabled', 'hint', 'min', 'max', 'step'],
  emits: ['update:modelValue'],
  template: '<div><label>{{ label }}</label><input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /></div>',
}

const AppEmptyStateStub = {
  props: ['title', 'description'],
  template: '<div class="app-empty-state"><h3>{{ title }}</h3><p>{{ description }}</p></div>',
}

function compileSfc(source: string, id: string, extra: Record<string, unknown> = {}) {
  const { descriptor } = parse(source)
  const compiled = compileScript(descriptor, { id, inlineTemplate: true })
  const js = transformSync(compiled.content, { loader: 'ts', format: 'cjs' }).code
  const mod: { exports: Record<string, any> } = { exports: {} }
  const customRequire = (dep: string): any => {
    if (dep === 'vue') return Vue
    if (dep === 'lucide-vue-next') return Lucide
    if (dep === '~/composables/useI18n') {
      return {
        useI18n: () => ({
          locale: Vue.ref('en'),
          t: (k: string) => (strategiesMessages.en as Record<string, string>)[k] ?? k,
        }),
      }
    }
    if (dep === '~/features/help') {
      return {
        useContextualHelp: () => ({
          getTooltipProps: (topicId: string) => ({ title: topicId, body: topicId, topicId }),
          openGlossary: vi.fn(),
        }),
      }
    }
    if (dep === '../composables/strategyView') {
      return strategyViewModule
    }
    if (dep === '../stores/strategies') {
      return {
        isPromotionEligible: (d: Deployment) =>
          d.mode === 'broker_demo' && d.paperTradesCount >= d.minPaperTrades && !d.hasUnresolvedMismatch,
      }
    }
    if (dep === './MandateConfirmModal.vue') return { template: '<div />' }
    if (dep === './LivePromotionModal.vue') return { template: '<div />' }
    if (dep === './StrategyPipelineStepper.vue') return { template: '<div />' }
    if (dep === './DeploymentPositionsTable.vue') return extra.DeploymentPositionsTable
    if (dep === './DeploymentParityCard.vue') return extra.DeploymentParityCard
    if (dep === './AppButton.vue') return AppButtonStub
    if (dep === './AppBadge.vue') return AppBadgeStub
    throw new Error(`Unexpected import in ${id}: ${dep}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

const DeploymentPositionsTable = compileSfc(readStrategyComp('DeploymentPositionsTable'), 'DeploymentPositionsTable')
const DeploymentParityCard = compileSfc(readStrategyComp('DeploymentParityCard'), 'DeploymentParityCard')
const DeploymentPanel = compileSfc(readStrategyComp('DeploymentPanel'), 'DeploymentPanel', {
  DeploymentPositionsTable,
  DeploymentParityCard,
})

const globalStubs = {
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppEmptyState: AppEmptyStateStub,
  AppHelpTooltip: { props: ['topicId', 'title', 'body'], template: '<span class="help-tip" :data-topic="topicId" />' },
}

const makeLiveDeployment = (overrides: Partial<Deployment> = {}): Deployment => ({
  id: 'dep-live-1',
  name: 'Gold Live Real Bot',
  strategyId: 's-1',
  strategyVersionId: 'v-2',
  strategyKind: 'custom_dsl',
  templateKey: null,
  symbol: 'XAUUSD',
  canonicalSymbol: 'XAUUSD',
  brokerSymbol: 'GOLD.pro',
  timeframe: 'H1',
  accountRef: '111@Broker-Real',
  sourceDemoAccountRef: '222@Broker-Demo',
  mode: 'live',
  status: 'paused',
  magicNumber: 245678,
  baselineBacktestRunId: 'run-1',
  requiresManualResume: true,
  liveDisclaimerVersion: '2026-12-v1',
  liveDisclaimerAcceptedAt: '2026-12-21T10:30:00Z',
  liveMaxConsecutiveLosses: 5,
  minPaperTrades: 20,
  paperTradesCount: 24,
  dailyRealizedLossUsd: 120.5,
  openPositions: [],
  pendingCommands: [],
  activeMandateId: 'man-1',
  hasUnresolvedMismatch: false,
  lastBarTime: '2026-12-21T11:00:00Z',
  lastError: null,
  createdAt: '2026-12-21T09:00:00Z',
  updatedAt: '2026-12-21T11:00:00Z',
  ...overrides,
})

const makeParity = (unpricedClosuresCount: number): ParityDriftReport => ({
  deploymentId: 'dep-live-1',
  baselineBacktestRunId: 'run-1',
  status: 'in_sync',
  sufficientSample: true,
  unpricedClosuresCount,
  baseline: null,
  actual: {
    trades: 24,
    winRatePct: 58.33,
    avgR: 0.41,
    expectancyR: 0.41,
    profitFactor: 1.75,
    avgSpreadPoints: 18,
    avgSlippagePoints: 2,
    fillRatePct: 100,
    returnPct: 5.2,
    maxDrawdownPct: 2.1,
  },
})

describe('Spec 018 DeploymentLiveViews', () => {
  it('renders LIVE REAL lineage, disclaimer metadata, requiresManualResume banner, Resume Live, positions table, and parity unpriced warning', async () => {
    const wrapper = mount(DeploymentPanel, {
      props: {
        strategies: [],
        deployments: [makeLiveDeployment()],
        selectedEvents: [],
        chainValid: true,
        lastMismatches: [],
        capabilities: null,
        dataQuality: { isStale: false, ageSeconds: 0, reason: '' },
        runningAction: false,
        killSwitchActive: false,
        parityByDeployment: { 'dep-live-1': makeParity(3) },
      },
      global: { stubs: globalStubs },
    })

    // Lineage badge sourceDemoAccountRef -> accountRef
    const lineage = wrapper.find('[data-testid="live-lineage-dep-live-1"]')
    expect(lineage.exists()).toBe(true)
    expect(lineage.text()).toContain('222@Broker-Demo')
    expect(lineage.text()).toContain('111@Broker-Real')

    // Disclaimer version & max consecutive losses metadata
    expect(wrapper.text()).toContain('2026-12-v1')
    expect(wrapper.text()).toContain('2026-12-21 10:30 UTC')
    expect(wrapper.text()).toContain('5')

    // requiresManualResume warning banner + Resume Live button
    expect(wrapper.find('[data-testid="manual-resume-banner-dep-live-1"]').exists()).toBe(true)
    const resumeBtn = wrapper.find('[data-testid="resume-live-dep-live-1"]')
    expect(resumeBtn.exists()).toBe(true)
    expect((resumeBtn.element as HTMLButtonElement).disabled).toBe(false)
    await resumeBtn.trigger('click')
    expect(wrapper.emitted('resume-live')?.[0]).toEqual(['dep-live-1'])

    // Emergency Flatten available for LIVE
    expect(wrapper.find('[data-testid="flatten-dep-live-1"]').exists()).toBe(true)

    // Positions table & Parity card rendered even with 0 open positions for LIVE
    expect(wrapper.find('[data-testid="deployment-positions-table"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="deployment-parity-card"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="parity-unpriced-closures-warning"]').text()).toContain('3')
  })

  it('disables Resume Live when global killSwitchActive is true and hides unpriced warning when 0', () => {
    const wrapper = mount(DeploymentPanel, {
      props: {
        strategies: [],
        deployments: [makeLiveDeployment()],
        selectedEvents: [],
        chainValid: true,
        lastMismatches: [],
        capabilities: null,
        dataQuality: { isStale: false, ageSeconds: 0, reason: '' },
        runningAction: false,
        killSwitchActive: true,
        parityByDeployment: { 'dep-live-1': makeParity(0) },
      },
      global: { stubs: globalStubs },
    })

    const resumeBtn = wrapper.find('[data-testid="resume-live-dep-live-1"]')
    expect((resumeBtn.element as HTMLButtonElement).disabled).toBe(true)
    expect(wrapper.find('[data-testid="parity-unpriced-closures-warning"]').exists()).toBe(false)
  })
})
