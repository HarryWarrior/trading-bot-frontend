# 010 — Backtest Rigor & Lazy Trade Inspector UI (frontend design)

- **Status:** done
- **Date:** 2026-12-17
- **Backend (source of truth):** `Trading-bot-backend/specs/010-backtest-rigor-and-trade-inspector/design.md`

## 1. Intent

Give traders clear controls for realistic backtest risk, session, and spread modeling alongside a fast, lazy-loaded Trade Chart Inspector inside `/strategies` so they can audit simulated entries, stops, break-even shifts, and exits without freezing the browser on 50k-bar runs.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Curated Presets Picker (`features/strategies/`):** show `ema_atr_trend` (Trend), `rsi_mean_reversion` (Range), and `london_ny_breakout_rr` (London/NY Breakout · `2.5R`) with market-regime `AppBadge` tags and pre-filled `RiskConfig` defaults.
- **Unified Risk, Management & Guard Form:**
  - `sl_mode` (`atr_multiple | pips`) & `tp_mode` (`rr_multiple | atr_multiple | pips`) with dynamic unit inputs.
  - Sizing mode (`fixed_lots | risk_pct_equity | risk_usd_fixed`).
  - Break-even (`be_trigger_r`, `be_offset_pips`) and trailing stop (`trail_mode: none | atr | r_multiple`).
  - UTC session hours (`session_start_utc`, `session_end_utc`) and spread guards (`max_spread_pips`, `max_spread_to_sl_ratio` default `0.15`, schema ceiling `0.25` with visible warning above `0.15`).
  - Validation mode selector (`single | is_oos_split | train_val_test | walk_forward`, `oos_ratio`, `embargo_bars`) plus benchmark/cost-sweep toggles (`random_trials`, `cost_sweep_multipliers`).
- **Rigor, Benchmark & Stability Dashboard:**
  - `AppMetricCard` tiles for `Avg R`, `Expectancy (R)`, `SQN` (`—` when `null`), `Total Swap (USD)`, `Skill Percentile`, `Exposure %`, `Turnover / 30d`, and `Break-Even Friction Multiplier`, plus an `OHLCV Integrity` status `AppBadge`.
  - Guard audit chips showing `skipped_risk_too_small_count` and `spread_blocked_count`.
  - **Benchmark Equity Chart (Plotly):** overlays **Strategy** vs **Buy-and-Hold** (matching fees) vs **Random Policy Monte Carlo P5–P95** shaded band and median curve.
  - **Cost Sensitivity Panel:** friction sweep table & chart (`0x / 1.0x / 1.5x / 2.0x / 3.0x`) displaying net return, `cost_drag_pp`, and trade count.
  - **Period Stability & Overfitting Audit:** side-by-side `In-Sample vs Out-of-Sample`, `Train / Val / Test`, or `Walk-Forward` fold comparison table with `vs B&H (pp)`, `Deflated Sharpe Ratio` / `effective_trials_count`, optional Bootstrap CI, and overfitting warning banner.
- **Lazy Trade Inspector Drawer/Modal:**
  - Quick-pick pills for backend `representative_picks` (`Winning TP`, `Losing SL`, `Signal Close` median trades) plus click-any-row in the backtest trades table.
  - Calls `GET /api/v1/backtester/runs/{run_id}/trades/{trade_number}/context` lazily on open (cached in store by `runId:tradeNumber`).
  - Renders OHLCV candlesticks with Entry/Exit markers, initial SL/TP lines, Break-Even activation marker, and explicit `window_truncated` notice banner ("Showing entry & exit anchors — middle bars omitted to keep chart fast") when `window_truncated === true`.
- **Standard states & i18n:** loading skeletons, `AppEmptyState` when no trades/candles exist, `AppErrorBanner` with copyable `requestId` (`009`), full EN/ES localization.

**Non-goals**
- Loading or caching all 50k run candles in Pinia on run selection.
- Client-side recalculation of PnL, R-multiples, swaps, or trailing stops.
- Visual drag-and-drop node strategy builder.

**Anti-goals**
- Displaying a strategy equity curve without its Buy-and-Hold baseline and friction assumptions.
- Rendering synthetic or `Math.random` candles when market data is unavailable.
- Hiding `spread_blocked_count` or `skipped_risk_too_small_count` when trades were filtered out.
- Allowing `useApiClient()` bypasses or `$fetch` inside Vue components.

## 3. Constraints

- Follow `.agents/rules/architecture.md`: `page -> composable -> store -> api -> useApiClient`.
- Strict EN/ES parity in `i18n` locale files and consistent rounding (USD 2 dp, FX prices 4–5 dp, `null` SQN/drawdown shown as `—`).
- Reusable `AppHelpTooltip` hooks (`011`) placed beside advanced risk/IS-OOS fields once `011` is active.

## 4. Approaches

1. **Lazy per-trade context fetch with Pinia `Map<string, TradeChartContext>` cache inside `features/strategies/` (Chosen):** instant repeat inspection of opened trades, zero upfront candle payload on run summary, clean separation from `features/market/`.
2. **Preload top 10 trade contexts on run load:** wastes API bandwidth when the trader only checks summary KPIs. *Rejected.*

