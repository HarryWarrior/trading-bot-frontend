# 016 — Universal Strategy-to-Broker-Demo Execution & Drift Monitor UI (frontend design)

- **Status:** in-progress
- **Date:** 2026-12-18
- **Backend (source of truth):** `Trading-bot-backend/specs/016-broker-demo-execution-and-parity/design.md`
- **Depends on:** [002](../002-mt5-connection-ui/design.md) (`mt5` bridge & ingest token), [003](../003-strategies-ui/design.md) (`DeploymentPanel`, `MandateConfirmModal`, `HALT`), [009](../009-observability-ui/design.md) (`AppErrorBanner` with `requestId`), [010](../010-backtest-inspector-ui/design.md) (`RiskConfig`, `ExecutionGuards`, backtest favorites), [011](../011-contextual-help-ui/design.md) (`AppHelpTooltip`), [014](../014-strategy-builder-ui/design.md) (`promotion-readiness`, `/strategies/builder`)

## 1. Intent

Close the full end-to-end user journey inside `/strategies` and `/strategies/builder` so **any strategy** created in the simulator or Custom Strategy Builder (`template`, Spec `014` blueprint, imported JSON, or custom rule AST across any symbol, timeframe `M5..D1`, and `RiskConfig`) can move seamlessly through:
**Create/Build Strategy → Save Version → Run Spec `010` Backtest → 1-Click Deploy to MT5 Demo → Live Execution & Drift Monitor → Optional Live Promotion (`003`).**

## 2. Goals, non-goals, anti-goals

**Goals**
- **End-to-End Lifecycle Stepper (`StrategyPipelineStepper.vue`):** Compact 4-stage visual indicator (`1. Built` → `2. Backtested (010)` → `3. MT5 Demo (016)` → `4. Live (003)`) across strategy cards, backtest results, and deployment cards so the user always knows where any strategy stands in the pipeline.
- **1-Click Launch Entry from Any Completed Spec `010` Backtest:** Add **"Deploy to MT5 Demo"** CTA on completed/favorite runs in `BacktestHistoryPanel.vue` and `BacktestRunPanel.vue` (not limited to specific templates or symbols), auto-inheriting strategy version, symbol, timeframe, `baselineBacktestRunId`, `RiskConfig`, and `ExecutionGuards`.
- **Unsaved Parameter Override Guard:** If the selected backtest run used ad-hoc `paramsOverride` not yet saved as an immutable strategy version, Step 1 of the launch wizard prompts a 1-click **"Save as Version vN+1 & Continue"** action so deployed rules match the backtest 100%.
- **4-Step Broker-Demo Launch Wizard (`BrokerDemoLaunchModal.vue`):**
  1. *Strategy, Version & Inherited Risk Profile:* Displays strategy kind (`template | custom_dsl`), pinned version, timeframe (`M5..D1`), and full inherited Spec `010` `RiskConfig` + `ExecutionGuards` (supporting `fixed_lots`, `risk_pct_equity`, `risk_usd_fixed`, optional `BE`, and `none | atr | r_multiple` trailing).
  2. *MT5 Demo Account & Generic Symbol Mapper:* Select connected `mt5-bridge` Demo account (`trade_mode === "demo"` enforced), map `canonicalSymbol` → `brokerSymbol` (auto-suggested from `/mt5-bridge/accounts/{ref}/symbols`, e.g., `EURUSD → EURUSD`, `XAUUSD → GOLD`, `NAS100 → US100Cash`), and inspect live broker `contractSize`, `tickValue`, and spread.
  3. *Demo Safety Mandate (`DemoMandate`):* Configure `maxDailyLossUsd`, `maxPositionLots`, `maxOpenPositions`, and `maxConsecutiveLosses`.
  4. *7-Check Live Pre-Flight & Auto-Warmup Sync:* Displays live status of `EA Heartbeat`, `Trade Mode = DEMO`, `EA Order Execution Enabled`, `Broker Symbol Verified`, `Warmup Candles Ready (required vs available)` (with 1-click **"Sync Warmup Candles from MT5"**), `Promotion Readiness` (for both `template` and `custom_dsl`), and `Global Kill Switch Clear`. Launch button stays disabled until all 7 pass.
- **Upgraded `DeploymentPanel.vue`:**
  - Distinct mode badges: `SIM PAPER` (sandbox), `MT5 DEMO` (broker demo), and `LIVE REAL` (real money).
  - Live autonomous runner status (`Running · Next <TF> close in MM:SS`, `Market Closed · Weekend`, `Paused · Daily Loss Cap`, `Reconciling`), per-deployment `magicNumber`, `brokerSymbol`, and action buttons (`Pause` / `Resume`, `Reconcile Now`, `Emergency Flatten`).
