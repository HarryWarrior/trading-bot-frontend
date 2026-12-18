import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import {
  BACKTEST_DATE_PRESETS,
  STRATEGY_ERROR_CODES,
  computeBacktestDatePreset,
  deploymentStatusVariant,
  strategyErrorKey,
} from '~/features/strategies/composables/strategyView'
import { evaluateQuoteStaleness, resolveQuoteWsUrl } from '~/features/strategies/composables/useQuoteStream'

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
    expect(cfg).toContain('executionWsUrl')
    expect(cfg).not.toMatch(/\/api\/v1\/execution[^\n]*ws:\s*true/)
  })

  it('resolves direct WS URL in dev and same-origin WS URL in production', () => {
    expect(resolveQuoteWsUrl('tok+1/2', 'ws://127.0.0.1:8008/', { protocol: 'http:', host: 'localhost:3000' })).toBe(
      'ws://127.0.0.1:8008/api/v1/execution/ws/quotes?token=tok%2B1%2F2',
    )
    expect(resolveQuoteWsUrl('abc', 'http://localhost:8008', { protocol: 'http:', host: 'localhost:3000' })).toBe(
      'ws://localhost:8008/api/v1/execution/ws/quotes?token=abc',
    )
    expect(resolveQuoteWsUrl('abc', 'https://exec.example.com/', { protocol: 'http:', host: 'localhost:3000' })).toBe(
      'wss://exec.example.com/api/v1/execution/ws/quotes?token=abc',
    )
    expect(resolveQuoteWsUrl('abc', '', { protocol: 'http:', host: 'app.local' })).toBe(
      'ws://app.local/api/v1/execution/ws/quotes?token=abc',
    )
    expect(resolveQuoteWsUrl('abc', null, { protocol: 'https:', host: 'bot.example.com' })).toBe(
      'wss://bot.example.com/api/v1/execution/ws/quotes?token=abc',
    )
  })

  it('computes backtest date presets anchored on dataset lastTime or UTC today', () => {
    expect(BACKTEST_DATE_PRESETS).toEqual(['1D', '1W', '1M', '3M', '1Y', 'All'])
    const ds = { firstTime: '2024-02-10T00:00:00Z', lastTime: '2026-06-15T23:45:00Z' }
    expect(computeBacktestDatePreset('1D', ds)).toEqual({ startDate: '2026-06-14', endDate: '2026-06-15' })
    expect(computeBacktestDatePreset('1W', ds)).toEqual({ startDate: '2026-06-08', endDate: '2026-06-15' })
    expect(computeBacktestDatePreset('1M', ds)).toEqual({ startDate: '2026-05-15', endDate: '2026-06-15' })
    expect(computeBacktestDatePreset('3M', ds)).toEqual({ startDate: '2026-03-15', endDate: '2026-06-15' })
    expect(computeBacktestDatePreset('1Y', ds)).toEqual({ startDate: '2025-06-15', endDate: '2026-06-15' })
    expect(computeBacktestDatePreset('All', ds)).toEqual({ startDate: '2024-02-10', endDate: '2026-06-15' })

    // Month-end clamping (Mar 31 - 1M -> Feb 28)
    expect(
      computeBacktestDatePreset('1M', { firstTime: '2025-01-01T00:00:00Z', lastTime: '2026-03-31T12:00:00Z' }),
    ).toEqual({ startDate: '2026-02-28', endDate: '2026-03-31' })

    // Fallback to UTC today when no matching dataset, and All clears dates
    const now = new Date('2026-04-10T18:00:00Z')
    expect(computeBacktestDatePreset('1D', null, now)).toEqual({ startDate: '2026-04-09', endDate: '2026-04-10' })
    expect(computeBacktestDatePreset('1W', null, now)).toEqual({ startDate: '2026-04-03', endDate: '2026-04-10' })
    expect(computeBacktestDatePreset('1M', null, now)).toEqual({ startDate: '2026-03-10', endDate: '2026-04-10' })
    expect(computeBacktestDatePreset('3M', null, now)).toEqual({ startDate: '2026-01-10', endDate: '2026-04-10' })
    expect(computeBacktestDatePreset('1Y', null, now)).toEqual({ startDate: '2025-04-10', endDate: '2026-04-10' })
    expect(computeBacktestDatePreset('All', null, now)).toEqual({ startDate: '', endDate: '' })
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
  it('BacktestRunPanel highlights ambiguous intra-bar count, reconciliation, Plotly equity curve, date range, dataset chips, and progress/error UI', () => {
    const panel = component('BacktestRunPanel')
    expect(panel).toContain('ambiguousBarsCount')
    expect(panel).toContain('reconciliationOk')
    expect(panel).toContain('plotly.js-dist-min')
    expect(panel).toContain('<AppMetricCard')
    expect(panel).toContain('<AppBadge')
    expect(panel).toContain('type="date"')
    expect(panel).toContain('startDate')
    expect(panel).toContain('endDate')
    expect(panel).toContain('applyDataset')
    expect(panel).toContain('applyDatePreset')
    expect(panel).toContain('BACKTEST_DATE_PRESETS')
    expect(panel).toContain('hasUserEdited')
    expect(panel).toContain('candle-dataset-chip')
    expect(panel).toContain('backtest-progress')
    expect(panel).toContain('clampedProgress')
    expect(panel).toContain('selectedRun.errorMessage')
    expect(panel).toContain('strategies.backtest.import_csv_optional')
    expect(panel).toContain('strategies.backtest.import_csv_hint')
    expect(panel).toContain('sync-candles-btn')
    expect(panel).toContain('syncingCandles')
    expect(panel).toContain('candleSyncMessage')
    expect(panel).toContain('candle-sync-status')
    expect(panel).toContain('canSyncCandles')
    expect(panel).toContain("emit('sync-candles'")
    expect(panel).toContain('strategies.backtest.sync_mt5')
    expect(panel).toContain('backtest-sync-sublabel')
    expect(panel).toContain('progressPct <= 30')
    expect(panel).toContain('strategies.backtest.syncing_candles_sublabel')

    const page = read('pages', 'strategies', 'index.vue')
    expect(page).toContain('onBeforeUnmount')
    expect(page).toContain('stopBacktestPolling')
    expect(page).toContain(':syncing-candles="syncingCandles"')
    expect(page).toContain(':candle-sync-message="candleSyncMessage"')
    expect(page).toContain('@sync-candles="onSyncCandles"')
    expect(page).toContain('syncCandlesFromMt5')
    expect(page).toContain('/strategies/builder')
    expect(page).toContain('runId')
  })

  it('Spec 014 builder page and Strategy* components keep hexagonal boundaries, zero eval/random, and sidebar active state', () => {
    const builderPage = read('pages', 'strategies', 'builder.vue')
    expect(builderPage).toContain('useStrategyBuilder')
    expect(builderPage).toContain('<AppErrorBanner')
    expect(builderPage).not.toContain('$fetch')
    expect(builderPage).not.toContain('useApiClient')
    expect(builderPage).not.toContain('eval(')

    const builderComponents = [
      'StrategyBlueprintGallery',
      'StrategyIndicatorList',
      'StrategyRuleGroupEditor',
      'StrategyConditionRow',
      'StrategyRiskAndGuardsPanel',
      'StrategyRulePreviewCard',
      'StrategyVersionHistoryBar',
    ]
    for (const name of builderComponents) {
      const sfc = component(name)
      expect(sfc, name).not.toContain('$fetch')
      expect(sfc, name).not.toContain('useApiClient')
      expect(sfc, name).not.toContain('Math.random')
      expect(sfc, name).not.toContain('eval(')
    }

    const sidebar = read('components', 'Common', 'AppSidebar.vue')
    expect(sidebar).toContain('startsWith')
  })

  it('Spec 010 components keep hexagonal boundaries, v5 lightweight-charts, and zero Math.random', () => {
    const drawer = component('BacktestTradeInspectorDrawer')
    expect(drawer).toContain('addSeries(CandlestickSeries')
    expect(drawer).toContain('createSeriesMarkers(')
    expect(drawer).not.toContain('addCandlestickSeries')
    expect(drawer).not.toContain('.setMarkers(')
    expect(drawer).not.toContain('$fetch')
    expect(drawer).not.toContain('useApiClient')
    expect(drawer).not.toContain('Math.random')

    const panel = component('BacktestRunPanel')
    expect(panel).toContain('<BacktestRiskConfigForm')
    expect(panel).toContain('<BacktestHistoryPanel')
    expect(panel).toContain('<BacktestValidationSummary')
    expect(panel).toContain('<BacktestBenchmarkChart')
    expect(panel).toContain('<BacktestCostSensitivityPanel')
    expect(panel).toContain('<BacktestPeriodStabilityTable')
    expect(panel).toContain('<BacktestTradeInspectorDrawer')
    expect(panel).toContain('<AppPagination')

    const historyPanel = component('BacktestHistoryPanel')
    expect(historyPanel).not.toContain('$fetch')
    expect(historyPanel).not.toContain('useApiClient')
    expect(historyPanel).not.toContain('Math.random')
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
