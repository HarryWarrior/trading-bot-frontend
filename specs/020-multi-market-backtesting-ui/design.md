# 020 — Multi-Market & Multi-Symbol Strategy Backtesting UI (design)

- **Status:** draft
- **Date:** 2026-12-29
- **Repos:** frontend (`trading-bot-frontend`) · backend counterpart: `Trading-bot-backend/specs/020-multi-market-backtesting/design.md` *(to be drafted & approved before implementation)*
- **Services touched:** `backtester`, `strategies`, `mt5-bridge` (candle sync per symbol)

## 1. Intent

Today a strategy backtest run executes against a single `(symbol, timeframe)` pair (`BacktestRunPanel.vue`). Quantitative traders need to validate **one strategy version across multiple markets/instruments** (e.g., `EURUSD`, `GBPUSD`, `XAUUSD`, `NAS100`, `BTCUSD`) under consistent causal rules, per-symbol contract specs (spread, commission, swap, point size, pip value), and unified cross-market reporting — preventing curve-fitting to a single ticker and proving cross-market robustness before demo/live promotion.

## 2. Goals, non-goals, anti-goals

**Goals**
- Allow selecting **1..N symbols** (from stored candle datasets or quick market presets such as FX Majors, Metals, Indices, Crypto) for a single strategy version and timeframe in `BacktestRunPanel.vue`.
- Launch a **Multi-Market Backtest Batch** (`POST /api/v1/backtester/batches`) producing:
  - A parent `MultiMarketBatchSummary` (aggregate portfolio/equal-weight metrics, cross-market pass rate, worst-market drawdown, symbol dispersion, aggregate equity curve).
  - Child per-symbol `BacktestRun` records reusing Spec `010` rigor metrics, trade lists, and Lazy Trade Inspector (`BacktestTradeInspectorDrawer.vue`).
- Render a **Cross-Market Comparison Matrix** (sortable table + heatmap/bar comparison of Net Return %, Profit Factor, Sharpe, Max DD %, Expectancy R, Win Rate, Trades Count, and Pass/Fail gate per symbol).
- Display **mini equity/candlestick chart cards per symbol** inside the batch result view and link each row directly to the existing single-symbol Spec `010` inspection drawer & 1-click Spec `016` Broker Demo launch modal pre-populated with that symbol.
- Support **batch candle sync** from MT5 for missing symbols before launching the multi-market run.

**Non-goals**
- Portfolio-level cross-asset simultaneous margin/correlation simulation with shared capital pool in v1 (v1 runs independent per-symbol causal backtests with identical capital + optional equal-weight normalized equity aggregation; shared-margin portfolio engine can be a Phase 2 extension).
- Live multi-symbol single-deployment execution (each deployment remains 1 strategy version × 1 broker symbol per Spec `016`/`018` risk isolation).

**Anti-goals**
- Running N unthrottled backtests directly in the browser or silently skipping symbols with missing candles (missing datasets must be flagged upfront with a 1-click sync or explicit exclusion).
- Mixing different broker symbol specs (e.g. applying FX pip cost to `XAUUSD` or `NAS100`); each symbol must resolve its own `SymbolSpecOverride` / `BridgeSymbolSpec`.

## 3. Constraints

- Must preserve backward compatibility with single-symbol `BacktestRun` endpoints (`POST /api/v1/backtester/runs`) and existing `BacktestHistoryPanel.vue` / Spec `016` demo promotion flows.
- Respects homelab CPU limits (`harrylab-dell`, 4 threads): backend worker pool should cap concurrent symbol executions (e.g., `max_concurrency = 2`) and stream/poll batch progress cleanly.
- All UI copy strictly bilingual EN/ES (`features/strategies/composables/messages.ts`) and aligned with Spec `019` design system (`AppMetricCard`, `glass-surface`, `transitions.dev`).

## 4. Proposed API Contract (Backend Spec 020 counterpart)

- `POST /api/v1/backtester/batches`
  - Request: `{ strategy_id, version_id, symbols: string[], timeframe, start_date?, end_date?, initial_balance, risk_config?, execution_guards?, validation_config?, params_override?, per_symbol_specs?: Record<string, SymbolSpecOverride> }`
  - Response: `{ batch_id, status: "queued" | "running" | "completed" | "partial_failed" | "failed", total_symbols, completed_symbols, runs: BacktestBatchItemSummary[] }`
- `GET /api/v1/backtester/batches` — paginated list of multi-market batches (filterable by `strategy_id`, `is_favorite`).
- `GET /api/v1/backtester/batches/{batch_id}` — full batch status, aggregate cross-market summary (`passed_symbols_count`, `median_profit_factor`, `mean_expectancy_r`, `worst_max_drawdown_pct`, `equal_weight_equity_curve`), and per-symbol `BacktestRunSummary` rows.

## 5. Frontend Architecture Impact (`features/strategies/`)

- `types/backtest.ts`: Add `MultiMarketBatchRequest`, `MultiMarketBatchSummary`, `MultiMarketBatchItem`, `CrossMarketAggregateMetrics`.
- `api/backtesterApi.ts`: Add `createBatch`, `listBatches`, `getBatch`.
- `stores/strategies.ts` & `composables/useStrategies.ts`: Add `batches`, `activeBatch`, polling lifecycle (cleanly cancelled on logout/unmount via `resetUserStatePlugin`).
- Components:
  - `MultiMarketSymbolPicker.vue`: Multi-select chip input with stored candle availability badges (`Ready` / `Needs Sync`), asset-class quick groups, and per-symbol spec summary.
  - `MultiMarketComparisonPanel.vue`: Aggregate KPI strip (`AppMetricCard`), normalized multi-symbol Plotly equity overlay chart, sortable cross-market matrix table, per-symbol mini trading-chart cards, and direct actions (`Inspect Trades` → Spec `010` drawer, `Deploy to MT5 Demo` → Spec `016` modal).

## 6. Open questions (for owner approval)

1. **Aggregation mode in v1:** Should the batch summary chart default to **normalized equal-weight % return overlay** (comparing `EURUSD`, `XAUUSD`, `BTCUSD` on the same `%` axis) plus an equal-weight composite curve, or strictly independent curves?
2. **Per-symbol defaults:** When a symbol has no synced broker `BridgeSymbolSpec`, should v1 block launch until specs are provided or fall back to asset-class presets (FX / Metals / Indices / Crypto) with a visible warning badge?
3. **Promotion gate integration:** Should passing `>= K` out of `N` markets become an optional robustness badge on the Strategy Catalog card (`3/4 markets passed`)?

## 7. Done when (once approved & implemented)

- Backend Spec `020` batch endpoints & bounded worker pool implemented and tested.
- Users can select multiple markets for one strategy version, monitor per-symbol progress, compare cross-market KPIs and overlaid equity curves, and drill into any symbol's trades or launch it to MT5 Demo.
- Full EN/ES i18n, Vitest unit/component tests, typecheck, and build pass.