- **Live Managed Positions Table (`DeploymentPositionsTable.vue`):** Shows open MT5 positions for any deployment, entry price, initial SL, current SL/TP, unrealized PnL (`USD`), and active protection badges (`BE Active` / `ATR Trail` / `R-Trail` driven dynamically by the deployment's `RiskConfig`).
- **Backtest vs. Broker-Demo Drift Card (`DeploymentParityCard.vue`):** Side-by-side table comparing any Backtest Baseline vs. Broker-Demo Actuals (`Trades`, `Win Rate %`, `Avg R`, `Avg Spread pts`, `Avg Slippage pts`, `Return %`, `Max DD %`) with drift status badge (`In Sync`, `Mild Drift`, `High Drift`).
- **Full EN/ES i18n, Spec `011` `<AppHelpTooltip>`, and Spec `009` `AppErrorBanner`.**

**Non-goals**
- Allowing `BrokerDemoLaunchModal.vue` to select or launch on a `trade_mode === "real"` MT5 account.
- Replacing the Spec `003` `MandateConfirmModal.vue` flow for `LIVE` real-capital promotion.
- Running strategy signal evaluation or sizing calculations inside the browser.

**Anti-goals**
- Hardcoding any strategy template, blueprint, symbol, timeframe, or fixed exit labels (`1.5R` / `2.0 ATR`) in UI logic instead of reading the deployment's actual `RiskConfig`.
- Allowing users to deploy a backtest with unsaved `paramsOverride` without first saving a version.
- Allowing users to start `MT5 DEMO` with failed pre-flight checks.
- Conflating `SIM PAPER` simulated runs with `MT5 DEMO` real-broker demo execution in UI badges or counters.
- Calling `$fetch` or `useApiClient()` directly inside `.vue` components (`page -> composable -> store -> api -> useApiClient`).

## 3. Constraints

- **Architecture (`.agents/rules/architecture.md`):** Keep all changes scoped inside `features/strategies/` (`types/`, `api/executionApi.ts`, `stores/strategies.ts`, `composables/useStrategies.ts`, `components/`), reusing `AppCard`, `AppButton`, `AppBadge`, `AppModal`, `AppInput`, `AppEmptyState`, `AppErrorBanner` (`009`), and `<AppHelpTooltip>` (`011`).
- **Formatting & i18n:** Strict EN/ES parity in `i18n/locales/en.json` and `es.json`; USD `2 dp`, R-multiples `2 dp`, `null` metrics as `—`.

## 4. Approaches

1. **Modal Launch Wizard + Pipeline Stepper + Integrated Execution & Parity Cards inside `/strategies` (Chosen):**
   - *Pros:* Connects `/strategies/builder` (`014`), Backtest (`010`), MT5 Demo (`016`), and Live (`003`) into one continuous visual pipeline without duplicating `HALT` or strategy lists across pages.
   - *Cons:* Adds 4 focused components (`StrategyPipelineStepper.vue`, `BrokerDemoLaunchModal.vue`, `DeploymentPositionsTable.vue`, `DeploymentParityCard.vue`).
2. **Separate `/execution/demo` Page:**
   - *Pros:* Dedicated space.
   - *Cons:* Breaks the strategy-creation → backtest → deploy continuity. *Rejected.*

## 5. Acceptance Criteria (UI)

1. User can create a brand-new strategy (either a `template` or a `custom_dsl` rule in `/strategies/builder`), run any Spec `010` backtest, save `vN+1` if `paramsOverride` was modified, and click `"Deploy to MT5 Demo"` in 1 click.
2. `BrokerDemoLaunchModal.vue` accurately displays the inherited `RiskConfig` and `ExecutionGuards` of that specific strategy/run, maps `canonicalSymbol → brokerSymbol`, and inspects live broker contract telemetry.
3. Pre-flight panel dynamically checks `warmupBars` (offering 1-click `"Sync Warmup Candles"` if short) and visibly flags any missing prerequisite with actionable remediation text while keeping launch disabled until all 7 pass.
4. Active `MT5 DEMO` deployments display autonomous runner state for the configured timeframe (`M5..D1`), `magicNumber`, live open positions with dynamic BE/trailing badges, and `Emergency Flatten`.
5. `DeploymentParityCard.vue` renders Backtest vs. Broker-Demo drift metrics cleanly with `—` when `0` closed demo trades exist.
6. `vitest`, `nuxi typecheck`, `npm run build`, and EN/ES i18n parity checks pass cleanly.

## 6. Locked Decisions (aligned with Backend Spec 016 — approved 2026-12-18)

- **D1 [LOCKED]:** `MT5 DEMO` closed trades count 1-for-1 toward `minPaperTrades` (default `20`) for `LIVE` eligibility; `SIM PAPER` trades do not count toward `LIVE`.
- **D2 [LOCKED]:** Default to strict skip (`SKIPPED_RISK_TOO_SMALL`) when risk sizing computes `< 0.01` lots, with an explicit opt-in `allowMinLotFloorOverride` toggle in `BrokerDemoLaunchModal`.
- **D3 [LOCKED]:** Allow multiple concurrent `MT5 DEMO` bots across any strategies/symbols/timeframes on one Demo account, isolated by per-deployment `magicNumber`.
- **D4 [LOCKED]:** Expose `AllowDemoExecution=true` / `AllowRealAccountExecution=false` dual safety toggles in EA v2.1 docs & `/mt5` setup guide.
