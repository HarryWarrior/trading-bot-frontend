# 010 — Backtest Rigor & Lazy Trade Inspector UI Implementation Plan

**Goal:** Implement the Spec 010 frontend controls, rigor/benchmark/cost-sensitivity/stability dashboards, and lazy-loaded Lightweight Charts v5 Trade Inspector drawer inside `features/strategies/` and `/strategies`.
**Architecture:** Strict hexagonal frontend boundary (`pages/strategies.vue -> composables/useStrategies.ts -> stores/strategies.ts -> api/* -> useApiClient()`). All `snake_case` DTOs from Backend Section 6.6 are mapped to strict `camelCase` view types at the `api/` boundary, user state resets cleanly via `resetUserStatePlugin`, and zero synthetic or `Math.random` data is permitted.
**Spec:** `specs/010-backtest-inspector-ui/design.md` · **Backend Contract:** `Trading-bot-backend/specs/010-backtest-rigor-and-trade-inspector/design.md` (§6.6)

## Global constraints

- Only `features/strategies/api/` may import `useApiClient()`; zero `$fetch` outside `api/`.
- Backward-compatible Spec 003 defaults and `data-testid` hooks preserved on `BacktestRunPanel.vue` and `StrategyCatalogPanel.vue`.
- Spread-to-SL ceiling `0.25` with visible warning badge when `> 0.15`.
- Lazy trade context capped at `<= 200` bars (`60/30` default, `120/80` toggle), cached by `${runId}:${tradeNumber}:${barsBefore}:${barsAfter}` in Pinia `Map`.
- Lightweight Charts v5 API only (`createChart`, `chart.addSeries(CandlestickSeries, ...)`, `createSeriesMarkers(...)`, `createPriceLine`).
- Full EN/ES parity in `features/strategies/composables/messages.ts`.
- Verification gates: `npx vitest run`, `npx nuxi typecheck`, `npm run build`.

## Review focus

- Backward compatibility when backend omits optional Spec 010 fields on legacy Spec 003 runs.
- `SQN === null` or `breakevenFrictionMultiplier === null` rendering as `—` (never `NaN` or `"null"`).
- `tradeContextCache` hit preventing duplicate HTTP requests on repeated trade inspection, and complete clearing on `resetUserStores()`.
- `windowTruncated === true` notice banner with `anchorGapBars`, loading `AppSkeleton`, `AppEmptyState`, and `AppErrorBanner` with copyable `requestId` on context fetch failures.
- Clean chart disposal (`chart.remove()`, `plotly.purge()`) on unmount/update.

---

### Task 1: Spec 010 Types & API Boundary Mappers

**Files:**
- Modify: `features/strategies/types/index.ts`
- Modify: `features/strategies/api/strategiesApi.ts`
- Modify: `features/strategies/api/backtesterApi.ts`
- Test: `tests/unit/strategies/strategiesApis.spec.ts`

**Interfaces:**
- `StrategyTemplate` (`marketRegime`, `recommendedRiskConfig`)
- `RiskConfig`, `ExecutionGuards`, `ValidationConfig`, `SymbolSpecOverride`, `CreateBacktestRunInput`
- `DataIntegrityReport`, `RepresentativePicks`, extended `RiskMetrics`, `BacktestRunSummary`, `BacktestRunDetail`, `BacktestTrade`
- `RunBenchmarks`, `BenchmarkSuite`, `PeriodStabilityReport`, `RunCostSensitivity`, `CostSensitivityReport`, `TradeChartContext`
- `backtesterApi.getRunBenchmarks(runId)`, `backtesterApi.getRunCostSensitivity(runId)`, `backtesterApi.getTradeChartContext(runId, tradeNumber, barsBefore?, barsAfter?)`

- [ ] **Step 1:** Extend `tests/unit/strategies/strategiesApis.spec.ts` with mapper & endpoint assertions for Section 6.6 DTOs (presets, `createRun` optional Spec 010 payloads, benchmarks, cost sensitivity, trade chart context, nullable fallbacks).
- [ ] **Step 2:** Update `features/strategies/types/index.ts`, `strategiesApi.ts`, and `backtesterApi.ts` with strict `camelCase` types and pure mappers.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/strategiesApis.spec.ts` → PASS.

---

### Task 2: Store Lazy Caching, Composable & View Helpers

**Files:**
- Modify: `features/strategies/stores/strategies.ts`
- Modify: `features/strategies/composables/useStrategies.ts`
- Modify: `features/strategies/composables/strategyView.ts`
- Modify: `features/strategies/index.ts`
- Test: `tests/unit/strategies/strategiesStore.spec.ts`

**Interfaces:**
- State: `selectedRunBenchmarks`, `selectedRunCostSensitivity`, `loadingBenchmarks`, `loadingCostSensitivity`, `tradeContextCache`, `activeTradeContext`, `loadingTradeContext`, `tradeContextError`
- Actions: `loadRunBenchmarks(runId)`, `loadRunCostSensitivity(runId)`, `loadTradeContext(runId, tradeNumber, barsBefore = 60, barsAfter = 30)`, `clearTradeInspector()`
- Default builder helpers: `createDefaultRiskConfig`, `createDefaultExecutionGuards`, `createDefaultValidationConfig`, `resolveMarketRegimeVariant`

- [ ] **Step 1:** Add store tests in `tests/unit/strategies/strategiesStore.spec.ts` covering `loadRunBenchmarks`, `loadRunCostSensitivity`, `tradeContextCache` hit/miss, `tradeContextError` with `requestId`, automatic lazy fetch after run completion, and `resetUserStores()` cleanup.
- [ ] **Step 2:** Implement store state/actions, composable exports, and view helpers.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/strategiesStore.spec.ts` → PASS.

