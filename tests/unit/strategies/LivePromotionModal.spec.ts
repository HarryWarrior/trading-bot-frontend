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
import type {
  Deployment,
  LivePreflightReport,
  LiveRiskDisclaimer,
  ParityDriftReport,
} from '~/features/strategies/types'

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

const localeRef = Vue.ref<'en' | 'es'>('en')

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
          locale: localeRef,
          t: (k: string) => (strategiesMessages[localeRef.value] as Record<string, string>)[k] ?? k,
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

const globalStubs = {
  AppModal: AppModalStub,
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppEmptyState: AppEmptyStateStub,
  AppHelpTooltip: { props: ['topicId', 'title', 'body'], template: '<span class="help-tip" :data-topic="topicId" />' },
}

const makeDeployment = (overrides: Partial<Deployment> = {}): Deployment => ({
  id: 'dep-demo-1',
  name: 'Gold SMC Demo',
  strategyId: 's-1',
  strategyVersionId: 'v-2',
  strategyKind: 'custom_dsl',
  templateKey: null,
  symbol: 'XAUUSD',
  canonicalSymbol: 'XAUUSD',
  brokerSymbol: 'GOLD',
  timeframe: 'H1',
  accountRef: '222@Broker-Demo',
  sourceDemoAccountRef: null,
  mode: 'broker_demo',
  status: 'demo_running',
  magicNumber: 245678,
  baselineBacktestRunId: 'run-1',
  minPaperTrades: 20,
  paperTradesCount: 24,
  dailyRealizedLossUsd: 0,
  openPositions: [],
  pendingCommands: [],
  activeMandateId: null,
  hasUnresolvedMismatch: false,
  lastBarTime: '2026-12-21T11:00:00Z',
  lastError: null,
  createdAt: '2026-12-18T10:00:00Z',
  updatedAt: '2026-12-21T11:00:00Z',
  ...overrides,
})

const makeAccounts = (): BridgeAccount[] => [
  {
    accountRef: '222@Broker-Demo',
    login: 222,
    server: 'Broker-Demo',
    balance: 10000,
    equity: 10000,
    terminalBuild: 4000,
    lastHeartbeat: '2026-12-21T12:00:00Z',
    lastDealAt: null,
    status: 'connected',
    tradeMode: 'demo',
    orderExecutionEnabled: true,
    allowDemoExecution: true,
    allowRealExecution: false,
  },
  {
    accountRef: '111@Broker-Real',
    login: 111,
    server: 'Broker-Real',
    balance: 5000,
    equity: 5120,
    terminalBuild: 4000,
    lastHeartbeat: '2026-12-21T12:00:00Z',
    lastDealAt: null,
    status: 'connected',
    tradeMode: 'real',
    orderExecutionEnabled: true,
    allowDemoExecution: false,
    allowRealExecution: true,
  },
  {
    accountRef: '333@Broker-Real-2',
    login: 333,
    server: 'Broker-Real-2',
    balance: 2500,
    equity: 2500,
    terminalBuild: 4000,
    lastHeartbeat: '2026-12-21T12:00:00Z',
    lastDealAt: null,
    status: 'connected',
    tradeMode: 'real',
    orderExecutionEnabled: true,
    allowDemoExecution: false,
    allowRealExecution: false,
  },
]

const makeSymbols = (): BridgeSymbolSpec[] => [
  {
    symbol: 'GOLD.pro',
    bid: 2650.2,
    ask: 2650.4,
    spreadPoints: 20,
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
    tickTime: '2026-12-21T12:00:00Z',
    tradeMode: 'real',
  },
]

const makeLivePreflight = (ready: boolean, failedKey?: string): LivePreflightReport => {
  const keys = [
    'ea_heartbeat_fresh',
    'trade_mode_is_real',
    'ea_real_execution_unlocked',
    'broker_symbol_verified',
    'warmup_bars_ready',
    'promotion_readiness_passed',
    'demo_gate_and_parity_passed',
    'kill_switch_clear',
  ]
  return {
    deploymentId: 'dep-demo-1',
    targetAccountRef: '111@Broker-Real',
    targetBrokerSymbol: 'GOLD.pro',
    ready,
    requiredWarmupBars: 240,
    availableBars: failedKey === 'warmup_bars_ready' ? 100 : 300,
    blockingReasons: failedKey ? [`Check ${failedKey} failed`] : [],
    checks: keys.map((key) => ({
      key,
      label: key === 'ea_real_execution_unlocked' ? 'EA Real Execution Unlocked' : key,
      passed: key !== failedKey,
      detail: key === failedKey ? 'Blocked' : 'OK',
    })),
  }
}

