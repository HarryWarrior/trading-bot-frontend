import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildPortableStrategyExportPayload,
  parseImportedStrategyConfigJson,
  strategyBuilderApi,
  toBuilderCatalog,
  toConditionNode,
  toConditionNodeDto,
  toDslValidation,
  toIndicatorSpec,
  toIndicatorSpecDto,
  toOperand,
  toOperandDto,
  toPromotionReadiness,
  toStrategyConfigExport,
  toStrategyDefinition,
  toStrategyDefinitionDto,
} from '~/features/strategies/api/strategyBuilderApi'
import { toStrategy, toStrategyVersion } from '~/features/strategies/api/strategiesApi'
import type { ConditionNodeDto, IndicatorSpecDto, StrategyDefinitionDto } from '~/features/strategies/api/dslMappers'

const fetchMock = vi.fn()
const ok = (data: unknown) => ({ success: true, data, message: 'ok', meta: { timestamp: 't', version: 'v1' } })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('$fetch', fetchMock)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBaseUrl: '', apiVersion: 'v1' } }))
})

describe('strategyBuilderApi mappers and HTTP calls', () => {
  it('round-trips recursive ConditionNode, Operand with atrAdjustment, and IndicatorSpec between snake_case and camelCase', () => {
    const indDto = {
      id: 'htf_ema_50',
      type: 'HigherTimeframeEMA',
      params: { htf: 'H4', period: 50, source: 'close' },
    }
    const ind = toIndicatorSpec(indDto)
    expect(ind).toEqual({
      id: 'htf_ema_50',
      type: 'HigherTimeframeEMA',
      params: { htf: 'H4', period: 50, source: 'close' },
    })
    expect(toIndicatorSpecDto(ind)).toEqual(indDto)

    const sessionDto = {
      id: 'asian_box',
      type: 'SessionRangeBox',
      params: { session_start_utc: 0, session_end_utc: 7 },
    }
    const session = toIndicatorSpec(sessionDto)
    expect(session).toEqual({
      id: 'asian_box',
      type: 'SessionRangeBox',
      params: { sessionStartUtc: 0, sessionEndUtc: 7 },
    })
    expect(toIndicatorSpecDto(session)).toEqual(sessionDto)

    const astDto: ConditionNodeDto = {
      op: 'AND',
      children: [
        {
          op: 'IN_SESSION_UTC',
          start_hour_utc: 7,
          end_hour_utc: 16,
        },
        {
          op: 'NOT',
          child: {
            op: 'LT',
            left: {
              kind: 'indicator',
              indicator_id: 'rsi_14',
              output: 'value',
              offset: 1,
              atr_adjustment: { atr_indicator_id: 'atr_14', multiplier: -0.5 },
            },
            right: { kind: 'constant', value: '45' },
          },
        },
        {
          op: 'PRICE_RELATION',
          price_field: 'close',
          price_offset: 0,
          comparator: 'GT',
          target: { kind: 'indicator', indicator_id: 'htf_ema_50', output: 'value', offset: 0 },
        },
        {
          op: 'BETWEEN',
          target: { kind: 'price', field: 'close', offset: 0 },
          min: { kind: 'indicator', indicator_id: 'asian_box', output: 'low', offset: 0 },
          max: { kind: 'indicator', indicator_id: 'asian_box', output: 'high', offset: 0 },
        },
      ],
    }

    const mapped = toConditionNode(astDto)
    expect(mapped.op).toBe('AND')
    if (mapped.op === 'AND') {
      expect(mapped.children[0]).toEqual({ op: 'IN_SESSION_UTC', startHourUtc: 7, endHourUtc: 16 })
      const notNode = mapped.children[1]
      expect(notNode.op).toBe('NOT')
      if (notNode.op === 'NOT' && notNode.child.op === 'LT') {
        expect(notNode.child.left).toEqual({
          kind: 'indicator',
          indicatorId: 'rsi_14',
          output: 'value',
          offset: 1,
          atrAdjustment: { atrIndicatorId: 'atr_14', multiplier: -0.5 },
        })
        expect(notNode.child.right).toEqual({ kind: 'constant', value: 45, atrAdjustment: null })
      }
      expect(mapped.children[2]).toEqual({
        op: 'PRICE_RELATION',
        priceField: 'close',
        priceOffset: 0,
        comparator: 'GT',
        target: {
          kind: 'indicator',
          indicatorId: 'htf_ema_50',
          output: 'value',
          offset: 0,
          atrAdjustment: null,
        },
      })
    }

    const backToDto = toConditionNodeDto(mapped)
    expect(backToDto).toMatchObject({
      op: 'AND',
      children: [
        { op: 'IN_SESSION_UTC', start_hour_utc: 7, end_hour_utc: 16 },
        {
          op: 'NOT',
          child: {
            op: 'LT',
            left: {
              kind: 'indicator',
              indicator_id: 'rsi_14',
              output: 'value',
              offset: 1,
              atr_adjustment: { atr_indicator_id: 'atr_14', multiplier: -0.5 },
            },
            right: { kind: 'constant', value: 45 },
          },
        },
        {
          op: 'PRICE_RELATION',
          price_field: 'close',
          price_offset: 0,
          comparator: 'GT',
          target: { kind: 'indicator', indicator_id: 'htf_ema_50', output: 'value', offset: 0 },
        },
        {
          op: 'BETWEEN',
          target: { kind: 'price', field: 'close', offset: 0 },
          min: { kind: 'indicator', indicator_id: 'asian_box', output: 'low', offset: 0 },
          max: { kind: 'indicator', indicator_id: 'asian_box', output: 'high', offset: 0 },
        },
      ],
    })

    const priceOp = toOperand({ kind: 'price', field: 'high', offset: 2 })
    expect(priceOp).toEqual({ kind: 'price', field: 'high', offset: 2, atrAdjustment: null })
    expect(toOperandDto(priceOp)).toEqual({ kind: 'price', field: 'high', offset: 2 })
  })

  it('maps builder catalog, blueprints, validation response, and promotion readiness', async () => {
    const catalogDto = {
      indicators: [
        {
          type: 'EMA',
          label: 'Exponential Moving Average',
          help_topic_id: 'fast_period',
          params_schema: {
            period: { type: 'int', min: 2, max: 500, default: 20 },
            source: { type: 'enum', values: ['open', 'high', 'low', 'close'], default: 'close' },
          },
          outputs: ['value'],
          warmup_formula_desc: 'period * 2',
        },
      ],
      operators: [
        {
          op: 'CROSSES_ABOVE',
          label: 'Crosses Above',
          category: 'temporal',
          help_topic_id: 'crosses_above',
          arity: '2 operands (series + target)',
        },
      ],
      timeframes: ['M5', 'M15', 'M30', 'H1', 'H4', 'D1'],
      limits: {
        max_indicators: 12,
        max_ast_depth: 6,
        max_ast_nodes: 64,
        max_lookback_offset: 50,
      },
      blueprints: [
        {
          key: 'ema_pullback_rsi',
          name: 'EMA Trend Pullback + RSI Recovery',
          description: 'Pullback entry in macro trend',
          market_regime: 'trend',
          recommended_symbols: ['EURUSD', 'GBPUSD'],
          recommended_timeframe: 'M15',
          rationale: 'Controls spread-to-SL ratio with 2.2R payoff.',
          definition: {
            schema_version: 1,
            base_timeframe: 'M15',
            supported_symbols: ['EURUSD', 'GBPUSD'],
            indicators: [{ id: 'ema_20', type: 'EMA', params: { period: 20, source: 'close' } }],
            rules: {
              long_entry: {
                op: 'AND',
                children: [
                  {
                    op: 'PRICE_RELATION',
                    price_field: 'close',
                    price_offset: 0,
                    comparator: 'GT',
                    target: { kind: 'indicator', indicator_id: 'ema_20', output: 'value', offset: 0 },
                  },
                ],
              },
              short_entry: null,
              long_exit: null,
              short_exit: null,
            },
            conflict_policy: 'skip',
          } satisfies StrategyDefinitionDto,
          risk_config: {
            sl_mode: 'atr_multiple',
            sl_atr_mult: 1.5,
            sl_pips: null,
            tp_mode: 'rr_multiple',
            target_rr: 2.2,
            tp_atr_mult: null,
            tp_pips: null,
            sizing_mode: 'risk_pct_equity',
            fixed_lots: null,
            risk_pct: 1,
            risk_usd: null,
            be_trigger_r: 1,
            be_offset_pips: 0,
            trail_mode: 'none',
            trail_atr_mult: null,
            trail_r_mult: null,
          },
          execution_guards: {
            session_start_utc: 7,
            session_end_utc: 20,
            max_spread_pips: null,
            max_spread_to_sl_ratio: 0.15,
          },
        },
      ],
    }

    const mappedCatalog = toBuilderCatalog(catalogDto)
    expect(mappedCatalog.indicators[0].paramsSchema.source.options).toEqual(['open', 'high', 'low', 'close'])
    expect(mappedCatalog.operators[0].arity).toBe('2 operands (series + target)')
    expect(mappedCatalog.limits).toEqual({
      maxIndicators: 12,
      maxAstDepth: 6,
      maxAstNodes: 64,
      maxLookbackOffset: 50,
    })
    expect(mappedCatalog.blueprints[0]).toMatchObject({
      key: 'ema_pullback_rsi',
      marketRegime: 'trend',
      recommendedSymbols: ['EURUSD', 'GBPUSD'],
      recommendedTimeframe: 'M15',
    })

    fetchMock.mockResolvedValueOnce(ok(catalogDto))
    const fetchedCatalog = await strategyBuilderApi.getBuilderCatalog()
    expect(fetchMock.mock.calls[0][0]).toBe('/strategies/builder/catalog')
    expect(fetchedCatalog.blueprints).toHaveLength(1)

    const validationDto = {
      valid: false,
      warmup_bars: 40,
      definition_sha256: null,
      node_count: 5,
      ast_depth: 3,
      warnings: ['Missing short_entry'],
      errors: [{ path: 'rules.long_entry.children[0].left.indicator_id', code: 'UNKNOWN_INDICATOR', message: 'Unknown indicator' }],
      rule_summary_en: 'Long when close > ema_20',
      rule_summary_es: 'Compra cuando cierre > ema_20',
    }
    expect(toDslValidation(validationDto)).toEqual({
      valid: false,
      warmupBars: 40,
      definitionSha256: null,
      nodeCount: 5,
      astDepth: 3,
      warnings: ['Missing short_entry'],
      errors: [{ path: 'rules.long_entry.children[0].left.indicator_id', code: 'UNKNOWN_INDICATOR', message: 'Unknown indicator' }],
      ruleSummaryEn: 'Long when close > ema_20',
      ruleSummaryEs: 'Compra cuando cierre > ema_20',
    })

    fetchMock.mockResolvedValueOnce(ok(validationDto))
    const def = toStrategyDefinition(catalogDto.blueprints[0].definition)
    const valRes = await strategyBuilderApi.validateStrategyDsl({ definition: def })
    expect(fetchMock.mock.calls[1][0]).toBe('/strategies/builder/validate')
    expect(fetchMock.mock.calls[1][1].body.definition).toEqual(toStrategyDefinitionDto(def))
    expect(valRes.ruleSummaryEs).toBe('Compra cuando cierre > ema_20')

    const readinessDto = {
      strategy_id: 's-dsl',
      version_id: 'v1',
      definition_sha256: 'abc123',
      matched_run_id: 'r1',
      paper_ready: false,
      live_ready: false,
      checks: [
        { key: 'data_integrity_passed', label: 'Data Integrity Passed', passed: true, detail: 'Passed' },
        { key: 'cost_sensitivity_1_5x_tested', label: 'Cost Sensitivity >= 1.5x', passed: false, detail: 'Missing 1.5x point' },
      ],
      blocking_reasons: ['Missing 1.5x friction test'],
    }
    expect(toPromotionReadiness(readinessDto)).toMatchObject({
      strategyId: 's-dsl',
      versionId: 'v1',
      paperReady: false,
      blockingReasons: ['Missing 1.5x friction test'],
    })

    fetchMock.mockResolvedValueOnce(ok(readinessDto))
    const readiness = await strategyBuilderApi.checkVersionPromotionReadiness('s-dsl', 'v1', 'r1')
    expect(fetchMock.mock.calls[2][0]).toBe('/strategies/s-dsl/versions/v1/promotion-readiness')
    expect(fetchMock.mock.calls[2][1].body).toEqual({ run_id: 'r1' })
    expect(readiness.checks).toHaveLength(2)
  })

  it('creates custom_dsl strategy and version, and maps backward-compatible UserStrategy / StrategyVersion', async () => {
    const defDto: StrategyDefinitionDto = {
      schema_version: 1,
      base_timeframe: 'M15',
      supported_symbols: ['EURUSD'],
      indicators: [{ id: 'ema_20', type: 'EMA', params: { period: 20, source: 'close' } }],
      rules: {
        long_entry: {
          op: 'PRICE_RELATION',
          price_field: 'close',
          price_offset: 0,
          comparator: 'GT',
          target: { kind: 'indicator', indicator_id: 'ema_20', output: 'value', offset: 0 },
        },
        short_entry: null,
        long_exit: null,
        short_exit: null,
      },
      conflict_policy: 'skip',
    }
    const stratDto = {
      id: 's-custom',
      name: 'My Custom DSL',
      kind: 'custom_dsl',
      template_key: null,
      blueprint_key: 'ema_pullback_rsi',
      description: 'Custom rules',
      active_version: 1,
      active_version_id: 'v1',
      created_at: '2026-12-18T00:00:00Z',
      updated_at: '2026-12-18T00:00:00Z',
    }
    const verDto = {
      id: 'v1',
      strategy_id: 's-custom',
      version_number: 1,
      template_key: null,
      params: {},
      causality_mode: 'closed_bar',
      definition: defDto,
      definition_sha256: 'deadbeef1234',
      warmup_bars: 40,
      last_rigor_run_id: null,
      notes: 'Initial DSL',
      created_at: '2026-12-18T00:00:00Z',
    }

    expect(toStrategy(stratDto)).toMatchObject({
      id: 's-custom',
      kind: 'custom_dsl',
      templateKey: null,
      blueprintKey: 'ema_pullback_rsi',
      activeVersionId: 'v1',
    })
    expect(toStrategyVersion(verDto)).toMatchObject({
      id: 'v1',
      templateKey: null,
      definitionSha256: 'deadbeef1234',
      warmupBars: 40,
    })

    fetchMock.mockResolvedValueOnce(ok({ strategy: stratDto, version: verDto }))
    const created = await strategyBuilderApi.createCustomStrategy({
      name: 'My Custom DSL',
      blueprintKey: 'ema_pullback_rsi',
      definition: toStrategyDefinition(defDto),
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/strategies')
    expect(fetchMock.mock.calls[0][1].body).toMatchObject({
      name: 'My Custom DSL',
      kind: 'custom_dsl',
      template_key: null,
      blueprint_key: 'ema_pullback_rsi',
    })
    expect(created.strategy.kind).toBe('custom_dsl')
    expect(created.version.warmupBars).toBe(40)

    fetchMock.mockResolvedValueOnce(ok({ version: { ...verDto, id: 'v2', version_number: 2 } }))
    const v2 = await strategyBuilderApi.createCustomStrategyVersion('s-custom', {
      definition: toStrategyDefinition(defDto),
      notes: 'v2 tweak',
    })
    expect(fetchMock.mock.calls[1][0]).toBe('/strategies/s-custom/versions')
    expect(v2.versionNumber).toBe(2)
  })

  it('round-trips v2 SMC indicators (SwingPivotStructure, FairValueGap, SessionVWAP, AtrPercentileRegime) and strategy export/import JSON', async () => {
    const smcDtos: IndicatorSpecDto[] = [
      { id: 'swing', type: 'SwingPivotStructure', params: { left_bars: 5, right_lag: 3 } },
      { id: 'fvg', type: 'FairValueGap', params: { min_body_atr: 0.75, max_age_bars: 30, atr_period: 14 } },
      { id: 'vwap', type: 'SessionVWAP', params: { session_start_utc: 0 } },
      { id: 'vol_regime', type: 'AtrPercentileRegime', params: { atr_period: 14, rank_window: 100 } },
    ]
    const smcSpecs = smcDtos.map(toIndicatorSpec)
    expect(smcSpecs).toEqual([
      { id: 'swing', type: 'SwingPivotStructure', params: { leftBars: 5, rightLag: 3 } },
      { id: 'fvg', type: 'FairValueGap', params: { minBodyAtr: 0.75, maxAgeBars: 30, atrPeriod: 14 } },
      { id: 'vwap', type: 'SessionVWAP', params: { sessionStartUtc: 0 } },
      { id: 'vol_regime', type: 'AtrPercentileRegime', params: { atrPeriod: 14, rankWindow: 100 } },
    ])
    expect(smcSpecs.map(toIndicatorSpecDto)).toEqual(smcDtos)

    const exportDto = {
      export_schema_version: 1,
      exported_at: '2026-12-18T10:00:00Z',
      strategy: {
        id: 's-smc',
        name: 'SMC FVG Strategy',
        description: 'Causal FVG + Swing',
        kind: 'custom_dsl',
        template_key: null,
        blueprint_key: 'smc_fvg_pullback',
      },
      version: {
        id: 'v-3',
        version_number: 3,
        causality_mode: 'closed_bar',
        notes: 'v3 export',
        params: {},
        definition: {
          schema_version: 1,
          base_timeframe: 'M15',
          supported_symbols: ['EURUSD'],
          indicators: smcDtos,
          rules: {
            long_entry: {
              op: 'GT',
              left: { kind: 'indicator', indicator_id: 'swing', output: 'bos_confirmed', offset: 0 },
              right: { kind: 'constant', value: 0 },
            },
            short_entry: null,
            long_exit: null,
            short_exit: null,
          },
          conflict_policy: 'skip',
        } satisfies StrategyDefinitionDto,
        definition_sha256: 'sha256export',
        warmup_bars: 114,
        risk_config: {
          sl_mode: 'atr_multiple',
          sl_atr_mult: 1.5,
          sl_pips: null,
          tp_mode: 'rr_multiple',
          target_rr: 2.5,
          tp_atr_mult: null,
          tp_pips: null,
          sizing_mode: 'risk_pct_equity',
          fixed_lots: null,
          risk_pct: 1,
          risk_usd: null,
          be_trigger_r: 1,
          be_offset_pips: 0,
          trail_mode: 'none',
          trail_atr_mult: null,
          trail_r_mult: null,
        },
        execution_guards: {
          session_start_utc: 7,
          session_end_utc: 18,
          max_spread_pips: 2,
          max_spread_to_sl_ratio: 0.15,
        },
      },
      rule_summary_en: 'Long when swing.bos_confirmed > 0',
      rule_summary_es: 'Compra cuando swing.bos_confirmed > 0',
    }

    const mappedExport = toStrategyConfigExport(exportDto)
    expect(mappedExport.exportSchemaVersion).toBe(1)
    expect(mappedExport.strategy.blueprintKey).toBe('smc_fvg_pullback')
    expect(mappedExport.version.warmupBars).toBe(114)
    expect(mappedExport.version.definition?.indicators).toHaveLength(4)

    fetchMock.mockResolvedValueOnce(ok(exportDto))
    const fetchedExport = await strategyBuilderApi.exportStrategyVersion('s-smc', 'v-3')
    expect(fetchMock.mock.calls[0][0]).toBe('/strategies/s-smc/versions/v-3/export')
    expect(fetchedExport).toEqual(mappedExport)

    // Portable unsaved payload produces canonical snake_case JSON
    const portable = buildPortableStrategyExportPayload({
      name: 'Unsaved SMC',
      blueprintKey: null,
      definition: mappedExport.version.definition,
      riskConfig: mappedExport.version.riskConfig,
      executionGuards: mappedExport.version.executionGuards,
    })
    expect(portable.export_schema_version).toBe(1)
    expect(portable.strategy.id).toBe('draft')
    expect(portable.version.definition?.indicators[0].params).toEqual({ left_bars: 5, right_lag: 3 })

    // parseImportedStrategyConfigJson accepts full export bundle
    const fromBundle = parseImportedStrategyConfigJson(JSON.stringify(exportDto))
    expect(fromBundle.name).toBe('SMC FVG Strategy')
    expect(fromBundle.blueprintKey).toBe('smc_fvg_pullback')
    expect(fromBundle.definition.indicators[1].params).toEqual({ minBodyAtr: 0.75, maxAgeBars: 30, atrPeriod: 14 })
    expect(fromBundle.riskConfig?.targetRr).toBe(2.5)
    expect(fromBundle.executionGuards?.sessionStartUtc).toBe(7)

    // parseImportedStrategyConfigJson accepts standalone research JSON { definition, risk_config, execution_guards }
    const fromStandalone = parseImportedStrategyConfigJson(
      JSON.stringify({
        definition: exportDto.version.definition,
        risk_config: exportDto.version.risk_config,
      }),
    )
    expect(fromStandalone.definition.baseTimeframe).toBe('M15')
    expect(fromStandalone.riskConfig?.slAtrMult).toBe(1.5)
    expect(fromStandalone.executionGuards).toBeNull()

    // parseImportedStrategyConfigJson accepts bare StrategyDefinition
    const fromBare = parseImportedStrategyConfigJson(JSON.stringify(exportDto.version.definition))
    expect(fromBare.definition.indicators).toHaveLength(4)
    expect(fromBare.riskConfig).toBeNull()

    // Throws descriptive errors on invalid JSON or missing definition
    expect(() => parseImportedStrategyConfigJson('{bad json')).toThrow(/Invalid JSON/i)
    expect(() => parseImportedStrategyConfigJson(JSON.stringify({ foo: 'bar' }))).toThrow(/definition/i)
    expect(() =>
      parseImportedStrategyConfigJson(
        JSON.stringify({
          base_timeframe: 'M15',
          indicators: [{ id: 'x', type: 'UnknownIndicator', params: {} }],
          rules: { long_entry: null, short_entry: null },
        }),
      ),
    ).toThrow(/Unsupported indicator type/i)
  })
})
