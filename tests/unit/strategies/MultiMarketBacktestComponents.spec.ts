import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import type { BacktestBatchDetail } from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readComp = (name: string) =>
  readFileSync(join(root, 'features', 'strategies', 'components', `${name}.vue`), 'utf-8')

const plotlyReactMock = vi.fn()
const plotlyPurgeMock = vi.fn()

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
    if (dep === 'plotly.js-dist-min') {
      return { react: plotlyReactMock, purge: plotlyPurgeMock }
    }
    if (dep === './StrategyChartVisual.vue') {
      return { props: ['archetype', 'variant', 'outcome'], template: '<div data-testid="strategy-chart-visual" />' }
    }
    throw new Error(`Unexpected import in ${id}: ${dep}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

const MultiMarketSymbolPicker = compileSfc(readComp('MultiMarketSymbolPicker'), 'MultiMarketSymbolPicker')
const MultiMarketComparisonPanel = compileSfc(readComp('MultiMarketComparisonPanel'), 'MultiMarketComparisonPanel')

const globalStubs = {
  AppBadge: { props: ['variant', 'size', 'dot'], template: '<span class="app-badge"><slot /></span>' },
  AppButton: {
    props: ['variant', 'size', 'loading', 'disabled', 'type'],
    emits: ['click'],
    template: '<button :type="type || \'button\'" :disabled="disabled || loading" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  AppMetricCard: {
    props: ['title', 'value', 'subtitle', 'valueClass'],
    template: '<div class="metric-card"><span>{{ title }}</span><strong>{{ value }}</strong></div>',
  },
}

describe('Spec 020 — Multi-Market Backtesting UI Components', () => {
  it('MultiMarketSymbolPicker shows readiness, MT5 vs Default spec badges, and emits sync-missing', async () => {
    const wrapper = mount(MultiMarketSymbolPicker, {
      props: {
        modelValue: ['EURUSD', 'NAS100'],
        timeframe: 'M15',
        candleSymbols: [
          { symbol: 'EURUSD', timeframe: 'M15', count: 1200, firstTime: null, lastTime: null },
        ],
        bridgeSpecs: [
          {
            symbol: 'EURUSD#',
            digits: 5,
            point: 0.00001,
            tickSize: 0.00001,
            tickValue: 1,
            contractSize: 100000,
            volumeMin: 0.01,
            volumeMax: 100,
            volumeStep: 0.01,
            stopsLevel: 0,
            freezeLevel: 0,
            tradeMode: 4,
            currencyProfit: 'USD',
            updatedAt: null,
          },
        ],
        canSyncCandles: true,
      },
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('[data-testid="readiness-badge-EURUSD"]').text()).toContain('Ready')
    expect(wrapper.find('[data-testid="readiness-badge-NAS100"]').text()).toContain('Missing Candles')
    expect(wrapper.find('[data-testid="spec-source-badge-EURUSD"]').text()).toContain('MT5 Spec')
    expect(wrapper.find('[data-testid="spec-source-badge-NAS100"]').text()).toContain('Default Spec')

    await wrapper.find('[data-testid="sync-missing-markets-btn"]').trigger('click')
    expect(wrapper.emitted('sync-missing')?.[0]).toEqual([['NAS100']])

    await wrapper.find('[data-testid="market-group-metals"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['EURUSD', 'NAS100', 'XAUUSD', 'XAGUSD']])
  })

  it('MultiMarketComparisonPanel renders KPIs, normalized Plotly chart, failed error, and inspect/deploy actions', async () => {
    plotlyReactMock.mockClear()
    const batch: BacktestBatchDetail = {
      id: 'batch-1',
      strategyId: 'strat-1',
      strategyVersionId: 'ver-1',
      strategyName: 'London Breakout',
      timeframe: 'M15',
      symbols: ['EURUSD', 'NAS100'],
      initialBalance: 10000,
      status: 'partial_failed',
      totalSymbols: 2,
      completedSymbols: 1,
      failedSymbols: 1,
      passedSymbols: 1,
      passRatePct: 100,
      meanReturnPct: 12,
      medianProfitFactor: 1.85,
      bestSymbol: 'EURUSD',
      isFavorite: false,
      createdAt: '2026-12-29T10:00:00Z',
      startedAt: '2026-12-29T10:00:01Z',
      completedAt: '2026-12-29T10:00:05Z',
      startDate: null,
      endDate: null,
      errorMessage: null,
      items: [
        {
          symbol: 'EURUSD',
          runId: 'run-eur',
          assetClass: 'forex',
          specSource: 'override',
          status: 'completed',
          errorMessage: null,
          netProfit: 1200,
          returnPct: 12,
          profitFactor: 1.85,
          sharpeRatio: 1.4,
          maxDrawdownPct: 4.5,
          winRatePct: 58,
          expectancyR: 0.42,
          totalTrades: 22,
          passed: true,
        },
        {
          symbol: 'NAS100',
          runId: 'run-nas',
          assetClass: 'indices',
          specSource: 'default',
          status: 'failed',
          errorMessage: 'Insufficient candles',
          netProfit: null,
          returnPct: null,
          profitFactor: null,
          sharpeRatio: null,
          maxDrawdownPct: null,
          winRatePct: null,
          expectancyR: null,
          totalTrades: 0,
          passed: false,
        },
      ],
      aggregate: {
        totalSymbols: 2,
        completedSymbols: 1,
        failedSymbols: 1,
        passedSymbols: 1,
        passRatePct: 100,
        medianProfitFactor: 1.85,
        meanExpectancyR: 0.42,
        meanReturnPct: 12,
        worstMaxDrawdownPct: 4.5,
        bestSymbol: 'EURUSD',
        worstSymbol: 'EURUSD',
        symbolCurves: [
          {
            symbol: 'EURUSD',
            points: [
              { time: '2026-12-01T00:00:00Z', returnPct: 0 },
              { time: '2026-12-15T00:00:00Z', returnPct: 12 },
            ],
          },
        ],
        compositeCurve: [
          { time: '2026-12-01T00:00:00Z', returnPct: 0 },
          { time: '2026-12-15T00:00:00Z', returnPct: 12 },
        ],
      },
    }

    const wrapper = mount(MultiMarketComparisonPanel, {
      props: { batch, batches: [batch] },
      global: { stubs: globalStubs },
    })

    await Vue.nextTick()
    await new Promise((r) => setTimeout(r, 10))

    expect(wrapper.find('[data-testid="batch-aggregate-kpis"]').text()).toContain('1 / 1')
    expect(wrapper.find('[data-testid="batch-row-error-NAS100"]').text()).toContain('Insufficient candles')
    expect(plotlyReactMock).toHaveBeenCalled()

    await wrapper.find('[data-testid="batch-inspect-EURUSD"]').trigger('click')
    expect(wrapper.emitted('inspect-run')?.[0]).toEqual(['run-eur'])

    await wrapper.find('[data-testid="batch-deploy-demo-EURUSD"]').trigger('click')
    expect(wrapper.emitted('deploy-demo-run')?.[0]).toEqual(['run-eur'])
  })
})