const makeDisclaimer = (version = '2026-12-v1', sha256 = 'abc123def456'): LiveRiskDisclaimer => ({
  version,
  sha256,
  titleEn: 'EN Real-Money Risk Disclosure',
  titleEs: 'ES Divulgacion de Riesgos con Dinero Real',
  bodyEn: 'EN backend disclaimer prose warning about real capital loss.',
  bodyEs: 'ES texto legal del backend advirtiendo sobre perdidas de capital real.',
  requiredClauses: [
    { key: 'capital_loss_risk', labelEn: 'EN Capital loss clause', labelEs: 'ES Clausula perdida capital' },
    { key: 'algorithmic_execution_risk', labelEn: 'EN Algorithmic risk clause', labelEs: 'ES Clausula riesgo algoritmico' },
    { key: 'broker_slippage_connectivity_risk', labelEn: 'EN Slippage clause', labelEs: 'ES Clausula slippage' },
    { key: 'manual_supervision_responsibility', labelEn: 'EN Supervision clause', labelEs: 'ES Clausula supervision' },
  ],
})

const makeParity = (unpricedClosuresCount = 2): ParityDriftReport => ({
  deploymentId: 'dep-demo-1',
  baselineBacktestRunId: 'run-1',
  status: 'in_sync',
  sufficientSample: true,
  unpricedClosuresCount,
  baseline: null,
  actual: null,
})

