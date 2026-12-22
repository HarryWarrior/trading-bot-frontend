# 016 — Universal Strategy-to-Broker-Demo Execution & Drift Monitor UI Plan

**Goal:** Deliver the complete frontend pipeline in `/strategies` and `/strategies/builder` so any strategy (`template` or `custom_dsl`, any symbol/timeframe/`RiskConfig`) can move 1-click from validated Spec `010` backtests to autonomous `MT5 DEMO` execution with 7-check preflight, live position/BE/trailing visibility, and Backtest-vs-Demo drift monitoring.
**Architecture:** Extend `features/strategies/` strictly along `page -> composable -> store -> api -> useApiClient` boundaries using existing `App*` primitives, EN/ES i18n parity, Spec `011` tooltips, and Spec `009` `AppErrorBanner`.
**Spec:** `specs/016-broker-demo-execution-ui/design.md`

## Global constraints

- Zero `$fetch` or `useApiClient()` calls inside `.vue` components.
- Backend `snake_case` DTOs mapped cleanly at `features/strategies/api/` boundary into `camelCase` domain types.
- Strict EN/ES i18n parity in `i18n/locales/en.json` and `es.json`; USD `2 dp`, R-multiples `2 dp`, `null` as `—`.
- Strategy-agnostic UI: never hardcode strategy keys, symbols, timeframes, or fixed exit labels (`1.5R`/`2.0 ATR`) outside dynamic `RiskConfig` rendering.

## Review focus

- Unsaved `paramsOverride` detection in `BrokerDemoLaunchModal.vue` prompting `"Save as Version vN+1 & Continue"` before `from-backtest/{runId}`.
- Launch button strictly disabled until all 7 `PreflightReport` checks pass (with inline `"Sync Warmup Candles"` action when `warmupBarsReady` is false).
- Distinct `SIM PAPER`, `MT5 DEMO`, and `LIVE REAL` mode badges and disabled `Promote to Live` until `broker_demo` reaches `minPaperTrades`.

---

### Task 1: Types, API Adapters (`executionApi`, `mt5BridgeApi`) & Store Wiring

**Files:**
- Modify: `features/strategies/types/strategyView.ts` (or `features/strategies/types/index.ts`)
- Modify: `features/strategies/api/executionApi.ts`
- Modify: `features/strategies/api/backtesterApi.ts`
- Modify: `features/strategies/stores/strategies.ts`
- Modify: `features/strategies/composables/useStrategies.ts`
- Test: `features/strategies/tests/executionDemoApi.spec.ts`

- [ ] **Step 1:** Write failing Vitest unit tests for `fromBacktest`, `getPreflight`, `syncPreflightCandles`, `startBrokerDemo`, `flattenDeployment`, `getParityDrift`, and `getBridgeAccountSymbols` mappers (`snake_case` → `camelCase` + `null` handling).
- [ ] **Step 2:** Run `npx vitest run features/strategies/tests/executionDemoApi.spec.ts` → FAIL.
- [ ] **Step 3:** Implement TypeScript interfaces (`DeploymentMode`, `PreflightReport`, `DemoMandate`, `PositionManagementState`, `ParityDriftReport`, `BridgeSymbolSpec`), API mappers, store actions, and composable handlers.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-016): add broker_demo types, API mappers, and store actions`.

---

### Task 2: `StrategyPipelineStepper.vue` & 1-Click `"Deploy to MT5 Demo"` Handoff

**Files:**
- Create: `features/strategies/components/StrategyPipelineStepper.vue`
- Modify: `features/strategies/components/BacktestRunPanel.vue`
- Modify: `features/strategies/components/BacktestHistoryPanel.vue`
- Modify: `features/strategies/components/StrategyCatalogPanel.vue`
- Test: `features/strategies/tests/StrategyPipelineStepper.spec.ts`

- [ ] **Step 1:** Write failing component tests verifying the 4-stage pipeline stepper (`Built -> Backtested -> MT5 Demo -> Live`) and that `"Deploy to MT5 Demo"` emits `deploy-demo(run)` for any completed `template` or `custom_dsl` backtest run.
- [ ] **Step 2:** Run Vitest → FAIL.
- [ ] **Step 3:** Implement `StrategyPipelineStepper.vue` and add `"Deploy to MT5 Demo"` CTAs in `BacktestRunPanel.vue` and `BacktestHistoryPanel.vue`.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-016): add lifecycle pipeline stepper and 1-click deploy-to-demo CTA`.

---

### Task 3: `BrokerDemoLaunchModal.vue` (4-Step Wizard + Version Guard + 7-Check Preflight)

**Files:**
- Create: `features/strategies/components/BrokerDemoLaunchModal.vue`
- Modify: `pages/strategies/index.vue`
- Test: `features/strategies/tests/BrokerDemoLaunchModal.spec.ts`

