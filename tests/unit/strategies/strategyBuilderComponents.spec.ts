import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'
import { strategiesMessages } from '~/features/strategies/composables/messages'
import { isHelpTopicId } from '~/features/help/data/glossary'
import * as strategyViewModule from '~/features/strategies/composables/strategyView'
import * as builderAstModule from '~/features/strategies/composables/builderAst'
import { createDefaultExecutionGuards, createDefaultRiskConfig } from '~/features/strategies/composables/strategyView'
import * as strategyTypes from '~/features/strategies/types'
import type {
  PromotionReadiness,
  StarterBlueprint,
  StrategyDefinition,
  StrategyDslValidation,
  StrategyVersion,
} from '~/features/strategies/types'

const root = join(__dirname, '..', '..', '..')
const readComponent = (name: string) =>
  readFileSync(join(root, 'features', 'strategies', 'components', `${name}.vue`), 'utf-8')
const readCommon = (name: string) =>
  readFileSync(join(root, 'components', 'Common', `${name}.vue`), 'utf-8')

const openGlossaryMock = vi.fn()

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

const AppSkeletonStub = {
  props: ['height'],
  template: '<div class="app-skeleton" />',
}

const AppModalStub = {
  props: ['isOpen', 'title', 'description', 'maxWidth', 'closeOnBackdrop'],
  emits: ['close'],
  template: '<div v-if="isOpen" class="app-modal-stub"><h3>{{ title }}</h3><p>{{ description }}</p><slot /><div class="modal-footer"><slot name="footer" /></div></div>',
}

