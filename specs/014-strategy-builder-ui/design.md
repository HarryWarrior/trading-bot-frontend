# 014 — Custom Strategy Builder UI (frontend design)

- **Status:** done
- **Date:** 2026-12-18
- **Backend (source of truth):** `Trading-bot-backend/specs/014-strategy-builder/design.md`
- **Depends on:** [003](../003-strategies-ui/design.md) (`strategies` lifecycle), [010](../010-backtest-inspector-ui/design.md) (`RiskConfig`, `ExecutionGuards`, `BenchmarkSuite`, `PeriodStabilityReport`, `BacktestTradeInspectorDrawer`), [011](../011-contextual-help-ui/design.md) (`AppHelpTooltip` & glossary), [009](../009-observability-ui/design.md) (`AppErrorBanner` with `requestId`)

## 1. Intent

Give traders a clean, safe, no-code **Custom Strategy Builder** inside `/strategies/builder` so they can move beyond fixed parameter templates—either cloning one of the **5 Phase 1 Starter Blueprints** (`ema_pullback_rsi`, `donchian_atr_breakout`, `bb_adx_mean_reversion`, `mtf_ema_bias_entry`, `session_sweep_reversal`) or composing their own causal entry/exit rules with indicators, multi-timeframe alignments, and Spec `010` risk/spread guards—and immediately test them in the `010` Backtester and save immutable versions (`v1`, `v2`, ...).

## 2. Goals, non-goals, anti-goals

**Goals**
- **Dedicated Builder Route (`/strategies/builder`):** accessible from `/strategies` via `"New Custom Strategy"` and `"Edit in Builder"` on any `custom_dsl` strategy version (supports `?strategyId=...&versionId=...` and `?blueprint=...`).
- **5 Starter Blueprints Gallery:** clone-and-customize cards for `ema_pullback_rsi` (Trend Pullback), `donchian_atr_breakout` (Breakout), `bb_adx_mean_reversion` (Range Reversion), `mtf_ema_bias_entry` (MTF Trend), and `session_sweep_reversal` (Session Liquidity Sweep) showing market regime `AppBadge`, recommended pairs/timeframes, rationale, and default `RiskConfig`.
- **Condition Block Builder (Structured Rule Cards):**
  - Clean, accessible, keyboard-navigable nested `IF ALL (AND)` / `IF ANY (OR)` / `NOT` rule cards with typed dropdowns (`Price`, `Indicator Output`, `Operator`, `Constant`, `Lookback Offset [0..50]`, optional `ATR Offset`) for `Long Entry`, `Short Entry`, and optional `Long Exit` / `Short Exit`.
  - No fragile drag-and-drop node-graph canvas required in v1; explicit up/down reorder, add-condition, add-group, and remove controls with depth/node limit counters (`max 6 depth`, `max 64 nodes`).
- **Indicators & Spec `010` Risk/Guards Configuration:**
  - Add/configure bounded indicators (`EMA`, `SMA`, `RSI`, `ATR`, `ADX`, `BollingerBands`, `DonchianChannel`, `MACD`, `SessionRangeBox`, `HigherTimeframeEMA`) with per-indicator warmup contribution.
  - Reuse/embed Spec `010` `RiskConfig` (`sl_mode`, `tp_mode`, `sizing_mode`, `be_trigger_r`, `trail_mode`) and `ExecutionGuards` (`session_start_utc`, `session_end_utc`, `max_spread_pips`, `max_spread_to_sl_ratio`).
- **Live Rule Preview, Warmup Summary & Contextual Help (`011`):**
  - Debounced (`450ms`) live validation via `POST /api/v1/strategies/builder/validate` plus an explicit **"Validate"** button, updating the human-readable English/Spanish rule summary card (`ruleSummaryEn` / `ruleSummaryEs`).
  - Explicit `Warmup Bars` badge, estimated initial risk preview, conflict-policy badge (`skip`), and `<AppHelpTooltip>` (`011`) on every indicator (highlighting zero-lookahead behavior for `HigherTimeframeEMA` and `SessionRangeBox`, plus `SessionRangeBox` guardrails `sessionStartUtc !== sessionEndUtc` and disabled on `D1`), operator (`CROSSES_ABOVE`, `CROSSES_BELOW`, `PRICE_RELATION`), and risk guard.
