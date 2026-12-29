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
import type { BacktestRunDetail, BacktestRunSummary, Deployment, UserStrategy } from '~/features/strategies/types'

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
  template: '<div><label>{{ label }}</label><input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /></div>',
}

const AppEmptyStateStub = {
  props: ['title', 'description'],
  template: '<div class="app-empty-state"><h3>{{ title }}</h3></div>',
}

const AppSkeletonStub = {
  props: ['height'],
  template: '<div class="app-skeleton" />',
}

const AppPaginationStub = {
  props: ['currentPage', 'pageSize', 'totalItems'],
  template: '<div class="app-pagination" />',
}

function compileSfc(source: string, id: string, extra: Record<string, unknown> = {}) {
  const { descriptor } = parse(source)
  const compiled = compileScript(descriptor, { id, inlineTemplate: true })
  const js = transformSync(compiled.content, { loader: 'ts', format: 'cjs' }).code.replace(
    /import\(["']plotly\.js-dist-min["']\)/g,
    'Promise.resolve(require("plotly.js-dist-min"))',
  )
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
    if (dep === 'plotly.js-dist-min') {
      return { react: vi.fn(), purge: vi.fn() }
    }
    if (dep === './StrategyPipelineStepper.vue') return extra.StrategyPipelineStepper ?? StrategyPipelineStepper
    if (dep === './StrategyPresetSelector.vue') return { template: '<div />' }
    if (dep === './StrategyChartVisual.vue') {
      return { props: ['archetype', 'variant', 'outcome'], template: '<div data-testid="strategy-chart-visual" />' }
    }
    if (dep === './BacktestRiskConfigForm.vue') return { template: '<div />' }
    if (dep === './BacktestHistoryPanel.vue') return extra.BacktestHistoryPanel ?? BacktestHistoryPanel
    if (dep === './BacktestValidationSummary.vue') return { template: '<div />' }
    if (dep === './BacktestBenchmarkChart.vue') return { template: '<div />' }
    if (dep === './BacktestCostSensitivityPanel.vue') return { template: '<div />' }
    if (dep === './BacktestPeriodStabilityTable.vue') return { template: '<div />' }
    if (dep === './BacktestTradeInspectorDrawer.vue') return { template: '<div />' }
    if (dep === './MultiMarketSymbolPicker.vue') return { template: '<div />' }
    if (dep === './MultiMarketComparisonPanel.vue') return { template: '<div />' }
    if (dep === './AppButton.vue') return AppButtonStub
    if (dep === './AppBadge.vue') return AppBadgeStub
    throw new Error(`Unexpected import in ${id}: ${dep}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

const StrategyPipelineStepper = compileSfc(readComponent('StrategyPipelineStepper'), 'StrategyPipelineStepper')
const BacktestHistoryPanel = compileSfc(readComponent('BacktestHistoryPanel'), 'BacktestHistoryPanel')
const BacktestRunPanel = compileSfc(readComponent('BacktestRunPanel'), 'BacktestRunPanel', {
  StrategyPipelineStepper,
  BacktestHistoryPanel,
})
const StrategyCatalogPanel = compileSfc(readComponent('StrategyCatalogPanel'), 'StrategyCatalogPanel', {
  StrategyPipelineStepper,
})

const globalStubs = {
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppEmptyState: AppEmptyStateStub,
  AppSkeleton: AppSkeletonStub,
  AppPagination: AppPaginationStub,
  AppMetricCard: { props: ['title', 'value', 'valueClass'], template: '<div />' },
  AppHelpTooltip: { template: '<span />' },
  AppModal: {
    props: ['isOpen', 'title', 'description', 'maxWidth'],
    emits: ['close'],
    template: '<div v-if="isOpen" class="app-modal"><slot /><slot name="footer" /></div>',
  },
  NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
}

const makeRun = (overrides: Partial<BacktestRunSummary> = {}): BacktestRunSummary => ({
  id: 'run-1',
  strategyId: 's-1',
  strategyVersionId: 'v-1',
  strategyKind: 'custom_dsl',
  templateKey: null,
  definitionSha256: 'sha1',
  symbol: 'XAUUSD',
  timeframe: 'H1',
  initialBalance: 10000,
  spreadPoints: 15,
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
  createdAt: '2026-12-18T10:00:00Z',
  startedAt: null,
  completedAt: '2026-12-18T10:01:00Z',
  updatedAt: '2026-12-18T10:01:00Z',
  ...overrides,
})

describe('StrategyPipelineStepper & 1-click Deploy to MT5 Demo CTA', () => {
  it('renders 4 lifecycle stages (Built -> Backtested -> MT5 Demo -> Live) from explicit flags or runs/deployments', () => {
    const wrapper = mount(StrategyPipelineStepper, {
      props: {
        strategyId: 's-1',
        runs: [makeRun({ strategyId: 's-1', status: 'completed' })],
        deployments: [
          {
            id: 'dep-1',
            name: 'Gold Demo',
            strategyId: 's-1',
            strategyVersionId: 'v-1',
            templateKey: null,
            symbol: 'XAUUSD',
            timeframe: 'H1',
            accountRef: '999@Demo',
            mode: 'broker_demo',
            status: 'demo_running',
            minPaperTrades: 20,
            paperTradesCount: 4,
            dailyRealizedLossUsd: 0,
            openPositions: [],
            pendingCommands: [],
            activeMandateId: null,
            hasUnresolvedMismatch: false,
            lastBarTime: null,
            lastError: null,
            createdAt: null,
            updatedAt: null,
          } as Deployment,
        ],
      },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('[data-testid="strategy-pipeline-stepper"]').exists()).toBe(true)
    expect(wrapper.find('[data-stage="built"]').attributes('data-completed')).toBe('true')
    expect(wrapper.find('[data-stage="backtested"]').attributes('data-completed')).toBe('true')
    expect(wrapper.find('[data-stage="mt5_demo"]').attributes('data-completed')).toBe('true')
    expect(wrapper.find('[data-stage="live"]').attributes('data-completed')).toBe('false')
    expect(wrapper.text()).toContain('Built')
    expect(wrapper.text()).toContain('Backtested')
    expect(wrapper.text()).toContain('MT5 Demo')
    expect(wrapper.text()).toContain('Live')
  })

  it('BacktestHistoryPanel shows Deploy to MT5 Demo on completed runs (template and custom_dsl) and emits deploy-demo(run)', async () => {
    const customRun = makeRun({ id: 'run-dsl', strategyKind: 'custom_dsl', templateKey: null, status: 'completed' })
    const templateRun = makeRun({ id: 'run-tpl', strategyKind: 'template', templateKey: 'ema_atr_trend', status: 'completed' })
    const runningRun = makeRun({ id: 'run-active', status: 'running' })

    const wrapper = mount(BacktestHistoryPanel, {
      props: { runs: [customRun, templateRun, runningRun] },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('[data-testid="deploy-demo-run-dsl"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="deploy-demo-run-tpl"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="deploy-demo-run-active"]').exists()).toBe(false)

    await wrapper.find('[data-testid="deploy-demo-run-dsl"]').trigger('click')
    expect(wrapper.emitted('deploy-demo')?.[0]?.[0]).toEqual(customRun)

    await wrapper.find('[data-testid="deploy-demo-run-tpl"]').trigger('click')
    expect(wrapper.emitted('deploy-demo')?.[1]?.[0]).toEqual(templateRun)
  })

  it('BacktestRunPanel renders StrategyPipelineStepper and active Deploy to MT5 Demo CTA for completed selectedRun', async () => {
    const selectedRun: BacktestRunDetail = {
      ...makeRun({ id: 'run-detail', strategyKind: 'custom_dsl', status: 'completed' }),
      params: {},
      equityCurve: [],
      riskConfig: null,
      executionGuards: null,
      validationConfig: null,
      symbolSpec: null,
      dataIntegrity: null,
      isMetrics: null,
      oosMetrics: null,
    }

    const wrapper = mount(BacktestRunPanel, {
      props: {
        strategies: [{ id: 's-1', name: 'SMC Gold', kind: 'custom_dsl', templateKey: null, description: null, activeVersion: 1, createdAt: 'c', updatedAt: 'u' }],
        runs: [selectedRun],
        selectedRun,
        selectedRunTrades: [],
        candleSymbols: [],
        runningAction: false,
      },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('[data-testid="strategy-pipeline-stepper"]').exists()).toBe(true)
    const btn = wrapper.find('[data-testid="active-deploy-demo-btn"]')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')
    expect(wrapper.emitted('deploy-demo')?.[0]?.[0]).toEqual(selectedRun)
  })

  it('StrategyCatalogPanel renders compact StrategyPipelineStepper per user strategy', () => {
    const strategies: UserStrategy[] = [
      { id: 's-1', name: 'SMC Gold', kind: 'custom_dsl', templateKey: null, description: null, activeVersion: 1, createdAt: 'c', updatedAt: 'u' },
    ]
    const wrapper = mount(StrategyCatalogPanel, {
      props: {
        catalog: [],
        strategies,
        runs: [makeRun({ strategyId: 's-1', status: 'completed' })],
        deployments: [],
        loadingWorkspace: false,
        runningAction: false,
      },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('[data-testid="strategy-pipeline-stepper"]').exists()).toBe(true)
    expect(wrapper.find('[data-stage="backtested"]').attributes('data-completed')).toBe('true')
  })
})