- [ ] **Step 1:** Write failing tests covering: (a) unsaved `paramsOverride` triggering `"Save as Version vN+1 & Continue"`; (b) dynamic rendering of any `RiskConfig` (`fixed_lots`, `risk_pct_equity`, `risk_usd_fixed`, optional BE/trail); (c) filtering out `trade_mode === "real"` accounts and mapping `canonicalSymbol -> brokerSymbol`; (d) `"Sync Warmup Candles"` button when `warmupBarsReady === false`; and (e) launch button disabled until all 7 preflight checks pass.
- [ ] **Step 2:** Run Vitest → FAIL.
- [ ] **Step 3:** Implement `BrokerDemoLaunchModal.vue` and wire modal state in `pages/strategies/index.vue`.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-016): add 4-step BrokerDemoLaunchModal with preflight and symbol mapper`.

---

### Task 4: `DeploymentPanel.vue` Upgrade, `DeploymentPositionsTable.vue`, `DeploymentParityCard.vue` & i18n

**Files:**
- Create: `features/strategies/components/DeploymentPositionsTable.vue`
- Create: `features/strategies/components/DeploymentParityCard.vue`
- Modify: `features/strategies/components/DeploymentPanel.vue`
- Modify: `i18n/locales/en.json`
- Modify: `i18n/locales/es.json`
- Modify: `features/help/` (Spec `011` glossary entries for `broker_demo`, `magic_number`, `parity_drift`)
- Test: `features/strategies/tests/DeploymentDemoViews.spec.ts`

- [ ] **Step 1:** Write failing component & i18n tests verifying: `SIM PAPER` vs `MT5 DEMO` vs `LIVE REAL` badges, autonomous timeframe status + `Emergency Flatten`, live positions table with dynamic `BE Active` / `ATR Trail` / `R-Trail` badges, `DeploymentParityCard` rendering `—` when `0` demo trades exist, and EN/ES i18n parity.
- [ ] **Step 2:** Run Vitest → FAIL.
- [ ] **Step 3:** Implement `DeploymentPositionsTable.vue`, `DeploymentParityCard.vue`, `DeploymentPanel.vue` upgrades, EN/ES translations, and `<AppHelpTooltip>` topics.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-016): add MT5 DEMO live positions, parity drift card, and EN/ES i18n`.

---

### Task 5: Full Verification & Spec Closure

- [ ] **Step 1:** Run `npx vitest run` (all test files green, 0 skipped).
- [ ] **Step 2:** Run `npx nuxi typecheck` and `npm run build` (clean exit `0`).
- [ ] **Step 3:** Audit zero `$fetch` / `useApiClient()` inside `.vue` files and update `specs/016-broker-demo-execution-ui/design.md` status to `done` upon QA Go.

## Rulings

1. **i18n Module Location (R1):** All EN/ES copy lives in `features/strategies/composables/messages.ts` and `features/mt5-connection/composables/messages.ts` (spread into `stores/i18n.ts`), not `i18n/locales/*.json`. `useI18n().t()` performs direct key lookup without placeholder interpolation, so dynamic version numbers (`vN+1`) and counts are composed in templates around translated prefix/suffix keys.
2. **Test Directory Placement (R2):** `vitest.config.ts` discovers `tests/unit/**/*.spec.ts`. All Spec `016` tests are placed under `tests/unit/strategies/`, `tests/unit/help/`, and `tests/unit/mt5-connection/` rather than `features/strategies/tests/`.
3. **Design System Primitives (R3):** `components/Common/` has no `AppCard.vue` and `tests/unit/component-registration.spec.ts` enforces that every `<App*>` tag matches an existing primitive. Feature cards use `<div class="dub-card ...">` matching `DeploymentPanel.vue`.
4. **Cross-Feature Barrel Imports (R4):** `features/strategies/` imports `BridgeAccount`, `BridgeSymbolSpec`, and `bridgeApi` exclusively from `~/features/mt5-connection` (`features/mt5-connection/index.ts`), never from internal `api/` files.
5. **Hexagonal & Safety Invariants (R5):** Zero `$fetch` or `useApiClient(` calls inside `.vue` components, zero `Math.random` usage (bar close countdown is deterministic UTC arithmetic), and zero hardcoded strategy keys/symbols/timeframes/exit numbers outside dynamic rendering of `RiskConfig` and `ExecutionGuards`.
6. **Locked Decisions D1–D4 (R6):** `isPromotionEligible` enforces `dep.mode === 'broker_demo' && dep.paperTradesCount >= dep.minPaperTrades && !dep.hasUnresolvedMismatch` (D1); `BrokerDemoLaunchModal.vue` exposes opt-in `allowMinLotFloorOverride` defaulting to `false` (D2); concurrent bots are isolated by per-deployment `magicNumber` (D3); and `Mt5BridgeSetupSteps.vue` + EN/ES `mt5Messages` document EA v2.1 `AllowDemoExecution = true` and `AllowRealAccountExecution = false` (D4).