---

### Task 3: Curated Presets & Unified Risk/Guard/Validation Form

**Files:**
- Create: `features/strategies/components/StrategyPresetSelector.vue`
- Create: `features/strategies/components/BacktestRiskConfigForm.vue`
- Modify: `features/strategies/components/StrategyCatalogPanel.vue`
- Modify: `features/strategies/components/BacktestRunPanel.vue`
- Test: `tests/unit/strategies/spec010Components.spec.ts`

**Interfaces:**
- `StrategyPresetSelector`: props `{ catalog, selectedKey }`, emits `select(template)`
- `BacktestRiskConfigForm`: props `{ riskConfig, executionGuards, validationConfig, symbolSpec, presetName }`, emits updates for risk/guards/validation/symbolSpec

- [ ] **Step 1:** Write mount tests in `tests/unit/strategies/spec010Components.spec.ts` verifying preset selection, market regime badges, `maxSpreadToSlRatio > 0.15` warning badge, and `<AppHelpTooltip>` hooks.
- [ ] **Step 2:** Implement `StrategyPresetSelector.vue` and `BacktestRiskConfigForm.vue`; wire into `StrategyCatalogPanel.vue` and `BacktestRunPanel.vue`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/spec010Components.spec.ts` → PASS.

---

### Task 4: Rigor, Benchmark, Cost Sensitivity & Period Stability Dashboard

**Files:**
- Create: `features/strategies/components/BacktestValidationSummary.vue`
- Create: `features/strategies/components/BacktestBenchmarkChart.vue`
- Create: `features/strategies/components/BacktestCostSensitivityPanel.vue`
- Create: `features/strategies/components/BacktestPeriodStabilityTable.vue`
- Modify: `features/strategies/components/BacktestRunPanel.vue`
- Test: `tests/unit/strategies/spec010Components.spec.ts`

- [ ] **Step 1:** Add mount tests for `SQN = null` (`—`), guard counters, OHLCV integrity badge, IS vs OOS cards, overfit warning banner, cost sensitivity rows, and benchmark chart empty/data states.
- [ ] **Step 2:** Implement all four dashboard components and wire them into `BacktestRunPanel.vue`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/spec010Components.spec.ts` → PASS.

---

### Task 5: Lazy Trade Inspector Drawer (`Lightweight Charts` v5)

**Files:**
- Create: `features/strategies/components/BacktestTradeInspectorDrawer.vue`
- Modify: `features/strategies/components/BacktestRunPanel.vue`
- Modify: `pages/strategies.vue`
- Test: `tests/unit/strategies/spec010Components.spec.ts`

- [ ] **Step 1:** Add mount tests verifying representative quick-pick pills (`winningTp`, `losingSl`, `signalClose`), Prev/Next stepping, `More Context (120/80)` toggle, `windowTruncated` banner with `anchorGapBars`, `AppSkeleton`, `AppEmptyState`, and `AppErrorBanner` with copyable `requestId`.
- [ ] **Step 2:** Implement `BacktestTradeInspectorDrawer.vue` with `Lightweight Charts` v5 (`createChart`, `addSeries(CandlestickSeries, ...)`, `createSeriesMarkers`, `createPriceLine`) and wire into `BacktestRunPanel.vue` and `pages/strategies.vue`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/spec010Components.spec.ts` → PASS.

---

### Task 6: Bilingual i18n, Docs & Full Verification

**Files:**
- Modify: `features/strategies/composables/messages.ts`
- Modify: `tests/unit/strategies/strategiesUi.spec.ts`
- Modify: `docs/features-catalog.md`
- Modify: `docs/CHANGELOG.md`
- Modify: `specs/README.md`
- Modify: `specs/010-backtest-inspector-ui/design.md`

- [ ] **Step 1:** Ensure strict EN/ES key parity in `messages.ts` and validate in `strategiesUi.spec.ts`.
- [ ] **Step 2:** Run full verification inside `trading-bot-frontend-010`: `npx vitest run`, `npx nuxi typecheck`, `npm run build`.
- [ ] **Step 3:** Update `docs/features-catalog.md`, `docs/CHANGELOG.md`, `specs/README.md`, and mark `specs/010-backtest-inspector-ui/design.md` as `done`.