describe('Spec 018 LivePromotionModal 4-step wizard', () => {
  it('filters real accounts excluding sourceDemoAccountRef, maps targetBrokerSymbol with telemetry, and hides allowMinLotFloorOverride on real', async () => {
    localeRef.value = 'en'
    const LivePromotionModal = compileSfc(readComponent('LivePromotionModal'), 'LivePromotionModal')

    const wrapper = mount(LivePromotionModal, {
      props: {
        isOpen: true,
        deployment: makeDeployment({ accountRef: '222@Broker-Demo' }),
        bridgeAccounts: makeAccounts(),
        bridgeSymbolsByAccount: { '111@Broker-Real': makeSymbols() },
        livePreflight: makeLivePreflight(true),
        disclaimer: makeDisclaimer(),
        parity: makeParity(0),
      },
      global: { stubs: globalStubs },
    })

    // Step 1: source demo lineage + only real accounts distinct from sourceDemoAccountRef
    expect(wrapper.text()).toContain('222@Broker-Demo')
    const select = wrapper.find('[data-testid="live-account-select"]')
    expect(select.exists()).toBe(true)
    const options = select.findAll('option').map((o) => o.text()).join(' ')
    expect(options).toContain('111@Broker-Real')
    expect(options).toContain('333@Broker-Real-2')
    expect(options).not.toContain('222@Broker-Demo')

    // Symbol telemetry visible
    const symInput = wrapper.find('[data-testid="live-broker-symbol-input"] input')
    await symInput.setValue('GOLD.pro')
    expect(wrapper.text()).toContain('100') // contractSize
    expect(wrapper.text()).toContain('20') // spreadPoints

    // Step 2: Live Mandate caps — NO allowMinLotFloorOverride toggle on real accounts!
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')
    expect(wrapper.find('[data-testid="live-wizard-step-2"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="live-max-consecutive-losses-input"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="allow-min-lot-override-toggle"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="live-min-lot-override-disabled-note"]').exists()).toBe(true)
  })

  it('renders all 8 preflight checks, highlights AllowRealAccountExecution & unpricedClosuresCount, blocks authorize until all checks + 4 clauses + LIVE <ref>', async () => {
    localeRef.value = 'en'
    const LivePromotionModal = compileSfc(readComponent('LivePromotionModal'), 'LivePromotionModal')

    const wrapper = mount(LivePromotionModal, {
      props: {
        isOpen: true,
        deployment: makeDeployment(),
        bridgeAccounts: makeAccounts(),
        bridgeSymbolsByAccount: { '111@Broker-Real': makeSymbols() },
        livePreflight: makeLivePreflight(false, 'ea_real_execution_unlocked'),
        disclaimer: makeDisclaimer(),
        parity: makeParity(2),
      },
      global: { stubs: globalStubs },
    })

    // Step 1 -> Step 2 -> Step 3 (preflight)
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')

    expect(wrapper.find('[data-testid="live-wizard-step-3"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-testid^="live-preflight-check-"]')).toHaveLength(8)
    expect(wrapper.text()).toContain('AllowRealAccountExecution')
    expect(wrapper.text()).toContain('24 / 20') // demo sample progress
    expect(wrapper.find('[data-testid="live-preflight-unpriced-warning"]').text()).toContain('2')

    // Refresh emits load-live-preflight
    await wrapper.find('[data-testid="refresh-live-preflight-btn"]').trigger('click')
    expect(wrapper.emitted('load-live-preflight')).toBeTruthy()

    // Cannot proceed from Step 3 while preflight fails
    expect(wrapper.find('[data-testid="live-wizard-next-btn"]').attributes('disabled')).toBeDefined()

    // Warmup check failed shows sync button
    await wrapper.setProps({ livePreflight: makeLivePreflight(false, 'warmup_bars_ready') })
    await wrapper.find('[data-testid="live-sync-warmup-btn"]').trigger('click')
    expect(wrapper.emitted('sync-warmup-candles')?.[0]).toEqual(['dep-demo-1'])

    // Pass all 8 checks -> Step 4 (Legal Disclaimer)
    await wrapper.setProps({ livePreflight: makeLivePreflight(true) })
    expect(wrapper.find('[data-testid="live-wizard-next-btn"]').attributes('disabled')).toBeUndefined()
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')

    expect(wrapper.find('[data-testid="live-wizard-step-4"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('EN Real-Money Risk Disclosure')
    expect(wrapper.text()).toContain('EN backend disclaimer prose warning about real capital loss.')
    expect(wrapper.text()).toContain('2026-12-v1')

    const confirmBtn = wrapper.find('[data-testid="authorize-live-real-btn"]')
    expect(confirmBtn.attributes('disabled')).toBeDefined()

    // Check all 4 clauses
    const checkboxes = wrapper.findAll('[data-testid^="disclaimer-clause-"]')
    expect(checkboxes).toHaveLength(4)
    for (const cb of checkboxes) {
      expect((cb.element as HTMLInputElement).checked).toBe(false)
      await cb.setValue(true)
    }

    // Still disabled until exact phrase LIVE <targetAccountRef>
    const phraseInput = wrapper.find('[data-testid="live-consent-phrase-input"] input')
    await phraseInput.setValue('LIVE wrong-account')
    expect(confirmBtn.attributes('disabled')).toBeDefined()

    // Case-insensitive trimmed match enables Authorize
    await phraseInput.setValue('  live 111@broker-real  ')
    expect(confirmBtn.attributes('disabled')).toBeUndefined()

    await confirmBtn.trigger('click')
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({
      deploymentId: 'dep-demo-1',
      mandate: {
        expectedTradeMode: 'real',
        targetAccountRef: '111@Broker-Real',
        targetBrokerSymbol: 'GOLD.pro',
        maxConsecutiveLosses: 5,
        allowMinLotFloorOverride: false,
        consentPhrase: 'live 111@broker-real',
        disclaimerAcceptance: {
          disclaimerVersion: '2026-12-v1',
          disclaimerSha256: 'abc123def456',
          acceptedClauses: [
            'capital_loss_risk',
            'algorithmic_execution_risk',
            'broker_slippage_connectivity_risk',
            'manual_supervision_responsibility',
          ],
          acknowledgedAccountRef: '111@Broker-Real',
        },
      },
    })
  })

  it('renders Spanish backend disclaimer copy in ES locale and resets clauses when disclaimer version changes (409 DISCLAIMER_VERSION_MISMATCH)', async () => {
    localeRef.value = 'es'
    const LivePromotionModal = compileSfc(readComponent('LivePromotionModal'), 'LivePromotionModal')

    const wrapper = mount(LivePromotionModal, {
      props: {
        isOpen: true,
        deployment: makeDeployment(),
        bridgeAccounts: makeAccounts(),
        bridgeSymbolsByAccount: { '111@Broker-Real': makeSymbols() },
        livePreflight: makeLivePreflight(true),
        disclaimer: makeDisclaimer('2026-12-v1', 'sha-v1'),
        disclaimerVersionMismatch: false,
      },
      global: { stubs: globalStubs },
    })

    // Navigate to Step 4
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')
    await wrapper.find('[data-testid="live-wizard-next-btn"]').trigger('click')

    expect(wrapper.text()).toContain('ES Divulgacion de Riesgos con Dinero Real')
    expect(wrapper.text()).toContain('ES texto legal del backend advirtiendo sobre perdidas de capital real.')
    expect(wrapper.text()).toContain('ES Clausula perdida capital')

    for (const cb of wrapper.findAll('[data-testid^="disclaimer-clause-"]')) {
      await cb.setValue(true)
    }

    // Simulate 409 DISCLAIMER_VERSION_MISMATCH -> new version fetched clears checked boxes
    await wrapper.setProps({ disclaimerVersionMismatch: true })
    expect(wrapper.find('[data-testid="disclaimer-mismatch-banner"]').exists()).toBe(true)

    await wrapper.setProps({ disclaimer: makeDisclaimer('2027-01-v2', 'sha-v2'), disclaimerVersionMismatch: false })
    for (const cb of wrapper.findAll('[data-testid^="disclaimer-clause-"]')) {
      expect((cb.element as HTMLInputElement).checked).toBe(false)
    }
    expect(wrapper.text()).toContain('2027-01-v2')
    localeRef.value = 'en'
  })
})
