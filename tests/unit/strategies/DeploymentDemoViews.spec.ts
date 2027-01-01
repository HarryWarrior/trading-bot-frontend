import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import { mt5Messages } from '~/features/mt5-connection/composables/messages'
import * as strategyViewModule from '~/features/strategies/composables/strategyView'
import * as bridgeViewModule from '~/features/mt5-connection/composables/bridgeView'
import type { Deployment, ParityDriftReport, RiskConfig } from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readStrategyComp = (name: string) =>
  readFileSync(join(root, 'features', 'strategies', 'components', `${name}.vue`), 'utf-8')
const readMt5Comp = (name: string) =>
  readFileSync(join(root, 'features', 'mt5-connection', 'components', `${name}.vue`), 'utf-8')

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
          t: (k: string) =>
            (strategiesMessages.en as Record<string, string>)[k] ??
            (mt5Messages.en as Record<string, string>)[k] ??
            k,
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
    if (dep === '../composables/bridgeView') {
      return bridgeViewModule
    }
    if (dep === '../stores/strategies') {
      return {
        isPromotionEligible: (d: Deployment) =>
          d.mode === 'broker_demo' && d.paperTradesCount >= d.minPaperTrades && !d.hasUnresolvedMismatch,
      }
    }
    if (dep === './MandateConfirmModal.vue') return { template: '<div />' }
    if (dep === './LivePromotionModal.vue') return { template: '<div />' }
    if (dep === './StrategyPipelineStepper.vue') return { template: '<div data-testid="strategy-pipeline-stepper" />' }
    if (dep === './DeploymentPositionsTable.vue') return extra.DeploymentPositionsTable ?? DeploymentPositionsTable
    if (dep === './DeploymentParityCard.vue') return extra.DeploymentParityCard ?? DeploymentParityCard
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
const Mt5BridgeSetupSteps = compileSfc(readMt5Comp('Mt5BridgeSetupSteps'), 'Mt5BridgeSetupSteps')

const globalStubs = {
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppEmptyState: AppEmptyStateStub,
  AppHelpTooltip: { props: ['topicId', 'title', 'body'], template: '<span class="help-tip" :data-topic="topicId" />' },
}

const makeRisk = (overrides: Partial<RiskConfig> = {}): RiskConfig => ({
  slMode: 'atr_multiple',
  slAtrMult: 1.5,
  slPips: null,
  tpMode: 'rr_multiple',
  targetRr: 2.5,
  tpAtrMult: null,
  tpPips: null,
  sizingMode: 'risk_pct_equity',
  fixedLots: null,
  riskPct: 1.0,
  riskUsd: null,
  beTriggerR: 1.25,
  beOffsetPips: 1,
  trailMode: 'atr',
  trailAtrMult: 1.75,
  trailRMult: null,
  ...overrides,
})

const makeDeployment = (overrides: Partial<Deployment> = {}): Deployment => ({
  id: 'dep-1',
  name: 'Gold SMC Demo',
  strategyId: 's-1',
  strategyVersionId: 'v-1',
  strategyKind: 'custom_dsl',
  templateKey: null,
  symbol: 'XAUUSD',
  canonicalSymbol: 'XAUUSD',
  brokerSymbol: 'GOLD',
  timeframe: 'H1',
  accountRef: '222@Broker-Demo',
  mode: 'broker_demo',
  status: 'demo_running',
  magicNumber: 245678,
  baselineBacktestRunId: 'run-1',
  riskConfig: makeRisk(),
  executionGuards: null,
  requiredWarmupBars: 160,
  requiredHtfTimeframes: ['H4'],
  allowMinLotFloorOverride: false,
  demoMandate: null,
  positionStates: [
    {
      deploymentId: 'dep-1',
      positionTicket: 99001,
      symbol: 'GOLD',
      side: 'BUY',
      volumeLots: 0.15,
      entryPrice: 2650.5,
      initialSl: 2635.0,
      initialRiskDist: 15.5,
      currentSl: 2651.5,
      currentTp: 2689.25,
      unrealizedPnlUsd: 64.25,
      beTriggered: true,
      beTriggeredAt: '2026-12-18T11:00:00Z',
      lastModifyCommandId: 'cmd-1',
    },
  ],
  consecutiveLosses: 0,
  simPaperTradesCount: 0,
  minPaperTrades: 20,
  paperTradesCount: 20,
  dailyRealizedLossUsd: 0,
  openPositions: [
    { positionTicket: 99001, symbol: 'GOLD', side: 'BUY', volumeLots: 0.15, entryPrice: 2650.5, sl: 2651.5, tp: 2689.25 },
  ],
  pendingCommands: [],
  activeMandateId: null,
  hasUnresolvedMismatch: false,
  lastBarTime: '2026-12-18T11:00:00Z',
  lastEvaluatedBarTime: '2026-12-18T11:00:00Z',
  lastManagedAt: '2026-12-18T11:05:00Z',
  lastError: null,
  runnerError: null,
  createdAt: '2026-12-18T10:00:00Z',
  updatedAt: '2026-12-18T11:05:00Z',
  ...overrides,
})

