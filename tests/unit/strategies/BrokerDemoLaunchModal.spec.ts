import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import type { BridgeAccount, BridgeSymbolSpec } from '~/features/mt5-connection'
import type { BacktestRunDetail, PreflightReport, StrategyVersion, UserStrategy } from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readComponent = (name: string) =>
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
  template: '<div><label>{{ label }}</label><input :type="type || \'text\'" :value="modelValue" :placeholder="placeholder" :disabled="disabled" @input="$emit(\'update:modelValue\', $event.target.value)" /></div>',
}

const AppEmptyStateStub = {
  props: ['title', 'description'],
  template: '<div class="app-empty-state"><h3>{{ title }}</h3><p>{{ description }}</p></div>',
}

const AppModalStub = {
  props: ['isOpen', 'title', 'description', 'maxWidth', 'closeOnBackdrop'],
  emits: ['close'],
  template: '<div v-if="isOpen" class="app-modal-stub"><h3>{{ title }}</h3><p>{{ description }}</p><slot /><div class="modal-footer"><slot name="footer" /></div></div>',
}

function compileSfc(source: string, id: string) {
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
      return require(join(root, 'features', 'strategies', 'composables', 'strategyView.ts'))
    }
    if (dep === './AppButton.vue') return AppButtonStub
    if (dep === './AppBadge.vue') return AppBadgeStub
    throw new Error(`Unexpected import in ${id}: ${dep}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

const BrokerDemoLaunchModal = compileSfc(readComponent('BrokerDemoLaunchModal'), 'BrokerDemoLaunchModal')

const globalStubs = {
  AppModal: AppModalStub,
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppEmptyState: AppEmptyStateStub,
  AppHelpTooltip: { template: '<span />' },
}

const makeStrategy = (): UserStrategy => ({
  id: 's-1',
  name: 'Gold SMC Pullback',
  kind: 'custom_dsl',
  templateKey: null,
  blueprintKey: 'smc_fvg',
  description: null,
  activeVersion: 2,
  activeVersionId: 'v-2',
  createdAt: '2026-12-18T00:00:00Z',
  updatedAt: '2026-12-18T00:00:00Z',
})

const makeVersion = (overrides: Partial<StrategyVersion> = {}): StrategyVersion => ({
  id: 'v-2',
  strategyId: 's-1',
  versionNumber: 2,
  templateKey: null,
  params: { fast_period: 12, slow_period: 26 },
  causalityMode: 'closed_bar_t_to_t_plus_1',
  notes: null,
  definition: null,
  definitionSha256: 'sha256',
  warmupBars: 160,
  riskConfig: null,
  executionGuards: null,
  createdAt: '2026-12-18T00:00:00Z',
  ...overrides,
})

const makeRun = (overrides: Partial<BacktestRunDetail> = {}): BacktestRunDetail => ({
  id: 'run-1',
  strategyId: 's-1',
  strategyVersionId: 'v-2',
  strategyKind: 'custom_dsl',
  templateKey: null,
  definitionSha256: 'sha256',
  symbol: 'XAUUSD',
  timeframe: 'H1',
  initialBalance: 10000,
  spreadPoints: 18,
  commissionPerLot: 7,
  slippagePoints: 2,
  status: 'completed',
  progressPct: 100,
  ambiguousBarsCount: 0,
  reconciliationOk: true,
  reconciliationDelta: 0,
  errorMessage: null,
  metrics: null,
  validationMode: 'is_oos_split',
  warnings: [],
  dataIntegrityPassed: true,
  representativePicks: null,
  isFavorite: false,
  startDate: null,
  endDate: null,
  createdAt: '2026-12-18T00:00:00Z',
  startedAt: null,
  completedAt: '2026-12-18T01:00:00Z',
  updatedAt: '2026-12-18T01:00:00Z',
  params: { fast_period: 12, slow_period: 26 },
  equityCurve: [],
  riskConfig: {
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
    beTriggerR: 1.2,
    beOffsetPips: 1,
    trailMode: 'atr',
    trailAtrMult: 1.8,
    trailRMult: null,
  },
  executionGuards: {
    sessionStartUtc: 7,
    sessionEndUtc: 17,
    maxSpreadPips: 3.5,
    maxSpreadToSlRatio: 0.15,
  },
  validationConfig: null,
  symbolSpec: null,
  dataIntegrity: null,
  isMetrics: null,
  oosMetrics: null,
  ...overrides,
})

const makeAccounts = (): BridgeAccount[] => [
  {
    accountRef: '111@Broker-Real',
    login: 111,
    server: 'Broker-Real',
    balance: 5000,
    equity: 5000,
    terminalBuild: 4000,
    lastHeartbeat: '2026-12-18T12:00:00Z',
    lastDealAt: null,
    status: 'connected',
    tradeMode: 'real',
    orderExecutionEnabled: true,
    allowDemoExecution: true,
    allowRealExecution: false,
  },
  {
    accountRef: '222@Broker-Demo',
    login: 222,
    server: 'Broker-Demo',
    balance: 10000,
    equity: 10000,
    terminalBuild: 4000,
    lastHeartbeat: '2026-12-18T12:00:00Z',
    lastDealAt: null,
    status: 'connected',
    tradeMode: 'demo',
    orderExecutionEnabled: true,
    allowDemoExecution: true,
    allowRealExecution: false,
  },
]

const makeSymbols = (): BridgeSymbolSpec[] => [
  {
    symbol: 'GOLD',
    bid: 2650.2,
    ask: 2650.55,
    spreadPoints: 35,
    point: 0.01,
    contractSize: 100,
    tickSize: 0.01,
    tickValue: 1,
    volumeMin: 0.01,
    volumeStep: 0.01,
    volumeMax: 50,
    stopsLevel: 10,
    freezeLevel: 5,
    marketOpen: true,
    tickTime: '2026-12-18T12:00:00Z',
    tradeMode: 'demo',
  },
]

const makePreflight = (ready: boolean, warmupPassed = true): PreflightReport => ({
  deploymentId: 'dep-demo-1',
  ready,
  requiredWarmupBars: 160,
  availableBars: warmupPassed ? 200 : 80,
  blockingReasons: warmupPassed ? [] : ['Need 80 more H1 bars'],
  checks: [
    { key: 'ea_heartbeat_fresh', label: 'EA Heartbeat', passed: true, detail: 'Connected' },
    { key: 'trade_mode_is_demo', label: 'Trade Mode = DEMO', passed: true, detail: 'demo' },
    { key: 'order_execution_enabled', label: 'EA Order Execution', passed: true, detail: 'enabled' },
    { key: 'broker_symbol_verified', label: 'Broker Symbol', passed: true, detail: 'GOLD verified' },
    { key: 'warmup_bars_ready', label: 'Warmup Candles', passed: warmupPassed, detail: warmupPassed ? '200 / 160' : '80 / 160' },
    { key: 'promotion_readiness_passed', label: 'Promotion Readiness', passed: true, detail: 'passed' },
    { key: 'kill_switch_clear', label: 'Kill Switch Clear', passed: true, detail: 'clear' },
  ],
})

describe('BrokerDemoLaunchModal', () => {
  it('renders inherited RiskConfig & ExecutionGuards dynamically and blocks Step 1 until unsaved paramsOverride is saved as vN+1', async () => {
    const wrapper = mount(BrokerDemoLaunchModal, {
      props: {
        isOpen: true,
        run: makeRun({ params: { fast_period: 9, slow_period: 26 } }),
        strategy: makeStrategy(),
        pinnedVersion: makeVersion({ params: { fast_period: 12, slow_period: 26 } }),
        bridgeAccounts: makeAccounts(),
        bridgeSymbolsByAccount: { '222@Broker-Demo': makeSymbols() },
      },
      global: { stubs: globalStubs },
    })

    // Step 1 shows dynamic RiskConfig (risk_pct_equity, 1.2R BE, ATR trail 1.8)
    expect(wrapper.text()).toContain('risk_pct_equity')
    expect(wrapper.text()).toContain('1.2')
    expect(wrapper.text()).toContain('1.8')

    // Unsaved paramsOverride detected -> shows Save as Version v3 & Continue and disables Next
    const saveBtn = wrapper.find('[data-testid="save-version-continue-btn"]')
    expect(saveBtn.exists()).toBe(true)
    expect(saveBtn.text()).toContain('v3')
    expect(wrapper.find('[data-testid="wizard-next-btn"]').attributes('disabled')).toBeDefined()

    await saveBtn.trigger('click')
    expect(wrapper.emitted('save-version-and-continue')?.[0]?.[0]).toMatchObject({
      strategyId: 's-1',
      params: { fast_period: 9, slow_period: 26 },
    })
  })

  it('filters out trade_mode === "real" accounts, maps canonicalSymbol -> brokerSymbol, and displays live telemetry', async () => {
    const wrapper = mount(BrokerDemoLaunchModal, {
      props: {
        isOpen: true,
        run: makeRun(),
        strategy: makeStrategy(),
        pinnedVersion: makeVersion(),
        bridgeAccounts: makeAccounts(),
        bridgeSymbolsByAccount: { '222@Broker-Demo': makeSymbols() },
      },
      global: { stubs: globalStubs },
    })

    await wrapper.find('[data-testid="wizard-next-btn"]').trigger('click')

    const accountSelect = wrapper.find('[data-testid="demo-account-select"]')
    expect(accountSelect.exists()).toBe(true)
    const optionTexts = accountSelect.findAll('option').map((o) => o.text())
    expect(optionTexts.join(' ')).toContain('222@Broker-Demo')
    expect(optionTexts.join(' ')).not.toContain('111@Broker-Real')

    // Broker symbol mapper auto-suggests / allows selecting GOLD and shows contract telemetry
    const brokerInput = wrapper.find('[data-testid="broker-symbol-input"] input')
    await brokerInput.setValue('GOLD')
    expect(wrapper.text()).toContain('100') // contractSize
    expect(wrapper.text()).toContain('35') // spreadPoints
  })

  it('renders D2 allowMinLotFloorOverride toggle (default false), 7-check preflight, Sync Warmup Candles, and disables Launch until ready', async () => {
    const wrapper = mount(BrokerDemoLaunchModal, {
      props: {
        isOpen: true,
        run: makeRun({
          riskConfig: {
            slMode: 'pips',
            slAtrMult: null,
            slPips: 25,
            tpMode: 'pips',
            targetRr: null,
            tpAtrMult: null,
            tpPips: 50,
            sizingMode: 'risk_usd_fixed',
            fixedLots: null,
            riskPct: null,
            riskUsd: 40,
            beTriggerR: null,
            beOffsetPips: 0,
            trailMode: 'r_multiple',
            trailAtrMult: null,
            trailRMult: 1.5,
          },
        }),
        strategy: makeStrategy(),
        pinnedVersion: makeVersion(),
        bridgeAccounts: makeAccounts(),
        bridgeSymbolsByAccount: { '222@Broker-Demo': makeSymbols() },
        activeDeploymentId: 'dep-demo-1',
        preflight: makePreflight(false, false),
      },
      global: { stubs: globalStubs },
    })

    // Step 1 -> Step 2
    await wrapper.find('[data-testid="wizard-next-btn"]').trigger('click')
    // Step 2 -> Step 3
    await wrapper.find('[data-testid="wizard-next-btn"]').trigger('click')

    const overrideToggle = wrapper.find('[data-testid="allow-min-lot-override-toggle"]')
    expect(overrideToggle.exists()).toBe(true)
    expect((overrideToggle.element as HTMLInputElement).checked).toBe(false)
    await overrideToggle.setValue(true)

    // Step 3 -> Step 4 (triggers prepare-preflight)
    await wrapper.find('[data-testid="run-preflight-btn"]').trigger('click')
    expect(wrapper.emitted('prepare-preflight')?.[0]?.[0]).toMatchObject({
      accountRef: '222@Broker-Demo',
      allowMinLotFloorOverride: true,
    })

    // Step 4: 7 checks rendered, warmup failed -> Sync Warmup Candles visible, Launch disabled
    expect(wrapper.findAll('[data-testid^="preflight-check-"]')).toHaveLength(7)
    const syncBtn = wrapper.find('[data-testid="sync-warmup-candles-btn"]')
    expect(syncBtn.exists()).toBe(true)
    await syncBtn.trigger('click')
    expect(wrapper.emitted('sync-warmup-candles')?.[0]).toEqual(['dep-demo-1'])

    const launchBtn = wrapper.find('[data-testid="launch-broker-demo-btn"]')
    expect(launchBtn.attributes('disabled')).toBeDefined()

    // Update preflight to all 7 passed -> Launch enabled and emits launch-demo
    await wrapper.setProps({ preflight: makePreflight(true, true) })
    expect(launchBtn.attributes('disabled')).toBeUndefined()
    await launchBtn.trigger('click')
    expect(wrapper.emitted('launch-demo')?.[0]?.[0]).toMatchObject({
      deploymentId: 'dep-demo-1',
      mandate: {
        allowMinLotFloorOverride: true,
        autoPauseOnBreach: true,
      },
    })
  })
})