- **Explicit Versioning, 2-Click Backtester Quick-Launch (`010`) & Rigor Gate Visibility:**
  - **"Save as Version `vN+1`"** (explicit immutable `StrategyVersion` persistence with `versionNumber: N+1` selector & change notes).
  - **"Test in Backtester (`010`)"** (opens a compact 2-click quick-launch modal pre-filled with the strategy's `supportedSymbols[0]` / `recommendedSymbols[0]`, `baseTimeframe`, date range, and Spec `010` defaults `is_oos_split` + `BenchmarkSuite` + `CostSensitivity`; auto-prompts/saves `vN+1` if dirty, launches `POST /api/v1/backtester/runs`, and navigates to `/strategies` backtest inspector).
  - **Promotion Readiness Checklist:** calls `POST /api/v1/strategies/{id}/versions/{version_id}/promotion-readiness` so traders see whether `010` rigor gates (`DataIntegrityReport.passed`, non-single `validationMode` with `PeriodStabilityReport`, `BenchmarkSuite`, `CostSensitivity >= 1.5x`, matching `definitionSha256`) pass before enabling `paper` or `live` (`003`, which also requires paper-trade gate + `Mandate` + `HALT`).
- **Standard states & i18n:** loading skeletons, `AppEmptyState`, `AppErrorBanner` with copyable `requestId` (`009`), inline AST validation highlights by `error.path`, and full EN/ES parity.

**Non-goals**
- Drag-and-drop freeform flowchart/node canvas (Rete/ReactFlow style) in v1.
- Freeform code editor (`Python`, `PineScript`, or raw expression string evaluation) in the browser.
- Client-side indicator math or client-side backtest simulation.
- Overriding backend `promotion-readiness` or Spec `003` `Mandate`/`HALT` controls.

**Anti-goals**
- Allowing users to type raw code/formulas into inputs that imply `eval()`.
- Rendering unvalidated rule states as "ready to trade" without showing backend `warmup_bars`, AST errors, or `010` rigor gate status.
- Mutating an existing `StrategyVersion` in place instead of creating immutable `vN+1`.
- Calling `useApiClient()` or `$fetch` inside `.vue` components, or breaking `page -> composable -> store -> api -> useApiClient`.
- Hardcoding English-only rule labels or missing ES translations for indicators/operators.

## 3. Constraints

- **Architecture (`.agents/rules/architecture.md`):** Move `pages/strategies.vue` → `pages/strategies/index.vue` so `pages/strategies/builder.vue` serves `/strategies/builder` cleanly under Nuxt file routing while keeping `/strategies` identical; enforce `pages/strategies/builder.vue -> composable -> store -> api -> useApiClient`. Reuse `features/strategies/` public `index.ts` (and existing `010` `RiskConfig` / `ExecutionGuards` types in `features/strategies/types/index.ts`) without reaching into another feature's internals.
- **Component naming (`nuxt.config.ts`):** all components inside `features/strategies/components/` use the `Strategy*` prefix (e.g., `StrategyConditionRow.vue`).
- **Contextual help (`011`):** place `<AppHelpTooltip>` hooks beside `HigherTimeframeEMA`, `SessionRangeBox`, `CROSSES_ABOVE`, `offset`, `warmup_bars`, `be_trigger_r`, and `max_spread_to_sl_ratio`, linking to `features/help/` topic IDs via `learn-more`.
- **i18n & formatting:** strict EN/ES parity in `i18n` locale files; USD 2 dp, FX prices 4–5 dp, `null` metrics displayed as `—`.

## 4. Approaches

1. **Structured Condition Block Builder (nested `AND`/`OR`/`NOT` cards + dropdown rows) inside `features/strategies/` on `/strategies/builder` (Chosen):**
   - *Pros:* Fast to learn for discretionary & quant traders, keyboard/mobile accessible, zero fragile canvas layout math, 1:1 typed mapping to backend `StrategyDefinition` AST, inline path-based error highlighting.
   - *Cons:* Less visual for traders expecting a node-wire diagram (mitigated by the live human-readable Rule Preview & logical indent cards).
2. **Drag-and-drop node-graph canvas (e.g., Vue Flow):**
   - *Pros:* Visually flashy.
   - *Cons:* High layout/zoom/accessibility friction, fragile edge-cycle validation, slower to compose simple `AND`/`OR` rules. *Rejected for v1.*
3. **Raw JSON / text expression editor:**
   - *Pros:* Minimal UI code.
   - *Cons:* Poor UX for non-programmers, syntax errors on mobile/desktop. *Rejected.*

## 5. Design

### 5.1 Route & Feature Layout

- **Route:** `pages/strategies/builder.vue` (`/strategies/builder`, alongside `pages/strategies/index.vue` refactored from `pages/strategies.vue`), linked prominently from `/strategies` header (`"Custom Strategy Builder"`) and per-strategy card (`"Open in Builder"`).
- **Module placement (`features/strategies/`):**
  - `types/index.ts` (backward-compatible updates): relax `templateKey: string | null` on `UserStrategy`, `StrategyVersion`, `BacktestRunSummary`, and `Deployment`; preserve `UserStrategy.activeVersion: number` and `StrategyVersion.versionNumber: number`, `riskConfig?: RiskConfig | null`, `executionGuards?: ExecutionGuards | null`, while adding optional `kind?: 'template' | 'custom_dsl'`, `blueprintKey?: string | null`, `activeVersionId?: string | null`, `definition?: StrategyDefinition | null`, `definitionSha256?: string | null`, `warmupBars?: number`, and `lastRigorRunId?: string | null`.
  - `types/builder.ts`: camelCase DTOs matching Spec `014` backend (`StrategyDefinition`, `IndicatorSpec`, `ConditionNode`, `Operand`, `StrategyBuilderCatalog`, `StarterBlueprint`, `StrategyDslValidation`, `PromotionReadiness`).
  - `api/strategyBuilderApi.ts`: `getBuilderCatalog()`, `validateStrategyDsl(payload)`, `createCustomStrategy(payload)`, `createCustomStrategyVersion(strategyId, payload)`, `checkVersionPromotionReadiness(strategyId, versionId, runId?)`.
  - `stores/strategyBuilder.ts`: holds draft `StrategyDefinition`, `RiskConfig`, `ExecutionGuards`, `selectedStrategyId`, `selectedVersionId`, `isDirty`, `lastValidation`, `catalog`, `promotionReadiness`, loading/error states.
  - `composables/useStrategyBuilder.ts`: public composable consumed by `pages/strategies/builder.vue` and `Strategy*` builder components; manages debounced (`450ms`) + explicit validation, explicit `Save as Version vN+1`, and 2-click quick-launch `Test in Backtester (010)` orchestration.

### 5.2 Key UI Components (`features/strategies/components/`)

| Component | Responsibility |
|---|---|
| `StrategyBlueprintGallery.vue` | Displays the 5 Phase 1 starter blueprints (`ema_pullback_rsi`, `donchian_atr_breakout`, `bb_adx_mean_reversion`, `mtf_ema_bias_entry`, `session_sweep_reversal`) with regime badges, rationale, and 1-click **"Clone Blueprint"** (prompts confirmation if current draft has unsaved edits). |
| `StrategyIndicatorList.vue` | Add/edit/remove indicators from the closed catalog (`EMA`, `SMA`, `RSI`, `ATR`, `ADX`, `BollingerBands`, `DonchianChannel`, `MACD`, `SessionRangeBox`, `HigherTimeframeEMA`), enforcing bounded parameter inputs, `htf > baseTimeframe` guard, `SessionRangeBox` (`sessionStartUtc !== sessionEndUtc` and disallowed on `D1`), and `<AppHelpTooltip>` explanations. |
| `StrategyRuleGroupEditor.vue` | Recursive structured `IF ALL (AND)` / `IF ANY (OR)` / `NOT` block card for `Long Entry`, `Short Entry`, `Long Exit (Optional)`, and `Short Exit (Optional)` with depth indicator (`depth / 6`), node counter (`nodes / 64`), and inline `errors[path]` highlighting. |
| `StrategyConditionRow.vue` | Single rule predicate row supporting `GT`, `LT`, `CROSSES_ABOVE`, `CROSSES_BELOW`, `BETWEEN`, `IN_SESSION_UTC`, and `PRICE_RELATION` with typed operand pickers (`Price field + offset`, `Indicator output + offset`, `Constant`, optional `ATR offset`). |
| `StrategyRiskAndGuardsPanel.vue` | Reuses Spec `010` `RiskConfig` & `ExecutionGuards` inputs (`slMode`, `tpMode`, `sizingMode`, `beTriggerR`, `trailMode`, UTC session hours, `maxSpreadPips`, `maxSpreadToSlRatio`) plus `conflictPolicy`. |
| `StrategyRulePreviewCard.vue` | Sticky summary sidebar displaying: **Live Human-Readable Rule Summary** (`ruleSummaryEn` / `ruleSummaryEs`), **Warmup Bars** badge, **AST Node/Depth budget**, validation warnings/errors, explicit **`Validate`** button, **`Save as Version vN+1`**, and **`Test in Backtester (010)`** quick-launch CTA. |
| `StrategyVersionHistoryBar.vue` | Top bar showing `Strategy Name`, `Version Pill (v1, v2, ...)`, `definitionSha256` short hash, unsaved-changes badge, and **Promotion Readiness (`010` → `003`)** badge/modal trigger. |

### 5.3 End-to-End User Flows

1. **Clone Blueprint → Customize → Debounced & Explicit Validation:**
   - User opens `/strategies/builder` → clicks `Clone Blueprint` on e.g. `session_sweep_reversal` → indicators, `longEntry`/`shortEntry` rule cards, `RiskConfig`, and `ExecutionGuards` populate immediately → user tweaks RSI threshold or `targetRr` → debounced (`450ms`) live validation (or explicit **`Validate`** click) runs `POST /api/v1/strategies/builder/validate`, updating `warmupBars` and EN/ES `Rule Preview`.
2. **Save as Version `vN+1` → 2-Click Quick-Launch Backtester (`010`):**
   - Clicking **`Save as Version vN+1`** explicitly persists an immutable `StrategyVersion` (`versionNumber: N+1`) and updates the version selector.
   - Clicking **`Test in Backtester (010)`** opens the compact 2-click quick-launch modal pre-filled with the strategy's `recommendedSymbols` / `supportedSymbols` and `baseTimeframe` (plus Spec `010` `validationMode: 'is_oos_split'`, `BenchmarkSuite`, and `CostSensitivity` `[1.0, 1.5, 2.0]`). If the draft is dirty, confirming auto-saves `vN+1` first, launches `POST /api/v1/backtester/runs`, and navigates to `/strategies` & `BacktestTradeInspectorDrawer` (`010`).
3. **Promotion Gate Transparency:**
   - `Promotion Readiness` popover/modal displays backend `checks` (`data_integrity_passed`, `validation_mode_non_single` including `PeriodStabilityReport`, `benchmark_suite_present`, `cost_sensitivity_1_5x_tested`, `definition_sha256_match`) and `blockingReasons`; `Start Paper / Live` stays disabled until `paperReady === true` (and Spec `003` paper-trade gate + `Mandate` + `HALT` pass for `live`).

## 6. Locked Decisions

1. **Route placement (Decided):** Dedicated `/strategies/builder` child route (`pages/strategies/builder.vue`), moving `pages/strategies.vue` → `pages/strategies/index.vue`, so the Condition Block Builder and sticky Rule Preview sidebar have full viewport width without cramping existing backtest/deployment tables.
2. **Validation & persistence cadence (Decided):** Debounced (`450ms`) live validation via `POST /api/v1/strategies/builder/validate` plus an explicit `"Validate"` button for instant EN/ES preview, while `StrategyVersion` persistence remains strictly explicit (`"Save as Version vN+1"`).
3. **Backtester launch behavior (Decided):** Compact 2-click quick-launch modal for `"Test in Backtester (010)"` pre-filled with `recommendedSymbols` / `supportedSymbols`, `baseTimeframe`, and date range defaults so traders confirm parameters without leaving builder context.

## 7. Done when

1. `/strategies/builder` (with `pages/strategies.vue` moved cleanly to `pages/strategies/index.vue`) renders all 5 Starter Blueprints, lets users clone any blueprint or build rules from scratch using structured `AND`/`OR`/`NOT` Condition Block cards, and displays inline path-specific validation errors without any `eval()` or code-input surface.
2. Live Rule Preview (debounced `450ms` + explicit `"Validate"`) displays accurate EN/ES rule summaries, `warmupBars`, AST complexity budgets, and `<AppHelpTooltip>` (`011`) guidance for indicators, operators, and Spec `010` risk/spread guards.
3. Users can explicitly save immutable versions (`v1`, `v2`, ... with `versionNumber`), launch a Spec `010` backtest via the 2-click quick-launch modal (pre-configured with `is_oos_split`, `PeriodStabilityReport`, `BenchmarkSuite`, and `CostSensitivity`), and view `promotion-readiness` checks before `003` Paper/Live deployment.
4. Loading skeletons, `AppEmptyState`, `AppErrorBanner` (`requestId`), full EN/ES i18n keys, `vue-tsc` / `nuxi typecheck`, `npm run build`, and Vitest unit tests (DSL builder store, API mappers, validation error mapping, blueprint cloning) pass cleanly.

---

## 8. v2 Addendum — Causal Market Structure / SMC Indicators UI + Strategy JSON Export/Import

### 8.1 Causal Market Structure & Volatility Regime Indicators (14-Indicator Allowlist)
Extended `INDICATOR_TYPES` (`features/strategies/types/builder.ts`), `composables/builderAst.ts` (`DEFAULT_INDICATOR_OUTPUTS`, `INDICATOR_HELP_TOPICS`, `createDefaultIndicatorParams`, `createUniqueIndicatorId`), `api/dslMappers.ts`, and `StrategyIndicatorList.vue` with 4 causal SMC/volatility indicators:
- **`SwingPivotStructure`** (prefix `swing`): `leftBars` (`3..20`, default `5`), `rightLag` (`2..10`, default `3`); outputs `last_swing_high`, `last_swing_low`, `trend_state`, `bos_confirmed`, `choch_confirmed`.
- **`FairValueGap`** (prefix `fvg`): `minBodyAtr` (`0.2..3.0`, step `0.05`, default `0.75`), `maxAgeBars` (`5..100`, default `30`), `atrPeriod` (`5..50`, default `14`); outputs `bull_top`, `bull_mid`, `bull_bottom`, `bull_active`, `bear_top`, `bear_mid`, `bear_bottom`, `bear_active`.
- **`SessionVWAP`** (prefix `vwap`): `sessionStartUtc` (`0..23`, default `0`); outputs `vwap`, `upper_1sd`, `lower_1sd`, `z_distance`; enforces inline guard when `baseTimeframe === 'D1'`.
- **`AtrPercentileRegime`** (prefix `vol_regime`): `atrPeriod` (`5..50`, default `14`), `rankWindow` (`20..500`, default `100`); outputs `percentile`, `atr_ratio`.

### 8.2 Portable Strategy JSON Export & Import
- **API & Mappers (`api/strategyBuilderApi.ts`, `api/dslMappers.ts`):**
  - `strategyBuilderApi.exportStrategyVersion(strategyId, versionId)` calls `GET /api/v1/strategies/{strategyId}/versions/{versionId}/export` and maps via `toStrategyConfigExport(dto)` into `StrategyConfigExport`.
  - `buildPortableStrategyExportPayload(...)` and `serializeStrategyConfigExport(...)` emit canonical `snake_case` `export_schema_version: 1` JSON for both saved versions and unsaved/dirty drafts.
  - `parseImportedStrategyConfigJson(rawJson)` accepts a full export bundle, a standalone research JSON (`{ definition, risk_config?, execution_guards? }`), or a bare `StrategyDefinition`, validating structure and returning camelCase `{ name?, description?, blueprintKey?, definition, riskConfig, executionGuards }` with descriptive errors.
- **Stores & Composables (`stores/strategyBuilder.ts`, `stores/strategies.ts`, `useStrategyBuilder.ts`, `useStrategies.ts`):**
  - `useStrategyBuilderStore.exportCurrentConfig()` calls the backend export endpoint when saved and `!isDirty`, or builds a portable payload from the current draft when unsaved/dirty (zero DOM calls in stores).
  - `useStrategyBuilderStore.importConfigFromJson(rawJson)` populates draft metadata/AST/risk/guards, preserves `selectedStrategyId` when editing an existing strategy so users can save as `vN+1`, sets `isDirty = true`, and runs `validateDraft()`.
  - `useStrategiesStore.exportStrategyConfig(strategyId, versionId?)` resolves `activeVersionId` (via `strategiesApi.getStrategy` if needed) and fetches the portable export bundle.
- **UI & Contextual Help (`011`):**
  - `StrategyVersionHistoryBar.vue`: **"Export JSON"** (`builder-export-json-btn`), **"Copy JSON"** (`builder-copy-json-btn` with `"Copied"` feedback), and **"Import JSON"** (`builder-import-json-btn` opening `AppModal` with `.json` file picker, paste textarea, and `"Apply JSON"` CTA `builder-import-apply-btn`).
  - `StrategyCatalogPanel.vue`: 1-click **"Export JSON"** button (`export-strategy-${s.id}`) on every saved strategy card wired through `pages/strategies/index.vue`.
  - Added 5 bilingual EN/ES glossary topics in `features/help/` (`swing_pivot_structure`, `fair_value_gap`, `session_vwap`, `atr_percentile_regime`, `strategy_export_json`).