describe('Spec 016 DeploymentDemoViews, EA v2.1 setup, and strict EN/ES parity', () => {
  it('DeploymentPositionsTable renders open positions and dynamic BE Active / ATR Trail / R-Trail badges from RiskConfig', async () => {
    const dep = makeDeployment()
    const wrapper = mount(DeploymentPositionsTable, {
      props: { deployment: dep },
      global: { stubs: globalStubs },
    })

    expect(wrapper.text()).toContain('99001')
    expect(wrapper.text()).toContain('GOLD')
    expect(wrapper.text()).toContain('+$64.25')
    expect(wrapper.text()).toContain('BE Active')
    expect(wrapper.text()).toContain('ATR Trail')
    expect(wrapper.text()).toContain('1.75')

    // Switch dynamically to r_multiple trail without BE triggered
    await wrapper.setProps({
      deployment: makeDeployment({
        riskConfig: makeRisk({ trailMode: 'r_multiple', trailAtrMult: null, trailRMult: 1.5 }),
        positionStates: [
          {
            deploymentId: 'dep-1',
            positionTicket: 99002,
            symbol: 'GOLD',
            side: 'SELL',
            volumeLots: 0.1,
            entryPrice: 2660.0,
            initialSl: 2675.0,
            initialRiskDist: 15.0,
            currentSl: 2675.0,
            currentTp: 2630.0,
            unrealizedPnlUsd: -12.5,
            beTriggered: false,
            beTriggeredAt: null,
            lastModifyCommandId: null,
          },
        ],
      }),
    })
    expect(wrapper.text()).toContain('R-Trail')
    expect(wrapper.text()).toContain('1.5')
    expect(wrapper.text()).not.toContain('BE Active')
  })

  it('DeploymentParityCard renders "—" when 0 closed demo trades or null metrics exist, and renders comparison when populated', async () => {
    const zeroReport: ParityDriftReport = {
      deploymentId: 'dep-1',
      baselineBacktestRunId: 'run-1',
      status: 'in_sync',
      sufficientSample: false,
      unpricedClosuresCount: 0,
      baseline: {
        trades: 40,
        winRatePct: 55.0,
        avgR: 0.45,
        expectancyR: 0.45,
        profitFactor: 1.9,
        avgSpreadPoints: 18,
        avgSlippagePoints: 2,
        fillRatePct: null,
        returnPct: 14.2,
        maxDrawdownPct: 4.5,
      },
      actual: {
        trades: 0,
        winRatePct: null,
        avgR: null,
        expectancyR: null,
        profitFactor: null,
        avgSpreadPoints: null,
        avgSlippagePoints: null,
        fillRatePct: null,
        returnPct: null,
        maxDrawdownPct: null,
      },
    }

    const wrapper = mount(DeploymentParityCard, {
      props: { parity: zeroReport, loading: false },
      global: { stubs: globalStubs },
    })

    expect(wrapper.text()).toContain('In Sync')
    expect(wrapper.text()).toContain('40')
    expect(wrapper.text()).toContain('—')

    await wrapper.setProps({
      parity: {
        ...zeroReport,
        status: 'high_drift',
        sufficientSample: true,
        actual: {
          trades: 22,
          winRatePct: 40.91,
          avgR: -0.15,
          expectancyR: -0.15,
          profitFactor: 0.85,
          avgSpreadPoints: 34,
          avgSlippagePoints: 6,
          fillRatePct: 95.45,
          returnPct: -3.2,
          maxDrawdownPct: 6.1,
        },
      },
    })
    expect(wrapper.text()).toContain('High Drift')
    expect(wrapper.text()).toContain('40.91%')

    await wrapper.find('[data-testid="refresh-parity-btn"]').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('DeploymentPanel renders SIM PAPER / MT5 DEMO / LIVE REAL badges, magicNumber, Emergency Flatten, template+DSL readiness, and D1 Promote gate', async () => {
    const simPaperDep = makeDeployment({
      id: 'dep-sim',
      name: 'Sim Bot',
      strategyKind: 'template',
      templateKey: 'ema_atr_trend',
      mode: 'paper',
      status: 'paper_running',
      magicNumber: null,
      paperTradesCount: 25,
      minPaperTrades: 20,
      positionStates: [],
      openPositions: [],
    })
    const demoDep = makeDeployment({
      id: 'dep-demo',
      mode: 'broker_demo',
      status: 'demo_running',
      paperTradesCount: 20,
      minPaperTrades: 20,
    })
    const liveDep = makeDeployment({
      id: 'dep-live',
      mode: 'live',
      status: 'live_running',
    })

    const wrapper = mount(DeploymentPanel, {
      props: {
        strategies: [],
        deployments: [simPaperDep, demoDep, liveDep],
        selectedEvents: [],
        chainValid: true,
        lastMismatches: [],
        capabilities: null,
        dataQuality: { isStale: false, ageSeconds: 0, reason: '' },
        runningAction: false,
      },
      global: { stubs: globalStubs },
    })

    expect(wrapper.text()).toContain('SIM PAPER')
    expect(wrapper.text()).toContain('MT5 DEMO')
    expect(wrapper.text()).toContain('LIVE REAL')
    expect(wrapper.text()).toContain('245678')
    expect(wrapper.text()).toContain('GOLD')

    // D1: SIM PAPER cannot Promote to Live even with 25 >= 20 trades; MT5 DEMO can
    const promoteSim = wrapper.find('[data-testid="promote-live-dep-sim"]')
    const promoteDemo = wrapper.find('[data-testid="promote-live-dep-demo"]')
    expect((promoteSim.element as HTMLButtonElement).disabled).toBe(true)
    expect((promoteDemo.element as HTMLButtonElement).disabled).toBe(false)

    // Readiness check available for BOTH template and custom_dsl
    expect(wrapper.find('[data-testid="check-readiness-dep-sim"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="check-readiness-dep-demo"]').exists()).toBe(true)

    // Emergency Flatten emits flatten(id)
    const flattenBtn = wrapper.find('[data-testid="flatten-dep-demo"]')
    expect(flattenBtn.exists()).toBe(true)
    await flattenBtn.trigger('click')
    expect(wrapper.emitted('flatten')?.[0]).toEqual(['dep-demo'])
  })

  it('Mt5BridgeSetupSteps documents EA v2.1 AllowDemoExecution = true, AllowRealAccountExecution = false (D4), and real-account manual unlock guidance', () => {
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBaseUrl: '' } }))
    const wrapper = mount(Mt5BridgeSetupSteps, {
      global: { stubs: globalStubs },
    })
    expect(wrapper.text()).toContain('AllowDemoExecution')
    expect(wrapper.text()).toContain('AllowRealAccountExecution')
    expect(wrapper.find('[data-testid="ea-real-unlock-note"]').exists()).toBe(true)
    expect(wrapper.find('[data-topic="allow_real_execution"]').exists()).toBe(true)
    vi.unstubAllGlobals()
  })

  it('maintains strict EN/ES key parity across strategiesMessages and mt5Messages including Spec 018 keys', () => {
    const stratEn = Object.keys(strategiesMessages.en).sort()
    const stratEs = Object.keys(strategiesMessages.es).sort()
    expect(stratEn).toEqual(stratEs)
    for (const k of stratEn) {
      expect((strategiesMessages.en as Record<string, string>)[k].trim().length, `strategies.en:${k}`).toBeGreaterThan(0)
      expect((strategiesMessages.es as Record<string, string>)[k].trim().length, `strategies.es:${k}`).toBeGreaterThan(0)
    }

    const requiredSpec018Keys = [
      'strategies.execution.manual_resume_title',
      'strategies.execution.manual_resume_desc',
      'strategies.execution.resume_live_btn',
      'strategies.execution.promoted_from_demo',
      'strategies.execution.disclaimer_badge',
      'strategies.execution.max_consecutive_losses_label',
      'strategies.parity.unpriced_closures_label',
      'strategies.parity.unpriced_closures_hint',
      'strategies.live_wizard.title',
      'strategies.live_wizard.authorize_btn',
      'strategies.live_wizard.disclaimer_mismatch_banner',
      'strategies.live_wizard.min_lot_override_forbidden',
      'strategies.errors.RISK_DISCLAIMER_REQUIRED',
      'strategies.errors.DISCLAIMER_VERSION_MISMATCH',
      'strategies.errors.LIVE_PREFLIGHT_FAILED',
      'strategies.errors.MANUAL_RESUME_REQUIRED',
    ]
    for (const k of requiredSpec018Keys) {
      expect((strategiesMessages.en as Record<string, string>)[k], `missing en:${k}`).toBeTruthy()
      expect((strategiesMessages.es as Record<string, string>)[k], `missing es:${k}`).toBeTruthy()
    }

    const mt5En = Object.keys(mt5Messages.en).sort()
    const mt5Es = Object.keys(mt5Messages.es).sort()
    expect(mt5En).toEqual(mt5Es)
    for (const k of mt5En) {
      expect((mt5Messages.en as Record<string, string>)[k].trim().length, `mt5.en:${k}`).toBeGreaterThan(0)
      expect((mt5Messages.es as Record<string, string>)[k].trim().length, `mt5.es:${k}`).toBeGreaterThan(0)
    }
    expect((mt5Messages.en as Record<string, string>)['mt5b.setup.step_real_unlock_note']).toBeTruthy()
    expect((mt5Messages.es as Record<string, string>)['mt5b.setup.step_real_unlock_note']).toBeTruthy()
  })
})