## 5. Design

- **Locked API Contract Reference:** All `snake_case` DTOs, nullable rules, defaults, and backward-compatible Spec 003 extensions are defined in `Trading-bot-backend/specs/010-backtest-rigor-and-trade-inspector/design.md` (Section `6.6`). Frontend `features/strategies/api/` converts every DTO at the boundary so `snake_case` never leaks into stores, composables, or Vue components.
- **Types (`features/strategies/types/`):** strict `camelCase` TypeScript types matching Section `6.6`:
  - `StrategyTemplate` extends Spec 003 with `marketRegime: 'trend' | 'range' | 'session_breakout'` and `recommendedRiskConfig: RiskConfig | null`.
  - `CreateBacktestRunInput` extends Spec 003 with optional `riskConfig`, `executionGuards`, `validationConfig`, `symbolSpec` (`SymbolSpecOverride`).
  - `BacktestRunSummary` adds `validationMode`, `warnings`, `dataIntegrityPassed`, `representativePicks` (`{ winningTp, losingSl, signalClose }`).
  - `RiskMetrics` adds `avgR`, `expectancyR`, `sqn`, `totalSwapUsd`, `skippedRiskTooSmallCount`, `spreadBlockedCount`, `exposurePct`, `turnoverPer30d`.
  - `BacktestRunDetail` adds `riskConfig`, `executionGuards`, `validationConfig`, `symbolSpec`, `dataIntegrity` (`DataIntegrityReport`), `isMetrics`, `oosMetrics`.
  - `BacktestTrade` adds `initialSl`, `finalSl`, `initialRiskUsd`, `rMultiple`, `swapUsd`, `beTriggeredAt`.
  - New response models: `RunBenchmarks` (`runId`, `dataIntegrity`, `benchmarkSuite`, `periodStability` with `bootstrapCi95`, `deflatedSharpeRatio`, `overfitWarning`), `RunCostSensitivity` (`runId`, `costSensitivity` with `points`, `costDragPpAt1x`, `breakevenFrictionMultiplier`), and `TradeChartContext` (`trade`, `bars`, `entryBarIndex`, `exitBarIndex`, `windowTruncated`, `anchorGapBars`).
- **API (`features/strategies/api/backtesterApi.ts` & `strategiesApi.ts`):** `strategiesApi.listCatalog()`, `backtesterApi.createRun(payload)`, `backtesterApi.getRun(runId)`, `backtesterApi.listRunTrades(runId, page, pageSize)`, `backtesterApi.getRunBenchmarks(runId)`, `backtesterApi.getRunCostSensitivity(runId)`, and `backtesterApi.getTradeChartContext(runId, tradeNumber, barsBefore = 60, barsAfter = 30)`.
- **UI Components (`features/strategies/components/`):**
  - `StrategyPresetSelector.vue`
  - `BacktestRiskConfigForm.vue`
  - `BacktestValidationSummary.vue` (IS vs OOS cards + R/SQN/guard counters + OHLCV integrity badge)
  - `BacktestBenchmarkChart.vue` (Strategy vs Buy-and-Hold vs Random P5–P95 band + skill percentile cards)
  - `BacktestCostSensitivityPanel.vue` (friction multiplier sweep table & break-even indicator)
  - `BacktestPeriodStabilityTable.vue` (Train/Val/Test & Walk-Forward matrix + DSR + overfit warning)
  - `BacktestTradeInspectorDrawer.vue` (representative pills, candlestick chart, SL/TP/BE overlays, truncation banner, `AppEmptyState`, `AppErrorBanner`)

## 6. Decisions (recommended defaults locked 2026-12-17)

1. **Inspector presentation:** Render `BacktestTradeInspectorDrawer` as a wide slide-over right drawer so traders can step through trade rows smoothly using Prev/Next controls.
2. **Default bar padding:** Load `60/30` bars (`bars_before`/`bars_after`) by default with a single `More Context (120/80)` toggle in the inspector header (`<= 200` bars cap enforced server-side).

## 7. Done when

1. User can select `london_ny_breakout_rr` (`2.5R`), configure `Decimal` risk, break-even/trailing, UTC session, spread guards, and `is_oos_split`, and launch a backtest run.
2. Results screen renders `Avg R`, `Expectancy (R)`, `SQN`, guard counters, `DataIntegrityReport`, `BenchmarkSuite` (Buy-and-Hold + Random P5–P95 Monte Carlo band + `Skill Percentile`), `CostSensitivityReport`, and `PeriodStabilityReport` directly from backend endpoints without inventing or recalculating numbers client-side.
3. Clicking `Winning TP` / `Losing SL` / `Signal Close` quick-pick or any trade row triggers a single lazy `GET .../context` call (`<= 200` bars), renders entry/exit/SL/TP/BE overlays, and displays the truncation banner when `window_truncated` is true.
4. `vue-tsc`, `nuxt build`, and Vitest unit tests (API mappers, store caching, error/empty states) pass in EN and ES.
