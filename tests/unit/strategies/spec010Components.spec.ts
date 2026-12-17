import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import {
  createDefaultExecutionGuards,
  createDefaultRiskConfig,
  createDefaultValidationConfig,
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
      return require(join(root, 'features', 'strategies', 'composables', 'strategyView.ts'))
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
      return require(join(root, 'composables', 'errorBanner.ts'))
    }
    if (dep === './AppButton.vue') return AppButtonStub
    if (dep === './AppBadge.vue') return AppBadgeStub
    if (dep === './AppTooltip.vue') return { template: '<span />' }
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
  props: ['modelValue', 'label', 'type', 'size', 'placeholder', 'disabled'],
  emits: ['update:modelValue'],
  template: '<label><span>{{ label }}</span><input :type="type || \'text\'" :value="modelValue" :placeholder="placeholder" :disabled="disabled" @input="$emit(\'update:modelValue\', $event.target.value)" /></label>',
}

const AppMetricCardStub = {
  props: ['title', 'value', 'subtitle'],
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
const BacktestValidationSummary = compileSfc(readComponent('BacktestValidationSummary'), 'BacktestValidationSummary')
const BacktestBenchmarkChart = compileSfc(readComponent('BacktestBenchmarkChart'), 'BacktestBenchmarkChart')
const BacktestCostSensitivityPanel = compileSfc(readComponent('BacktestCostSensitivityPanel'), 'BacktestCostSensitivityPanel')
const BacktestPeriodStabilityTable = compileSfc(readComponent('BacktestPeriodStabilityTable'), 'BacktestPeriodStabilityTable')
const BacktestTradeInspectorDrawer = compileSfc(readComponent('BacktestTradeInspectorDrawer'), 'BacktestTradeInspectorDrawer')

const globalComponents = {
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppMetricCard: AppMetricCardStub,
  AppEmptyState: AppEmptyStateStub,
  AppSkeleton: AppSkeletonStub,
  AppErrorBanner: AppErrorBannerStub,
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
        totalTrades: 1, winningTrades: 1, losingTrades: 0, winRatePct: 100,
        netProfit: 250, grossProfit: 250, grossLoss: 0, profitFactor: null, expectancy: 250,
        maxDrawdownUsd: 0, maxDrawdownPct: 0, sharpeRatio: 1.5, sortinoRatio: 2.0,
        calmarRatio: 3.0, cagrPct: 15, ulcerIndex: 0.1, var95Pct: 0.5, cvar95Pct: 0.7,
        avgR: 2.5, expectancyR: 2.5, sqn: null, totalSwapUsd: -4.2,
        skippedRiskTooSmallCount: 3, spreadBlockedCount: 5, exposurePct: 12.5, turnoverPer30d: 8.4,
      },
      isMetrics: {
        totalTrades: 10, winningTrades: 6, losingTrades: 4, winRatePct: 60,
        netProfit: 300, grossProfit: 500, grossLoss: 200, profitFactor: 2.5, expectancy: 30,
        maxDrawdownUsd: 50, maxDrawdownPct: 0.5, sharpeRatio: 1.8, sortinoRatio: 2.2,
        calmarRatio: 3.5, cagrPct: 20, ulcerIndex: 0.2, var95Pct: 0.6, cvar95Pct: 0.8,
        avgR: 0.4, expectancyR: 0.4, sqn: 1.9, totalSwapUsd: -2,
        skippedRiskTooSmallCount: 0, spreadBlockedCount: 0, exposurePct: 14, turnoverPer30d: 9,
      },
      oosMetrics: {
        totalTrades: 5, winningTrades: 3, losingTrades: 2, winRatePct: 60,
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
})
