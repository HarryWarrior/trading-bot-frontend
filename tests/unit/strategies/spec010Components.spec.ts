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
import * as errorBannerModule from '~/composables/errorBanner'
import { HELP_GLOSSARY, HELP_TOPICS } from '~/features/help'
import {
  createDefaultExecutionGuards,
  createDefaultRiskConfig,
  createDefaultValidationConfig,
  formatRunExecutionTime,
} from '~/features/strategies/composables/strategyView'
import type {
  BacktestRunDetail,
  BacktestTrade,
  PeriodStabilityReport,
  RunBenchmarks,
  RunCostSensitivity,
  StrategyTemplate,
  TradeChartContext,
} from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readComponent = (name: string) =>
  readFileSync(join(root, 'features', 'strategies', 'components', `${name}.vue`), 'utf-8')
const readCommon = (name: string) =>
  readFileSync(join(root, 'components', 'Common', `${name}.vue`), 'utf-8')

const plotlyReactMock = vi.fn()
const plotlyPurgeMock = vi.fn()
const createPriceLineMock = vi.fn()
const setDataMock = vi.fn()
const addSeriesMock = vi.fn(() => ({
  setData: setDataMock,
  createPriceLine: createPriceLineMock,
}))
const fitContentMock = vi.fn()
const removeChartMock = vi.fn()
const createChartMock = vi.fn(() => ({
  addSeries: addSeriesMock,
  timeScale: () => ({ fitContent: fitContentMock }),
  remove: removeChartMock,
}))
const createSeriesMarkersMock = vi.fn()
const CandlestickSeriesSentinel = { kind: 'CandlestickSeries' }
const openGlossaryMock = vi.fn()

