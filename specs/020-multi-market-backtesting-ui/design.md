# 020 — Multi-Market & Multi-Symbol Strategy Backtesting UI (design)

- **Status:** done
- **Date:** 2026-12-29
- **Repos:** frontend (`trading-bot-frontend`) · backend counterpart: `Trading-bot-backend/specs/020-multi-market-backtesting/design.md`
- **Services touched:** `backtester`, `strategies`, `mt5-bridge` (reuses existing candle sync & account symbol specs)

## 1. Intent

Today `BacktestRunPanel.vue` tests a strategy against a single `(symbol, timeframe)` pair. Quantitative traders need to backtest **one strategy version across multiple markets/symbols** (e.g., `EURUSD`, `GBPUSD`, `XAUUSD`, `NAS100`, `BTCUSD`) from a unified workflow, compare cross-market performance side-by-side on a normalized `%` equity chart and sortable matrix, inspect individual symbol trades via Spec `010`'s Trade Inspector, and promote winning symbol pairs directly into Spec `016`'s Broker Demo launch modal.

## 2. Goals, non-goals, anti-goals

**Goals**
- Add a clean **Single Market / Multi-Market** mode switcher in `BacktestRunPanel.vue` (defaulting to Single Market so existing workflows & tests remain 100% backward compatible).
- Build `MultiMarketSymbolPicker.vue`:
  - Multi-symbol chip selector (`1..20` symbols) with custom symbol input + asset-class quick groups (`FX Majors`, `Metals`, `Indices`, `Crypto`) and clickable chips from stored `candleSymbols`.
  - Real-time data readiness badges per selected symbol (`Ready · N bars` vs `Missing Candles`) for the chosen timeframe.
  - 1-click **"Sync Missing from MT5"** action queueing candle sync commands via existing `syncCandles` endpoint when an MT5 bridge account is connected.
  - Automatic contract-spec enrichment (`perSymbolSpecs`) from connected MT5 `BridgeSymbolSpec` when available, with a clear `Default spec` badge when falling back to backend asset-class defaults (`D4`).
- Build `MultiMarketComparisonPanel.vue`:
  - Live batch progress bar (`completed / total symbols`) & status badge (`running`, `completed`, `partial_failed`, `failed`) with automatic polling (cleanly cancelled on logout/unmount via `resetUserStatePlugin`).
  - Aggregate KPI strip (`AppMetricCard`): **Markets Passed (`K / N`)**, **Mean Return %**, **Median Profit Factor**, **Mean Expectancy (R)**, **Worst Max Drawdown %**.
  - **Plotly Normalized `% Return` Overlay Chart**: per-symbol curves + highlighted **Equal-Weight Composite** curve on the same `%` axis (`D2`).
  - **Sortable Cross-Market Comparison Matrix** & per-symbol trading-chart visual cards (`StrategyChartVisual` / outcome accent): symbol, asset class, spec source badge, status, trades, win rate, profit factor, net profit, return %, max DD %, expectancy R, pass/fail badge, plus direct actions:
    - **Inspect Run / Trades** → loads the real child `BacktestRun` into the existing Spec `010` result & `BacktestTradeInspectorDrawer`!
    - **Deploy to MT5 Demo** → opens Spec `016` `BrokerDemoLaunchModal` pre-linked to that child `runId` & `symbol`!
- Add recent Multi-Market Batches list (with favorite toggle & 1-click reload) alongside single-run history.

**Non-goals**
- Replacing or breaking the single-symbol `POST /api/v1/backtester/runs` flow.
- Multi-symbol simultaneous live deployment (each deployment stays 1 strategy × 1 broker symbol).

**Anti-goals**
- Fabricating missing metrics or hiding failed symbols (`failed` rows must stay clearly visible with their backend `errorMessage`).
- Leaving unhandled polling timers after route change or logout.

## 3. Locked Decisions (aligned with Backend Spec 020)

- **D1:** Backend runs real child `BacktestRun`s with `Semaphore(2)`; clicking any completed symbol row opens the genuine Spec `010` run detail & Trade Inspector.
- **D2:** Normalized `% return` Plotly overlay + equal-weight composite curve + cross-market KPI matrix + `K / N` pass rate (`netProfit > 0`, `PF >= 1.15`, `trades >= 10`).
- **D3:** `Ready` / `Missing Candles` readiness badges + 1-click `Sync Missing from MT5`; partial failures surface clearly as `partial_failed`.
- **D4:** Auto-attach `perSymbolSpecs` from `bridgeAccountSymbols` when connected; show `Default spec` badge when using backend asset-class defaults.

## 4. API & State Integration (`features/strategies/`)

- **`types/index.ts`**: Add `BatchStatus`, `AssetClass`, `SpecSource`, `CreateBacktestBatchInput`, `BatchSymbolItem`, `NormalizedEquitySeries`, `BacktestBatchAggregate`, `BacktestBatchSummary`, `BacktestBatchDetail`.
- **`api/backtesterApi.ts`**: Add `createBatch`, `listBatches`, `getBatch`, `setBatchFavorite` matching `/api/v1/backtester/batches*` snake_case ↔ camelCase mappers.
- **`stores/strategies.ts` & `composables/useStrategies.ts`**: Add `batches`, `activeBatch`, `batchPolling`, actions (`loadBatches`, `launchMultiMarketBacktest`, `selectBatch`, `toggleBatchFavorite`), all reset in `resetUserStores()` and polling cleared on unmount/logout.
- **`composables/messages.ts`**: Strict EN/ES i18n parity for all `strategies.multimarket.*` keys.
- **`features/help/data/glossary.ts`**: Add bilingual glossary entry `multi_market_backtest` explaining cross-market validation and equal-weight composite return.

## 5. Done when

- Users can toggle Multi-Market mode in `BacktestRunPanel.vue`, pick `1..20` symbols with candle readiness & 1-click MT5 sync, launch a batch, watch live progress, inspect normalized `%` curves + equal-weight composite + cross-market matrix, drill into any child run in Spec `010`, and launch any winning symbol to MT5 Demo (Spec `016`).
- Strict EN/ES i18n parity, Vitest unit + component tests, `npx nuxi typecheck`, and `npm run build` all pass.