function compileSfc(source: string, id: string, extraComponents: Record<string, unknown> = {}) {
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
        isHelpTopicId,
        useContextualHelp: () => ({
          getTooltipProps: (topicId: string) => ({ title: topicId, body: `Help ${topicId}`, topicId }),
          openGlossary: openGlossaryMock,
        }),
      }
    }
    if (dep === '../composables/strategyView') {
      return strategyViewModule
    }
    if (dep === '../composables/builderAst') {
      return builderAstModule
    }
    if (dep === '../types') {
      return strategyTypes
    }
    if (dep === '../stores/strategies') {
      return {
        isPromotionEligible: (d: { mode: string; paperTradesCount: number; minPaperTrades: number; hasUnresolvedMismatch: boolean }) =>
          d.mode === 'broker_demo' && d.paperTradesCount >= d.minPaperTrades && !d.hasUnresolvedMismatch,
      }
    }
    if (dep === './StrategyConditionRow.vue') return extraComponents.StrategyConditionRow ?? StrategyConditionRow
    if (dep === './StrategyRuleGroupEditor.vue') return extraComponents.StrategyRuleGroupEditor ?? StrategyRuleGroupEditor
    if (dep === './StrategyPresetSelector.vue') return { template: '<div />' }
    if (dep === './StrategyChartVisual.vue') {
      return { props: ['archetype', 'variant', 'outcome'], template: '<div data-testid="strategy-chart-visual" />' }
    }
    if (dep === './StrategyPipelineStepper.vue') return { template: '<div data-testid="strategy-pipeline-stepper" />' }
    if (dep === './DeploymentPositionsTable.vue') return { template: '<div />' }
    if (dep === './DeploymentParityCard.vue') return { template: '<div />' }
    if (dep === './MandateConfirmModal.vue') return { template: '<div />' }
    if (dep === './LivePromotionModal.vue') return { template: '<div />' }
    if (dep === './AppButton.vue') return AppButtonStub
    if (dep === './AppBadge.vue') return AppBadgeStub
    if (dep === './AppTooltip.vue') return { template: '<span />' }
    throw new Error(`Unexpected import in ${id}: ${dep}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

const AppHelpTooltip = compileSfc(readCommon('AppHelpTooltip'), 'AppHelpTooltip')
const StrategyBlueprintGallery = compileSfc(readComponent('StrategyBlueprintGallery'), 'StrategyBlueprintGallery')
const StrategyIndicatorList = compileSfc(readComponent('StrategyIndicatorList'), 'StrategyIndicatorList')
const StrategyConditionRow = compileSfc(readComponent('StrategyConditionRow'), 'StrategyConditionRow')
const StrategyRuleGroupEditor = compileSfc(readComponent('StrategyRuleGroupEditor'), 'StrategyRuleGroupEditor', { StrategyConditionRow })
const StrategyRiskAndGuardsPanel = compileSfc(readComponent('StrategyRiskAndGuardsPanel'), 'StrategyRiskAndGuardsPanel')
const StrategyRulePreviewCard = compileSfc(readComponent('StrategyRulePreviewCard'), 'StrategyRulePreviewCard')
const StrategyVersionHistoryBar = compileSfc(readComponent('StrategyVersionHistoryBar'), 'StrategyVersionHistoryBar')
const StrategyCatalogPanel = compileSfc(readComponent('StrategyCatalogPanel'), 'StrategyCatalogPanel')
const DeploymentPanel = compileSfc(readComponent('DeploymentPanel'), 'DeploymentPanel')

const globalComponents = {
  AppBadge: AppBadgeStub,
  AppButton: AppButtonStub,
  AppInput: AppInputStub,
  AppEmptyState: AppEmptyStateStub,
  AppSkeleton: AppSkeletonStub,
  AppModal: AppModalStub,
  AppHelpTooltip,
  StrategyConditionRow,
  StrategyRuleGroupEditor,
  NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
}

const sampleDef: StrategyDefinition = {
  schemaVersion: 1,
  baseTimeframe: 'M15',
  supportedSymbols: ['EURUSD', 'GBPUSD'],
  indicators: [
    { id: 'ema_20', type: 'EMA', params: { period: 20, source: 'close' } },
    { id: 'atr_14', type: 'ATR', params: { period: 14 } },
  ],
  rules: {
    longEntry: {
      op: 'AND',
      children: [
        {
          op: 'PRICE_RELATION',
          priceField: 'close',
          priceOffset: 0,
          comparator: 'GT',
          target: { kind: 'indicator', indicatorId: 'ema_20', output: 'value', offset: 0 },
        },
      ],
    },
    shortEntry: null,
    longExit: null,
    shortExit: null,
  },
  conflictPolicy: 'skip',
}

describe('Spec 014 Strategy Builder components', () => {
  it('StrategyBlueprintGallery clones directly when clean and confirms when isDirty', async () => {
    const bp: StarterBlueprint = {
      key: 'session_sweep_reversal',
      name: 'London/NY Liquidity Sweep Reversal',
      description: 'Sweep reversal',
      marketRegime: 'session_breakout',
      recommendedSymbols: ['EURUSD', 'XAUUSD'],
      recommendedTimeframe: 'M15',
      rationale: 'Tight stop around Asian range.',
      definition: sampleDef,
      riskConfig: createDefaultRiskConfig({ targetRr: 2.5 }),
      executionGuards: createDefaultExecutionGuards(),
    }

    const cleanWrapper = mount(StrategyBlueprintGallery, {
      props: { blueprints: [bp], isDirty: false },
      global: { components: globalComponents },
    })
    await cleanWrapper.find('[data-testid="clone-blueprint-session_sweep_reversal"]').trigger('click')
    expect(cleanWrapper.emitted('clone')?.[0]).toEqual(['session_sweep_reversal'])

    const dirtyWrapper = mount(StrategyBlueprintGallery, {
      props: { blueprints: [bp], isDirty: true },
      global: { components: globalComponents },
    })
    await dirtyWrapper.find('[data-testid="clone-blueprint-session_sweep_reversal"]').trigger('click')
    expect(dirtyWrapper.emitted('clone')).toBeUndefined()
    expect(dirtyWrapper.find('.app-modal-stub').exists()).toBe(true)
    await dirtyWrapper.find('[data-testid="confirm-clone-btn"]').trigger('click')
    expect(dirtyWrapper.emitted('clone')?.[0]).toEqual(['session_sweep_reversal'])
  })

  it('StrategyIndicatorList enforces SessionRangeBox D1/equal guards, HigherTimeframeEMA guard, and valid helpTopicId fallback', () => {
    const wrapper = mount(StrategyIndicatorList, {
      props: {
        baseTimeframe: 'D1',
        catalogIndicators: [
          {
            type: 'SessionRangeBox',
            label: 'Session Box',
            helpTopicId: 'unknown.dotted.topic',
            paramsSchema: {},
            outputs: ['high', 'low', 'midpoint', 'is_ready'],
            warmupFormulaDesc: 'max(24, ceil(48h / tf_hours))',
          },
        ],
        indicators: [
          { id: 'box', type: 'SessionRangeBox', params: { sessionStartUtc: 7, sessionEndUtc: 7 } },
          { id: 'htf', type: 'HigherTimeframeEMA', params: { htf: 'H4', period: 50, source: 'close' } },
        ],
      },
      global: { components: globalComponents },
    })
    expect(wrapper.text()).toContain('SessionRangeBox is not allowed on D1 base timeframe')
    expect(wrapper.text()).toContain('Session start and end UTC hours must differ')
    expect(wrapper.text()).toContain('Higher timeframe must be strictly greater than base timeframe')
    const tooltips = wrapper.findAllComponents(AppHelpTooltip)
    expect(tooltips.some((c) => c.props('topicId') === 'session_range_box')).toBe(true)
    expect(tooltips.some((c) => c.props('topicId') === 'unknown.dotted.topic')).toBe(false)
  })

  it('StrategyRuleGroupEditor renders recursive blocks, depth/node budgets, and inline path error highlights', () => {
    const wrapper = mount(StrategyRuleGroupEditor, {
      props: {
        node: sampleDef.rules.longEntry,
        path: 'rules.long_entry',
        title: 'Long Entry',
        indicators: sampleDef.indicators,
        depth: 1,
        maxDepth: 6,
        totalNodes: 2,
        maxNodes: 64,
        errorsByPath: {
          'rules.long_entry.children[0].target.indicator_id': [
            { path: 'rules.long_entry.children[0].target.indicator_id', code: 'UNKNOWN', message: 'Missing indicator' },
          ],
        },
      },
      global: { components: globalComponents },
    })
    expect(wrapper.text()).toContain('Long Entry')
    expect(wrapper.text()).toContain('2 / 64')
    expect(wrapper.text()).toContain('Missing indicator')
  })

  it('StrategyRiskAndGuardsPanel shows skip conflict policy and > 0.15 spread warning', () => {
    const wrapper = mount(StrategyRiskAndGuardsPanel, {
      props: {
        riskConfig: createDefaultRiskConfig(),
        executionGuards: { ...createDefaultExecutionGuards(), maxSpreadToSlRatio: 0.2 },
        conflictPolicy: 'skip',
      },
      global: { components: globalComponents },
    })
    expect(wrapper.text()).toContain('skip')
    expect(wrapper.find('[data-testid="builder-spread-ratio-warning"]').exists()).toBe(true)
  })

  it('StrategyRulePreviewCard displays warmupBars, ruleSummary, and 2-click quick-launch Backtester modal', async () => {
    const validation: StrategyDslValidation = {
      valid: true,
      warmupBars: 160,
      definitionSha256: 'abc1234567',
      nodeCount: 4,
      astDepth: 2,
      warnings: ['Spread > 0.15'],
      errors: [],
      ruleSummaryEn: 'Long when close > ema_20',
      ruleSummaryEs: 'Compra cuando cierre > ema_20',
    }
    const wrapper = mount(StrategyRulePreviewCard, {
      props: {
        validation,
        validating: false,
        saving: false,
        launchingBacktest: false,
        isDirty: true,
        nextVersionNumber: 2,
        warmupBars: 160,
        nodeCount: 4,
        astDepth: 2,
        maxNodes: 64,
        maxDepth: 6,
        supportedSymbols: ['XAUUSD', 'EURUSD'],
        baseTimeframe: 'M15',
        hasValidRules: true,
      },
      global: { components: globalComponents },
    })

    expect(wrapper.text()).toContain('160')
    expect(wrapper.text()).toContain('Long when close > ema_20')

    await wrapper.find('[data-testid="builder-test-backtester-btn"]').trigger('click')
    expect(wrapper.find('.app-modal-stub').exists()).toBe(true)
    await wrapper.find('[data-testid="quick-launch-confirm-btn"]').trigger('click')
    expect(wrapper.emitted('launch-backtest')?.[0]?.[0]).toMatchObject({
      symbol: 'XAUUSD',
      timeframe: 'M15',
    })
  })

  it('StrategyVersionHistoryBar opens Promotion Readiness modal with 5 checks', async () => {
    const versions: StrategyVersion[] = [
      {
        id: 'v1',
        strategyId: 's1',
        versionNumber: 1,
        templateKey: null,
        params: {},
        causalityMode: 'closed_bar',
        notes: null,
        definitionSha256: '1234567890abcdef',
        warmupBars: 40,
        createdAt: '2026-12-18T00:00:00Z',
      },
    ]
    const readiness: PromotionReadiness = {
      strategyId: 's1',
      versionId: 'v1',
      definitionSha256: '1234567890abcdef',
      matchedRunId: 'run-1',
      paperReady: false,
      liveReady: false,
      checks: [
        { key: 'data_integrity_passed', label: 'Data Integrity', passed: true, detail: 'OK' },
        { key: 'cost_sensitivity_1_5x_tested', label: 'Cost >= 1.5x', passed: false, detail: 'Missing' },
      ],
      blockingReasons: ['Missing 1.5x cost sweep'],
    }
    const wrapper = mount(StrategyVersionHistoryBar, {
      props: {
        strategyId: 's1',
        strategyName: 'My Custom Bot',
        selectedVersionId: 'v1',
        versions,
        isDirty: false,
        promotionReadiness: readiness,
        checkingPromotion: false,
        activeSha256: '1234567890abcdef',
      },
      global: { components: globalComponents },
    })

    expect(wrapper.text()).toContain('1234567890')
    await wrapper.find('[data-testid="open-promotion-readiness-btn"]').trigger('click')
    expect(wrapper.find('.app-modal-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Missing 1.5x cost sweep')
  })

  it('StrategyCatalogPanel highlights custom_dsl strategies and links to builder; DeploymentPanel blocks custom_dsl Start Paper until paperReady', () => {
    const catWrapper = mount(StrategyCatalogPanel, {
      props: {
        catalog: [],
        strategies: [
          {
            id: 's-dsl',
            name: 'Asian Sweep',
            kind: 'custom_dsl',
            templateKey: null,
            blueprintKey: 'session_sweep_reversal',
            description: null,
            activeVersion: 2,
            activeVersionId: 'v2',
            createdAt: 'c',
            updatedAt: 'u',
          },
        ],
        loadingWorkspace: false,
        runningAction: false,
      },
      global: { components: globalComponents },
    })
    expect(catWrapper.text()).toContain('Custom DSL')
    expect(catWrapper.text()).toContain('Open in Builder')
    expect(catWrapper.text()).toContain('New Custom Strategy')

    const depWrapper = mount(DeploymentPanel, {
      props: {
        strategies: [],
        deployments: [
          {
            id: 'd-dsl',
            name: 'DSL Bot',
            strategyId: 's-dsl',
            strategyVersionId: 'v2',
            strategyKind: 'custom_dsl',
            templateKey: null,
            symbol: 'EURUSD',
            timeframe: 'M15',
            accountRef: '123@Demo',
            mode: 'paper',
            status: 'created',
            minPaperTrades: 10,
            paperTradesCount: 0,
            dailyRealizedLossUsd: 0,
            openPositions: [],
            pendingCommands: [],
            activeMandateId: null,
            hasUnresolvedMismatch: false,
            lastBarTime: null,
            lastError: null,
            createdAt: null,
            updatedAt: null,
          },
        ],
        selectedEvents: [],
        chainValid: true,
        lastMismatches: [],
        capabilities: null,
        dataQuality: { isStale: false, ageSeconds: 0, reason: '' },
        runningAction: false,
        promotionReadinessByVersion: {
          v2: {
            strategyId: 's-dsl',
            versionId: 'v2',
            definitionSha256: 'abc',
            matchedRunId: null,
            paperReady: false,
            liveReady: false,
            checks: [],
            blockingReasons: ['Run IS/OOS backtest first'],
          },
        },
      },
      global: { components: globalComponents },
    })
    const startPaperBtn = depWrapper.find('[data-testid="start-paper-d-dsl"]')
    expect((startPaperBtn.element as HTMLButtonElement).disabled).toBe(true)
    expect(depWrapper.text()).toContain('Run IS/OOS backtest first')
  })

  it('StrategyIndicatorList renders v2 SMC indicators (SwingPivotStructure, FairValueGap, SessionVWAP, AtrPercentileRegime) and enforces SessionVWAP D1 guard', () => {
    const wrapper = mount(StrategyIndicatorList, {
      props: {
        baseTimeframe: 'D1',
        indicators: [
          { id: 'swing', type: 'SwingPivotStructure', params: { leftBars: 5, rightLag: 3 } },
          { id: 'fvg', type: 'FairValueGap', params: { minBodyAtr: 0.75, maxAgeBars: 30, atrPeriod: 14 } },
          { id: 'vwap', type: 'SessionVWAP', params: { sessionStartUtc: 0 } },
          { id: 'vol_regime', type: 'AtrPercentileRegime', params: { atrPeriod: 14, rankWindow: 100 } },
        ],
      },
      global: { components: globalComponents },
    })

    expect(wrapper.text()).toContain('SwingPivotStructure')
    expect(wrapper.text()).toContain('FairValueGap')
    expect(wrapper.text()).toContain('SessionVWAP')
    expect(wrapper.text()).toContain('AtrPercentileRegime')
    expect(wrapper.text()).toContain('Left Bars (3..20)')
    expect(wrapper.text()).toContain('Min Body ATR (0.2..3.0)')
    expect(wrapper.text()).toContain('Rank Window (20..500)')
    expect(wrapper.text()).toContain('SessionVWAP is not allowed on D1 base timeframe')

    const tooltips = wrapper.findAllComponents(AppHelpTooltip)
    const topicIds = tooltips.map((c) => c.props('topicId'))
    expect(topicIds).toContain('swing_pivot_structure')
    expect(topicIds).toContain('fair_value_gap')
    expect(topicIds).toContain('session_vwap')
    expect(topicIds).toContain('atr_percentile_regime')
  })

  it('StrategyVersionHistoryBar handles Export JSON, Copy JSON feedback, Import JSON modal, and StrategyCatalogPanel emits export-strategy', async () => {
    const barWrapper = mount(StrategyVersionHistoryBar, {
      props: {
        strategyId: 's1',
        strategyName: 'SMC Bot',
        selectedVersionId: 'v1',
        versions: [],
        isDirty: false,
        promotionReadiness: null,
        checkingPromotion: false,
        copied: false,
      },
      global: { components: globalComponents },
    })

    await barWrapper.find('[data-testid="builder-export-json-btn"]').trigger('click')
    expect(barWrapper.emitted('export-json')).toHaveLength(1)

    await barWrapper.find('[data-testid="builder-copy-json-btn"]').trigger('click')
    expect(barWrapper.emitted('copy-json')).toHaveLength(1)

    await barWrapper.setProps({ copied: true })
    expect(barWrapper.find('[data-testid="builder-copy-json-btn"]').text()).toContain('Copied')

    await barWrapper.find('[data-testid="builder-import-json-btn"]').trigger('click')
    expect(barWrapper.find('[data-testid="builder-import-file-input"]').exists()).toBe(true)
    const textarea = barWrapper.find('[data-testid="builder-import-textarea"]')
    await textarea.setValue('{"definition":{"base_timeframe":"M15","indicators":[],"rules":{"long_entry":null,"short_entry":null}}}')
    await barWrapper.find('[data-testid="builder-import-apply-btn"]').trigger('click')
    expect(barWrapper.emitted('import-json')?.[0]?.[0]).toContain('"base_timeframe":"M15"')

    const catWrapper = mount(StrategyCatalogPanel, {
      props: {
        catalog: [],
        strategies: [
          {
            id: 's-42',
            name: 'Exportable Bot',
            kind: 'custom_dsl',
            templateKey: null,
            blueprintKey: 'smc_fvg_pullback',
            description: null,
            activeVersion: 1,
            activeVersionId: 'v-42',
            createdAt: 'c',
            updatedAt: 'u',
          },
        ],
        loadingWorkspace: false,
        runningAction: false,
      },
      global: { components: globalComponents },
    })

    await catWrapper.find('[data-testid="export-strategy-s-42"]').trigger('click')
    expect(catWrapper.emitted('export-strategy')?.[0]).toEqual(['s-42'])
  })
})