function compileSfc(source: string, id: string) {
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
          getTooltipProps: (topicId: string) => ({
            title: topicId,
            body: `Help for ${topicId}`,
            topicId,
          }),
          openGlossary: openGlossaryMock,
        }),
      }
    }
    if (dep === '../composables/strategyView') {
      return strategyViewModule
    }
    if (dep === 'plotly.js-dist-min') {
      return { react: plotlyReactMock, purge: plotlyPurgeMock }
    }
    if (dep === 'lightweight-charts') {
      return {
        ColorType: { Solid: 'solid' },
        CrosshairMode: { Normal: 0 },
        CandlestickSeries: CandlestickSeriesSentinel,
        createChart: createChartMock,
        createSeriesMarkers: createSeriesMarkersMock,
      }
    }
    if (dep === '~/composables/errorBanner') {
      return errorBannerModule
    }
    if (dep === './AppButton.vue') return AppButtonStub
    if (dep === './AppBadge.vue') return AppBadgeStub
    if (dep === './AppTooltip.vue') return { template: '<span />' }
    if (dep === './StrategyPresetSelector.vue') return StrategyPresetSelector
    if (dep === './StrategyChartVisual.vue') {
      return { props: ['archetype', 'variant', 'outcome'], template: '<div data-testid="strategy-chart-visual" />' }
    }
    if (dep === './StrategyPipelineStepper.vue') return { template: '<div data-testid="strategy-pipeline-stepper" />' }
    if (dep === './BacktestRiskConfigForm.vue') return BacktestRiskConfigForm
    if (dep === './BacktestHistoryPanel.vue') return BacktestHistoryPanel
    if (dep === './BacktestValidationSummary.vue') return BacktestValidationSummary
    if (dep === './BacktestBenchmarkChart.vue') return BacktestBenchmarkChart
    if (dep === './BacktestCostSensitivityPanel.vue') return BacktestCostSensitivityPanel
    if (dep === './BacktestPeriodStabilityTable.vue') return BacktestPeriodStabilityTable
    if (dep === './BacktestTradeInspectorDrawer.vue') return BacktestTradeInspectorDrawer
    if (dep === './MultiMarketSymbolPicker.vue') return { template: '<div data-testid="multi-market-symbol-picker" />' }
    if (dep === './MultiMarketComparisonPanel.vue') return { template: '<div data-testid="multi-market-comparison-panel" />' }
    throw new Error(`Unexpected import in ${id}: ${dep}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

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
  template: '<div><div class="label-row"><span>{{ label }}</span><slot name="labelAction" /></div><input :type="type || \'text\'" :value="modelValue" :placeholder="placeholder" :disabled="disabled" :min="min" :max="max" :step="step" @input="$emit(\'update:modelValue\', $event.target.value)" /><p v-if="hint">{{ hint }}</p></div>',
}

const AppPaginationStub = {
  props: ['currentPage', 'pageSize', 'totalItems'],
  emits: ['update:currentPage', 'update:pageSize', 'change'],
  template: '<div class="app-pagination-stub" :data-page="currentPage" :data-size="pageSize" :data-total="totalItems"><button type="button" data-testid="pagination-next-btn" @click="$emit(\'change\', { page: currentPage + 1, pageSize })">Next</button></div>',
}

const AppMetricCardStub = {
  props: ['title', 'value', 'subtitle', 'valueClass'],
  template: '<div class="app-metric-card"><span>{{ title }}</span><strong>{{ value }}</strong></div>',
}

const AppEmptyStateStub = {
  props: ['title', 'description'],
  template: '<div class="app-empty-state"><h3>{{ title }}</h3><p>{{ description }}</p></div>',
}

const AppSkeletonStub = {
  props: ['height'],
  template: '<div class="app-skeleton" />',
}

const AppErrorBannerStub = {
  props: ['message', 'code', 'status', 'requestId', 'retryable'],
  emits: ['retry', 'dismiss'],
  template: '<div class="app-error-banner" role="alert"><span>{{ message }}</span><span v-if="requestId" class="trace-id">{{ requestId }}</span><button v-if="retryable" type="button" @click="$emit(\'retry\')">Retry</button></div>',
}

const AppHelpTooltip = compileSfc(readCommon('AppHelpTooltip'), 'AppHelpTooltip')
const StrategyPresetSelector = compileSfc(readComponent('StrategyPresetSelector'), 'StrategyPresetSelector')
const BacktestRiskConfigForm = compileSfc(readComponent('BacktestRiskConfigForm'), 'BacktestRiskConfigForm')
const BacktestHistoryPanel = compileSfc(readComponent('BacktestHistoryPanel'), 'BacktestHistoryPanel')
const BacktestValidationSummary = compileSfc(readComponent('BacktestValidationSummary'), 'BacktestValidationSummary')
const BacktestBenchmarkChart = compileSfc(readComponent('BacktestBenchmarkChart'), 'BacktestBenchmarkChart')
const BacktestCostSensitivityPanel = compileSfc(readComponent('BacktestCostSensitivityPanel'), 'BacktestCostSensitivityPanel')
const BacktestPeriodStabilityTable = compileSfc(readComponent('BacktestPeriodStabilityTable'), 'BacktestPeriodStabilityTable')
const BacktestTradeInspectorDrawer = compileSfc(readComponent('BacktestTradeInspectorDrawer'), 'BacktestTradeInspectorDrawer')
const BacktestRunPanel = compileSfc(readComponent('BacktestRunPanel'), 'BacktestRunPanel')

const globalComponents = {
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppMetricCard: AppMetricCardStub,
  AppEmptyState: AppEmptyStateStub,
  AppSkeleton: AppSkeletonStub,
  AppErrorBanner: AppErrorBannerStub,
  AppPagination: AppPaginationStub,
  AppHelpTooltip,
}

describe('Spec 010 components', () => {
  it('StrategyPresetSelector displays market regime badges and emits selected template', async () => {
    const catalog: StrategyTemplate[] = [
      {
        key: 'ema_atr_trend',
        name: 'EMA ATR Trend',
        description: 'Trend following',
        defaultParams: {},
        paramSchema: {},
        supportedTimeframes: ['M15'],
        marketRegime: 'trend',
        recommendedRiskConfig: createDefaultRiskConfig(),
      },
      {
        key: 'london_ny_breakout_rr',
        name: 'London/NY Breakout',
        description: 'Session box breakout',
        defaultParams: {},
        paramSchema: {},
        supportedTimeframes: ['M15'],
        marketRegime: 'session_breakout',
        recommendedRiskConfig: createDefaultRiskConfig({ slMode: 'pips', slPips: 20, targetRr: 2.5 } as any),
      },
    ]

    const wrapper = mount(StrategyPresetSelector, {
      props: { catalog, selectedKey: 'ema_atr_trend' },
      global: { components: globalComponents },
    })

    expect(wrapper.text()).toContain('Trend')
    expect(wrapper.text()).toContain('London/NY Breakout')
    expect(wrapper.text()).toContain('2.5R')

    await wrapper.find('[data-testid="preset-card-london_ny_breakout_rr"]').trigger('click')
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'london_ny_breakout_rr' })
  })

  it('BacktestRiskConfigForm shows spread warning badge above 0.15 and renders AppHelpTooltip hooks', async () => {
    const wrapper = mount(BacktestRiskConfigForm, {
      props: {
        riskConfig: createDefaultRiskConfig(),
        executionGuards: createDefaultExecutionGuards(),
        validationConfig: createDefaultValidationConfig(),
        presetName: 'London/NY Breakout',
      },
      global: { components: globalComponents },
    })

    expect(wrapper.find('[data-testid="preset-applied-badge"]').text()).toContain('London/NY Breakout')
    expect(wrapper.find('[data-testid="spread-ratio-warning"]').exists()).toBe(false)
    expect(wrapper.findAllComponents(AppHelpTooltip).length).toBeGreaterThanOrEqual(7)

    await wrapper.setProps({
      executionGuards: { ...createDefaultExecutionGuards(), maxSpreadToSlRatio: 0.22 },
    })
    expect(wrapper.find('[data-testid="spread-ratio-warning"]').exists()).toBe(true)
  })

  it('BacktestValidationSummary renders — for null SQN, guard chips, integrity badge, and IS/OOS cards', () => {
    const run: BacktestRunDetail = {
      id: 'r1',
      strategyId: 's1',
      strategyVersionId: 'v1',
      templateKey: 'london_ny_breakout_rr',
      symbol: 'EURUSD',
      timeframe: 'M15',
      initialBalance: 10000,
      spreadPoints: 12,
      commissionPerLot: 7,
      slippagePoints: 2,
      status: 'completed',
      progressPct: 100,
      ambiguousBarsCount: 0,
      reconciliationOk: true,
      reconciliationDelta: 0,
      errorMessage: null,
      validationMode: 'is_oos_split',
      warnings: ['Spread-to-SL ratio > 0.15'],
      dataIntegrityPassed: true,
      representativePicks: { winningTp: 1, losingSl: 2, signalClose: null },
      isFavorite: false,
      startDate: null,
      endDate: null,
      params: {},
      equityCurve: [],
      riskConfig: null,
      executionGuards: null,
      validationConfig: null,
      symbolSpec: null,
      dataIntegrity: {
        barsCount: 500,
        startUtc: '2026-01-01T00:00:00Z',
        endUtc: '2026-02-01T00:00:00Z',
        isStrictlyMonotonic: true,
        duplicateTimestampsCount: 0,
        missingCalendarBarsCount: 2,
        ohlcInvariantValid: true,
        nonPositivePriceOrVolumeCount: 0,
        missingFillPolicy: 'ffill',
        passed: true,
      },
      metrics: {
        totalTrades: 1, winningTrades: 1, losingTrades: 0, winRatePct: 100, payoffRatio: null,
        netProfit: 250, grossProfit: 250, grossLoss: 0, profitFactor: null, expectancy: 250,
        maxDrawdownUsd: 0, maxDrawdownPct: 0, sharpeRatio: 1.5, sortinoRatio: 2.0,
        calmarRatio: 3.0, cagrPct: 15, ulcerIndex: 0.1, var95Pct: 0.5, cvar95Pct: 0.7,
        avgR: 2.5, expectancyR: 2.5, sqn: null, totalSwapUsd: -4.2,
        skippedRiskTooSmallCount: 3, spreadBlockedCount: 5, exposurePct: 12.5, turnoverPer30d: 8.4,
      },
      isMetrics: {
        totalTrades: 10, winningTrades: 6, losingTrades: 4, winRatePct: 60, payoffRatio: 1.67,
        netProfit: 300, grossProfit: 500, grossLoss: 200, profitFactor: 2.5, expectancy: 30,
        maxDrawdownUsd: 50, maxDrawdownPct: 0.5, sharpeRatio: 1.8, sortinoRatio: 2.2,
        calmarRatio: 3.5, cagrPct: 20, ulcerIndex: 0.2, var95Pct: 0.6, cvar95Pct: 0.8,
        avgR: 0.4, expectancyR: 0.4, sqn: 1.9, totalSwapUsd: -2,
        skippedRiskTooSmallCount: 0, spreadBlockedCount: 0, exposurePct: 14, turnoverPer30d: 9,
      },
      oosMetrics: {
        totalTrades: 5, winningTrades: 3, losingTrades: 2, winRatePct: 60, payoffRatio: 1.67,
        netProfit: 120, grossProfit: 200, grossLoss: 80, profitFactor: 2.5, expectancy: 24,
        maxDrawdownUsd: 30, maxDrawdownPct: 0.3, sharpeRatio: 1.4, sortinoRatio: 1.9,
        calmarRatio: 2.9, cagrPct: 15, ulcerIndex: 0.2, var95Pct: 0.6, cvar95Pct: 0.8,
        avgR: 0.35, expectancyR: 0.35, sqn: 1.2, totalSwapUsd: -1,
        skippedRiskTooSmallCount: 0, spreadBlockedCount: 0, exposurePct: 11, turnoverPer30d: 7,
      },
      createdAt: '2026-01-01T00:00:00Z',
      startedAt: null,
      completedAt: null,
      updatedAt: '2026-02-01T00:00:00Z',
    }

    const wrapper = mount(BacktestValidationSummary, {
      props: { run },
      global: { components: globalComponents },
    })

    expect(wrapper.find('[data-testid="run-warnings-banner"]').text()).toContain('Spread-to-SL ratio > 0.15')
    expect(wrapper.find('[data-testid="ohlcv-integrity-badge"]').text()).toContain('Integrity Passed')
    expect(wrapper.find('[data-testid="skipped-risk-chip"]').text()).toContain('3')
    expect(wrapper.find('[data-testid="spread-blocked-chip"]').text()).toContain('5')
    expect(wrapper.find('[data-testid="metric-sqn"]').text()).toContain('—')
    expect(wrapper.find('[data-testid="is-metrics-card"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="oos-metrics-card"]').exists()).toBe(true)
  })

  it('BacktestBenchmarkChart shows empty state when absent and calls Plotly with Buy-and-Hold & MC band', async () => {
    plotlyReactMock.mockReset()
    const emptyWrapper = mount(BacktestBenchmarkChart, {
      props: { strategyEquityCurve: [], initialBalance: 10000, benchmarks: null },
      global: { components: globalComponents },
    })
    expect(emptyWrapper.find('.app-empty-state').exists()).toBe(true)

    const benchmarks: RunBenchmarks = {
      runId: 'r1',
      dataIntegrity: null,
      periodStability: null,
      benchmarkSuite: {
        buyAndHold: { finalBalance: 10200, returnPct: 2, maxDrawdownPct: 1.5, sharpeRatio: 0.8, exposurePct: 100, nTrades: 1 },
        randomMonteCarlo: {
          trials: 200,
          meanReturnPct: 0.5,
          medianReturnPct: 0.3,
          pRandomBeatsBh: 0.25,
          strategySkillPercentile: 87.5,
          p05EquityCurve: [{ time: '2026-01-01T00:00:00Z', equity: 9700 }, { time: '2026-01-02T00:00:00Z', equity: 9800 }],
          medianEquityCurve: [{ time: '2026-01-01T00:00:00Z', equity: 10000 }, { time: '2026-01-02T00:00:00Z', equity: 10030 }],
          p95EquityCurve: [{ time: '2026-01-01T00:00:00Z', equity: 10200 }, { time: '2026-01-02T00:00:00Z', equity: 10450 }],
        },
        strategyExposurePct: 18,
        turnoverPer30d: 10,
        deltaVsBhPp: 3.5,
      },
    }

    const wrapper = mount(BacktestBenchmarkChart, {
      props: {
        strategyEquityCurve: [
          { time: '2026-01-01T00:00:00Z', balance: 10000, equity: 10000, drawdownPct: 0 },
          { time: '2026-01-02T00:00:00Z', balance: 10550, equity: 10550, drawdownPct: 0 },
        ],
        initialBalance: 10000,
        benchmarks,
      },
      global: { components: globalComponents },
    })

    await Vue.nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.find('[data-testid="benchmark-plotly-canvas"]').exists()).toBe(true)
    expect(plotlyReactMock).toHaveBeenCalledTimes(1)
    const traces = plotlyReactMock.mock.calls[0][1]
    expect(traces.length).toBe(5)

    await wrapper.find('[data-testid="benchmark-preset-strategy-bh"]').trigger('click')
    await Vue.nextTick()
    await new Promise((r) => setTimeout(r, 0))
    const vsBhTraces = plotlyReactMock.mock.calls[plotlyReactMock.mock.calls.length - 1][1]
    const vsBhLayout = plotlyReactMock.mock.calls[plotlyReactMock.mock.calls.length - 1][2]
    expect(vsBhTraces.length).toBe(2)
    expect(vsBhLayout.yaxis?.autorange).toBe(true)

    await wrapper.find('[data-testid="toggle-series-bh"]').trigger('click')
    await Vue.nextTick()
    await new Promise((r) => setTimeout(r, 0))
    const singleTraces = plotlyReactMock.mock.calls[plotlyReactMock.mock.calls.length - 1][1]
    expect(singleTraces.length).toBe(1)
    expect(singleTraces[0].name).toBe('Strategy')
  })

  it('BacktestCostSensitivityPanel renders friction sweep rows and nullable break-even multiplier', () => {
    const costSensitivity: RunCostSensitivity = {
      runId: 'r1',
      costSensitivity: {
        points: [
          { multiplier: 0, effectiveCommissionBps: 0, effectiveSpreadPips: 0, returnPct: 6.2, netPnlUsd: 620, sharpeRatio: 2.1, nTrades: 15, costDragPp: 0 },
          { multiplier: 1, effectiveCommissionBps: 0.7, effectiveSpreadPips: 1.2, returnPct: 4.8, netPnlUsd: 480, sharpeRatio: 1.7, nTrades: 15, costDragPp: 1.4 },
        ],
        costDragPpAt1x: 1.4,
        breakevenFrictionMultiplier: null,
      },
    }

    const wrapper = mount(BacktestCostSensitivityPanel, {
      props: { costSensitivity },
      global: { components: globalComponents },
    })

    expect(wrapper.findAll('[data-testid="cost-sensitivity-row"]')).toHaveLength(2)
    expect(wrapper.find('[data-testid="breakeven-multiplier-badge"]').text()).toContain('—')
  })

  it('BacktestPeriodStabilityTable displays overfit warning banner and stability fold metrics', () => {
    const periodStability: PeriodStabilityReport = {
      validationMode: 'walk_forward',
      embargoBars: 24,
      periods: [
        {
          label: 'Fold 1 (OOS)',
          startUtc: '2026-01-15T00:00:00Z',
          endUtc: '2026-02-01T00:00:00Z',
          barsCount: 400,
          returnPct: -1.5,
          bhReturnPct: 1.2,
          deltaVsBhPp: -2.7,
          sharpeRatio: -0.6,
          maxDrawdownPct: 4.5,
          nTrades: 8,
          exposurePct: 15.2,
          isSharpeRatio: 2.4,
        },
      ],
      overfittingRatio: 2.8,
      effectiveTrialsCount: 5,
      deflatedSharpeRatio: 0.18,
      bootstrapCi95: { returnPctLow: -3.2, returnPctHigh: 1.1, sharpeLow: -0.9, sharpeHigh: 0.4, blockLength: 10, nResamples: 200 },
      overfitWarning: true,
    }

    const wrapper = mount(BacktestPeriodStabilityTable, {
      props: { periodStability },
      global: { components: globalComponents },
    })

    expect(wrapper.find('[data-testid="overfit-warning-banner"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-testid="period-stability-row"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('Fold 1 (OOS)')
    expect(wrapper.text()).toContain('0.18')
  })

  it('BacktestTradeInspectorDrawer handles quick-picks, 120/80 toggle, truncation banner, v5 Lightweight Charts, and error trace ID', async () => {
    createChartMock.mockClear()
    addSeriesMock.mockClear()
    createSeriesMarkersMock.mockClear()
    createPriceLineMock.mockClear()

    const trades: BacktestTrade[] = [
      {
        tradeNumber: 1, symbol: 'EURUSD', side: 'BUY', volumeLots: 0.1,
        entryTime: '2026-02-01T08:00:00Z', entryPrice: 1.08, exitTime: '2026-02-01T12:00:00Z',
        exitPrice: 1.085, sl: 1.078, tp: 1.085, exitReason: 'TP', grossPnl: 50, commission: 0.7, netPnl: 49.3,
        intraBarAmbiguous: false, initialSl: 1.078, finalSl: 1.08, initialRiskUsd: 20, rMultiple: 2.46,
        swapUsd: 0, beTriggeredAt: '2026-02-01T10:00:00Z',
      },
      {
        tradeNumber: 2, symbol: 'EURUSD', side: 'SELL', volumeLots: 0.1,
        entryTime: '2026-02-02T08:00:00Z', entryPrice: 1.085, exitTime: '2026-02-02T10:00:00Z',
        exitPrice: 1.087, sl: 1.087, tp: 1.08, exitReason: 'SL', grossPnl: -20, commission: 0.7, netPnl: -20.7,
        intraBarAmbiguous: false, initialSl: 1.087, finalSl: 1.087, initialRiskUsd: 20, rMultiple: -1.03,
        swapUsd: 0, beTriggeredAt: null,
      },
    ]

    const context: TradeChartContext = {
      trade: {
        tradeNumber: 1, symbol: 'EURUSD', side: 'BUY', volumeLots: 0.1,
        entryTime: '2026-02-01T08:00:00Z', exitTime: '2026-02-01T12:00:00Z',
        entryPrice: 1.08, exitPrice: 1.085, slPrice: 1.078, initialSl: 1.078, finalSl: 1.08,
        tpPrice: 1.085, beTriggeredAt: '2026-02-01T10:00:00Z', initialRiskUsd: 20, rMultiple: 2.46,
        grossPnl: 50, commission: 0.7, swapUsd: 0, netPnl: 49.3, exitReason: 'TP', intraBarAmbiguous: false,
      },
      bars: [
        { time: '2026-02-01T08:00:00Z', open: 1.0799, high: 1.081, low: 1.0795, close: 1.0808, volume: 100 },
        { time: '2026-02-01T10:00:00Z', open: 1.0808, high: 1.083, low: 1.0805, close: 1.0825, volume: 120 },
        { time: '2026-02-01T12:00:00Z', open: 1.0825, high: 1.0852, low: 1.082, close: 1.085, volume: 110 },
      ],
      entryBarIndex: 0,
      exitBarIndex: 2,
      windowTruncated: true,
      anchorGapBars: 65,
    }

    const wrapper = mount(BacktestTradeInspectorDrawer, {
      props: {
        open: true,
        trades,
        activeTradeNumber: 1,
        representativePicks: { winningTp: 1, losingSl: 2, signalClose: null },
        context,
        loading: false,
        error: null,
        expandedContext: false,
      },
      global: {
        components: globalComponents,
        stubs: { Teleport: true },
      },
    })

    await Vue.nextTick()
    await new Promise((r) => setTimeout(r, 0))

    expect(wrapper.find('[data-testid="window-truncated-banner"]').text()).toContain('65')
    expect(createChartMock).toHaveBeenCalledTimes(1)
    expect(addSeriesMock).toHaveBeenCalledWith(CandlestickSeriesSentinel, expect.any(Object))
    expect(createSeriesMarkersMock).toHaveBeenCalledTimes(1)
    expect(createPriceLineMock).toHaveBeenCalledTimes(4) // ENTRY, INITIAL SL, FINAL SL, TP

    await wrapper.find('[data-testid="pick-losing-sl"]').trigger('click')
    expect(wrapper.emitted('select-trade')?.[0]).toEqual([2])

    await wrapper.find('[data-testid="inspector-next-btn"]').trigger('click')
    expect(wrapper.emitted('select-trade')?.[1]).toEqual([2])

    await wrapper.find('[data-testid="inspector-context-toggle"]').trigger('click')
    expect(wrapper.emitted('toggle-context')).toHaveLength(1)

    // Error state shows AppErrorBanner with copyable requestId
    await wrapper.setProps({
      context: null,
      error: { code: 'NOT_FOUND', message: 'Candles unavailable', status: 404, requestId: 'trace-010-abc' },
    })
    expect(wrapper.find('[data-testid="inspector-error-banner"]').text()).toContain('trace-010-abc')

    // Empty state
    await wrapper.setProps({ error: null, context: null })
    expect(wrapper.find('[data-testid="inspector-empty-state"]').exists()).toBe(true)

    // Loading state
    await wrapper.setProps({ loading: true })
    expect(wrapper.find('[data-testid="inspector-skeleton"]').exists()).toBe(true)
  })

  it('BacktestHistoryPanel filters All/Favorites, toggles favorites, and emits inspect-run & restore-run-params', async () => {
    const baseMetrics = {
      totalTrades: 24, winningTrades: 15, losingTrades: 9, winRatePct: 62.5, payoffRatio: 1.85,
      netProfit: 640.5, grossProfit: 900, grossLoss: 259.5, profitFactor: 3.47, expectancy: 26.6,
      maxDrawdownUsd: 80, maxDrawdownPct: 0.8, sharpeRatio: 2.1, sortinoRatio: 2.6,
      calmarRatio: 4.0, cagrPct: 25, ulcerIndex: 0.3, var95Pct: 0.5, cvar95Pct: 0.8,
      avgR: 0.5, expectancyR: 0.5, sqn: 2.1, totalSwapUsd: 0,
      skippedRiskTooSmallCount: 0, spreadBlockedCount: 0, exposurePct: 20, turnoverPer30d: 10,
    }
    const runs = [
      {
        id: 'r1', strategyId: 's1', strategyVersionId: 'v1', templateKey: 'ema_atr_trend',
        symbol: 'EURUSD', timeframe: 'M15', initialBalance: 5000, spreadPoints: 10, commissionPerLot: 7, slippagePoints: 2,
        status: 'completed', progressPct: 100, ambiguousBarsCount: 0, reconciliationOk: true, reconciliationDelta: 0,
        errorMessage: null, metrics: baseMetrics, validationMode: 'single' as const, warnings: [],
        dataIntegrityPassed: true, representativePicks: null, isFavorite: true,
        startDate: '2026-01-01T00:00:00Z', endDate: '2026-03-01T23:59:59Z',
        createdAt: '2026-03-02T00:00:00Z', startedAt: null, completedAt: null, updatedAt: '2026-03-02T00:00:00Z',
      },
      {
        id: 'r2', strategyId: 's1', strategyVersionId: 'v1', templateKey: 'ema_atr_trend',
        symbol: 'GBPUSD', timeframe: 'H1', initialBalance: 5000, spreadPoints: 10, commissionPerLot: 7, slippagePoints: 2,
        status: 'completed', progressPct: 100, ambiguousBarsCount: 0, reconciliationOk: true, reconciliationDelta: 0,
        errorMessage: null, metrics: { ...baseMetrics, netProfit: -120, winRatePct: 40 }, validationMode: 'single' as const, warnings: [],
        dataIntegrityPassed: true, representativePicks: null, isFavorite: false,
        startDate: null, endDate: null,
        createdAt: '2026-03-01T00:00:00Z', startedAt: null, completedAt: null, updatedAt: '2026-03-01T00:00:00Z',
      },
    ]

    const wrapper = mount(BacktestHistoryPanel, {
      props: { runs, selectedRunId: 'r1' },
      global: { components: globalComponents },
    })

    expect(wrapper.find('[data-testid="history-filter-all"]').text()).toContain('(2)')
    expect(wrapper.find('[data-testid="history-filter-favorites"]').text()).toContain('(1)')
    expect(wrapper.find('[data-testid="history-run-r1"]').text()).toContain('24')
    expect(wrapper.find('[data-testid="history-run-r1"]').text()).toContain('62.5%')
    expect(wrapper.find('[data-testid="history-run-r1"]').text()).toContain('+640.50')
    expect(wrapper.find('[data-testid="history-run-r1"]').text()).toContain('Data: 2026-01-01 → 2026-03-01')
    expect(wrapper.find('[data-testid="history-executed-at-r1"]').text()).toContain('Executed: 2026-03-02 00:00 UTC')

    await wrapper.find('[data-testid="history-filter-favorites"]').trigger('click')
    expect(wrapper.find('[data-testid="history-run-r1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="history-run-r2"]').exists()).toBe(false)

    await wrapper.find('[data-testid="toggle-favorite-r1"]').trigger('click')
    expect(wrapper.emitted('toggle-favorite')?.[0]).toEqual([{ runId: 'r1', isFavorite: false }])

    await wrapper.find('[data-testid="open-results-r1"]').trigger('click')
    expect(wrapper.emitted('inspect-run')?.[0]).toEqual(['r1'])

    await wrapper.find('[data-testid="restore-params-r1"]').trigger('click')
    expect(wrapper.emitted('restore-run-params')?.[0]).toEqual(['r1'])
  })

  it('BacktestRunPanel renders trade metrics & payoffRatio, paginated trades, editable params, restoreRunParams, and Save as vN+1', async () => {
    const catalog: StrategyTemplate[] = [
      {
        key: 'ema_atr_trend',
        name: 'EMA ATR Trend',
        description: 'Trend',
        defaultParams: { fast_period: 12, slow_period: 26 },
        paramSchema: {
          fast_period: { type: 'int', min: 2, max: 100 },
          slow_period: { type: 'int', min: 5, max: 200 },
        },
        supportedTimeframes: ['M15', 'H1'],
        marketRegime: 'trend',
        recommendedRiskConfig: createDefaultRiskConfig(),
      },
    ]
    const strategies = [
      { id: 's1', name: 'My EMA', templateKey: 'ema_atr_trend', description: null, activeVersion: 1, createdAt: 'c', updatedAt: 'u' },
    ]
    const versions = [
      {
        id: 'v1',
        strategyId: 's1',
        versionNumber: 1,
        templateKey: 'ema_atr_trend',
        params: { fast_period: 10, slow_period: 24 },
        causalityMode: 'closed_bar_t_to_t_plus_1',
        notes: 'Initial',
        riskConfig: createDefaultRiskConfig({ slMode: 'pips', slPips: 18 } as any),
        executionGuards: { sessionStartUtc: 8, sessionEndUtc: 16, maxSpreadPips: 1.5, maxSpreadToSlRatio: 0.12 },
        createdAt: 'c',
      },
    ]
    const selectedRun: BacktestRunDetail = {
      id: 'r1',
      strategyId: 's1',
      strategyVersionId: 'v1',
      templateKey: 'ema_atr_trend',
      symbol: 'GBPUSD',
      timeframe: 'H1',
      initialBalance: 10000,
      spreadPoints: 10,
      commissionPerLot: 7,
      slippagePoints: 2,
      status: 'completed',
      progressPct: 100,
      ambiguousBarsCount: 0,
      reconciliationOk: true,
      reconciliationDelta: 0,
      errorMessage: null,
      validationMode: 'single',
      warnings: [],
      dataIntegrityPassed: true,
      representativePicks: { winningTp: 1, losingSl: null, signalClose: null },
      isFavorite: false,
      startDate: '2026-01-01T00:00:00Z',
      endDate: '2026-02-01T23:59:59Z',
      params: { fast_period: 8, slow_period: 21 },
      equityCurve: [],
      riskConfig: createDefaultRiskConfig({ slMode: 'pips', slPips: 22 } as any),
      executionGuards: createDefaultExecutionGuards(),
      validationConfig: createDefaultValidationConfig(),
      symbolSpec: null,
      dataIntegrity: null,
      metrics: {
        totalTrades: 30, winningTrades: 18, losingTrades: 12, winRatePct: 60, payoffRatio: 2.35,
        netProfit: 820, grossProfit: 1200, grossLoss: 380, profitFactor: 3.16, expectancy: 27.3,
        maxDrawdownUsd: 90, maxDrawdownPct: 0.9, sharpeRatio: 2.0, sortinoRatio: 2.5,
        calmarRatio: 3.8, cagrPct: 22, ulcerIndex: 0.3, var95Pct: 0.6, cvar95Pct: 0.9,
        avgR: 0.6, expectancyR: 0.6, sqn: 2.2, totalSwapUsd: 0,
        skippedRiskTooSmallCount: 0, spreadBlockedCount: 0, exposurePct: 15, turnoverPer30d: 9,
      },
      isMetrics: null,
      oosMetrics: null,
      createdAt: '2026-02-02T00:00:00Z',
      startedAt: null,
      completedAt: null,
      updatedAt: '2026-02-02T00:00:00Z',
    }
    const trades: BacktestTrade[] = [
      {
        tradeNumber: 1, symbol: 'GBPUSD', side: 'BUY', volumeLots: 0.1,
        entryTime: '2026-01-05T08:00:00Z', entryPrice: 1.25, exitTime: '2026-01-05T12:00:00Z',
        exitPrice: 1.255, sl: 1.248, tp: 1.255, exitReason: 'TP', grossPnl: 50, commission: 0.7, netPnl: 49.3,
        intraBarAmbiguous: false, initialSl: 1.248, finalSl: 1.248, initialRiskUsd: 20, rMultiple: 2.46,
        swapUsd: 0, beTriggeredAt: null,
      },
    ]

    const wrapper = mount(BacktestRunPanel, {
      props: {
        strategies,
        selectedStrategy: strategies[0],
        selectedVersions: versions,
        catalog,
        runs: [selectedRun],
        selectedRun,
        selectedRunTrades: trades,
        selectedRunTradesPagination: { page: 1, pageSize: 20, totalItems: 30, totalPages: 2, hasNext: true, hasPrev: false },
        loadingRunTrades: false,
        candleSymbols: [],
        runningAction: false,
      },
      global: {
        components: globalComponents,
        stubs: { Teleport: true },
      },
    })

    await Vue.nextTick()

    // Trade summary metrics + payoffRatio & execution timestamp
    expect(wrapper.find('[data-testid="selected-run-executed-at"]').text()).toContain('Executed: 2026-02-02 00:00 UTC')
    expect(wrapper.find('[data-testid="metric-total-trades"]').text()).toContain('30')
    expect(wrapper.find('[data-testid="metric-won-lost"]').text()).toContain('18 / 12')
    expect(wrapper.find('[data-testid="metric-win-rate"]').text()).toContain('60.0%')
    expect(wrapper.find('[data-testid="metric-payoff-ratio"]').text()).toContain('2.35:1')

    // select-strategy emitted automatically when strategy selected
    expect(wrapper.emitted('select-strategy')?.[0]).toEqual(['s1'])

    // AppPagination emits load-trades-page
    await wrapper.find('[data-testid="pagination-next-btn"]').trigger('click')
    expect(wrapper.emitted('load-trades-page')?.[0]).toEqual([{ runId: 'r1', page: 2, pageSize: 20 }])

    // Edit strategy parameter and submit backtest -> sends paramsOverride
    const fastInput = wrapper.find('[data-testid="param-input-fast_period"] input')
    await fastInput.setValue('15')
    await wrapper.find('form').trigger('submit.prevent')
    expect(wrapper.emitted('run-backtest')?.[0]?.[0]).toMatchObject({
      strategyId: 's1',
      strategyVersionId: 'v1',
      paramsOverride: { fast_period: 15, slow_period: 24 },
    })

    // Save as v2 from form emits add-version with riskConfig + executionGuards
    await wrapper.find('[data-testid="form-version-notes-input"] input').setValue('Tuned 15/24')
    await wrapper.find('[data-testid="form-save-version-btn"]').trigger('click')
    expect(wrapper.emitted('add-version')?.[0]?.[0]).toMatchObject({
      strategyId: 's1',
      params: { fast_period: 15, slow_period: 24 },
      notes: 'Tuned 15/24',
      riskConfig: expect.objectContaining({ slMode: 'pips', slPips: 18 }),
      executionGuards: expect.objectContaining({ sessionStartUtc: 8, sessionEndUtc: 16 }),
    })

    // Updating selectedVersions selects v2 and displays Saved as v2 badge
    const v2 = { ...versions[0], id: 'v2', versionNumber: 2, params: { fast_period: 15, slow_period: 24 }, notes: 'Tuned 15/24' }
    await wrapper.setProps({ selectedVersions: [v2, versions[0]] })
    expect(wrapper.find('[data-testid="saved-version-badge"]').text()).toContain('Saved as v2')

    // Restore Params from active run populates form + shows confirmation notice
    await wrapper.find('[data-testid="active-restore-params-btn"]').trigger('click')
    expect(wrapper.find('[data-testid="restore-params-notice"]').exists()).toBe(true)
    expect((wrapper.find('[data-testid="param-input-fast_period"] input').element as HTMLInputElement).value).toBe('8')

    // Nullable payoffRatio renders em-dash
    await wrapper.setProps({
      selectedRun: { ...selectedRun, metrics: { ...selectedRun.metrics!, payoffRatio: null } },
      loadingRunTrades: true,
    })
    expect(wrapper.find('[data-testid="metric-payoff-ratio"]').text()).toContain('—')
    expect(wrapper.find('[data-testid="trades-loading-skeleton"]').exists()).toBe(true)
  })

  it('BacktestRunPanel renders float strategy params with step="any", localized labels/hints, and AppHelpTooltip per param', async () => {
    const catalog: StrategyTemplate[] = [
      {
        key: 'london_ny_breakout_rr',
        name: 'London/NY Breakout',
        description: 'Session breakout',
        defaultParams: {
          box_start_utc: 0,
          volume_lots: 0.1,
          point: 0.00001,
          sl_pips_cap: 25,
          target_rr: 2.25,
        },
        paramSchema: {
          box_start_utc: { type: 'int', min: 0, max: 23 },
          volume_lots: { type: 'float', min: 0.01, max: 100 },
          point: { type: 'float', min: 0.000001, max: 1 },
          sl_pips_cap: { type: 'float', min: 5, max: 200 },
          target_rr: { type: 'float', min: 0.5, max: 10 },
        },
        supportedTimeframes: ['M15'],
        marketRegime: 'session_breakout',
        recommendedRiskConfig: createDefaultRiskConfig(),
      },
    ]
    const strategies = [
      { id: 's1', name: 'Breakout Bot', templateKey: 'london_ny_breakout_rr', description: null, activeVersion: 1, createdAt: 'c', updatedAt: 'u' },
    ]
    const versions = [
      {
        id: 'v1',
        strategyId: 's1',
        versionNumber: 1,
        templateKey: 'london_ny_breakout_rr',
        params: { box_start_utc: 0, volume_lots: 0.1, point: 0.00001, sl_pips_cap: 25, target_rr: 2.25 },
        causalityMode: 'closed_bar_t_to_t_plus_1',
        notes: null,
        createdAt: 'c',
      },
    ]

    const wrapper = mount(BacktestRunPanel, {
      props: {
        strategies,
        selectedStrategy: strategies[0],
        selectedVersions: versions,
        catalog,
        runs: [],
        selectedRun: null,
        selectedRunTrades: [],
        candleSymbols: [],
        runningAction: false,
      },
      global: {
        components: globalComponents,
        stubs: { Teleport: true },
      },
    })

    await Vue.nextTick()

    expect(wrapper.find('[data-testid="strategy-params-section"]').text()).toContain(
      strategiesMessages.en['strategies.backtest.params_subtitle'],
    )

    // Float parameters must use step="any" (never 0.1) while int params use step="1"
    const pointWrapper = wrapper.find('[data-testid="param-input-point"]')
    expect(pointWrapper.find('input').attributes('step')).toBe('any')
    expect((pointWrapper.find('input').element as HTMLInputElement).value).toBe('0.00001')
    expect(pointWrapper.text()).toContain('Instrument Point Size')
    expect(pointWrapper.text()).toContain('0.00001 FX · 0.001 JPY · 0.01 Gold')

    const volumeWrapper = wrapper.find('[data-testid="param-input-volume_lots"]')
    expect(volumeWrapper.find('input').attributes('step')).toBe('any')
    expect(volumeWrapper.text()).toContain('Base Order Lots')

    const boxStartWrapper = wrapper.find('[data-testid="param-input-box_start_utc"]')
    expect(boxStartWrapper.find('input').attributes('step')).toBe('1')
    expect(boxStartWrapper.text()).toContain('Box Start (UTC Hour)')

    // Every rendered parameter includes an AppHelpTooltip with its parameter topicId
    const paramGrid = wrapper.find('[data-testid="strategy-params-grid"]')
    const paramTooltips = paramGrid.findAllComponents(AppHelpTooltip)
    expect(paramTooltips).toHaveLength(5)
    expect(paramTooltips.map((tooltip: { props: (name: string) => unknown }) => tooltip.props('topicId'))).toEqual([
      'box_start_utc',
      'volume_lots',
      'point',
      'sl_pips_cap',
      'target_rr',
    ])
  })

  it('maintains strict EN/ES key parity in strategiesMessages and HELP_TOPICS and formats execution timestamps safely', () => {
    const enKeys = Object.keys(strategiesMessages.en).sort()
    const esKeys = Object.keys(strategiesMessages.es).sort()
    expect(enKeys).toEqual(esKeys)

    const paramKeys = [
      'fast_period', 'slow_period', 'atr_period', 'sl_atr_mult', 'tp_atr_mult',
      'volume_lots', 'point', 'rsi_period', 'oversold', 'overbought',
      'box_start_utc', 'box_end_utc', 'trade_start_utc', 'trade_end_utc',
      'sl_pips_cap', 'target_rr',
    ]
    for (const key of paramKeys) {
      expect((strategiesMessages.en as Record<string, string>)[`strategies.params.${key}.label`]).toBeTruthy()
      expect((strategiesMessages.es as Record<string, string>)[`strategies.params.${key}.label`]).toBeTruthy()
      expect((strategiesMessages.en as Record<string, string>)[`strategies.params.${key}.hint`]).toBeTruthy()
      expect((strategiesMessages.es as Record<string, string>)[`strategies.params.${key}.hint`]).toBeTruthy()
      expect(HELP_GLOSSARY[key as keyof typeof HELP_GLOSSARY]).toBeDefined()
    }

    for (const topic of HELP_TOPICS) {
      expect(topic.title.en.trim().length).toBeGreaterThan(2)
      expect(topic.title.es.trim().length).toBeGreaterThan(2)
      expect(topic.summary.en.trim().length).toBeGreaterThan(10)
      expect(topic.summary.es.trim().length).toBeGreaterThan(10)
      expect(topic.whyItMatters.en.trim().length).toBeGreaterThan(10)
      expect(topic.whyItMatters.es.trim().length).toBeGreaterThan(10)
    }

    expect(formatRunExecutionTime('2026-03-02T14:35:12Z')).toBe('2026-03-02 14:35 UTC')
    expect(formatRunExecutionTime('2026-03-02T14:35:12')).toBe('2026-03-02 14:35 UTC')
    expect(formatRunExecutionTime(null)).toBe('—')
    expect(formatRunExecutionTime('not-a-date')).toBe('—')
  })
})
