# 018 — Hardened Real-Money Live Execution, Cross-Account Promotion & Legal Disclaimer UI Plan

**Goal:** Deliver the `LivePromotionModal.vue` 4-step wizard, `LIVE REAL` lineage / `requiresManualResume` / `Resume Live` / positions / parity upgrades in `DeploymentPanel.vue`, full EN/ES i18n, Spec `011` glossary topics, and `Mt5BridgeSetupSteps.vue` real-execution guidance aligned with backend Spec `018`.
**Architecture:** Extend `features/strategies/` strictly along `page -> composable -> store -> api -> useApiClient` boundaries with `~/features/mt5-connection` barrel imports, `features/*/composables/messages.ts` EN/ES copy, and Vitest specs under `tests/unit/`.
**Spec:** `specs/018-live-real-money-execution-ui/design.md`

## Global constraints

- Zero `$fetch` or `useApiClient()` calls inside `.vue` components.
- Backend `snake_case` DTOs mapped cleanly to `camelCase` domain models in `features/strategies/api/executionApi.ts`.
- Strict EN/ES parity in `features/strategies/composables/messages.ts` and `features/mt5-connection/composables/messages.ts`.
- Reuse `components/Common/` primitives (`AppBadge`, `AppButton`, `AppModal`, `AppInput`, `AppEmptyState`, `AppErrorBanner`, `AppHelpTooltip`); feature cards use `<div class="dub-card ...">`.
- Never auto-check disclaimer clauses or hardcode disclaimer prose in `.vue` templates.

## Review focus

- Exact 8 live preflight check keys mapped verbatim and blocking submit when any check fails.
- Cross-account `targetAccountRef` + `targetBrokerSymbol` selection and `LIVE {targetAccountRef}` case-insensitive trimmed consent phrase matching.
- Handling `409 DISCLAIMER_VERSION_MISMATCH` by refetching `GET /live-disclaimer` and resetting accepted clauses.
- `requiresManualResume` banner visibility and explicit **`Resume Live`** action on paused/halted `LIVE REAL` deployments.

---

### Task 1: Types, API Mappers (`executionApi.ts`), Store & Composable Actions

**Files:**
- Modify: `features/strategies/types/index.ts` (or `strategyView.ts` re-exported from `index.ts`)
- Modify: `features/strategies/api/executionApi.ts`
- Modify: `features/strategies/stores/strategies.ts`
- Modify: `features/strategies/composables/useStrategies.ts`
- Test: `tests/unit/strategies/livePromotionApi.spec.ts`

**Interfaces:**
- Produces: `LiveRiskDisclaimer`, `LiveDisclaimerClause`, `DisclaimerAcceptanceInput`, `LivePreflightReport`, `ResumeLiveResult`, extended `ParityDriftReport` (`unpricedClosuresCount`), extended `Deployment` (`sourceDemoAccountRef`, `requiresManualResume`, `liveDisclaimerVersion`, `liveDisclaimerAcceptedAt`, `liveMaxConsecutiveLosses`), extended `PromoteLiveInput`, and API methods `getLiveDisclaimer()`, `getLivePreflight(id, targetAccountRef?, targetBrokerSymbol?)`, `promoteLive(id, input)`, `resumeLive(id)`.

- [ ] **Step 1:** Write failing Vitest tests in `tests/unit/strategies/livePromotionApi.spec.ts` verifying `snake_case` → `camelCase` mapping for all 5 endpoints/DTOs (including additive `DeploymentOut` fields, `null` handling, and backward-compatible `promoteLive` payloads).
- [ ] **Step 2:** Run `npx vitest run tests/unit/strategies/livePromotionApi.spec.ts` → FAIL.
- [ ] **Step 3:** Implement types, `executionApi.ts` mappers, store actions, and composable handlers.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-018): add live disclaimer, 8-check preflight, cross-account promote, and resume-live API layer`.

---

### Task 2: `LivePromotionModal.vue` 4-Step Wizard

**Files:**
- Create: `features/strategies/components/LivePromotionModal.vue`
- Modify: `pages/strategies/index.vue` (or parent container opening promotion modal)
- Test: `tests/unit/strategies/LivePromotionModal.spec.ts`

**Interfaces:**
- Consumes: `getLiveDisclaimer`, `getLivePreflight`, `syncPreflightCandles`, `promoteLive`, `~/features/mt5-connection` (`BridgeAccount`, `BridgeSymbolSpec`, `bridgeApi`)
- Produces: 4-step wizard (`1. Real Account & Symbol`, `2. 8-Check Live Preflight`, `3. Live Risk Mandate`, `4. Legal Risk Disclaimer & Consent`).

- [ ] **Step 1:** Write failing component tests verifying: target `real` account filtering (distinct from `sourceDemoAccountRef`) & `brokerSymbol` mapping; rendering all 8 exact preflight check keys (`ea_heartbeat_fresh` .. `kill_switch_clear`) plus sample-size progress and `unpricedClosuresCount` visibility on `demo_gate_and_parity_passed`; `maxConsecutiveLosses` (`1..50`, default `5`) and `allowMinLotFloorOverride` hidden/disabled for `real` accounts; rendering backend EN/ES disclaimer text & 4 unchecked clauses; submit disabled until 8 checks pass + 4 clauses checked + `LIVE {targetAccountRef}` matches (case-insensitive trimmed); and `409 DISCLAIMER_VERSION_MISMATCH` refetch/reset behavior.
- [ ] **Step 2:** Run `npx vitest run tests/unit/strategies/LivePromotionModal.spec.ts` → FAIL.
- [ ] **Step 3:** Implement `LivePromotionModal.vue` and wire trigger in `pages/strategies/index.vue`.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-018): add 4-step LivePromotionModal with 8-check preflight and legal disclaimer`.

---

### Task 3: `DeploymentPanel.vue` `LIVE REAL` Lineage, `requiresManualResume`, `Resume Live`, Positions & Parity

**Files:**
- Modify: `features/strategies/components/DeploymentPanel.vue`
- Test: `tests/unit/strategies/DeploymentLiveViews.spec.ts`

- [ ] **Step 1:** Write failing component tests verifying: `LIVE REAL` card shows `sourceDemoAccountRef` lineage, `liveDisclaimerVersion` / accepted timestamp, `liveMaxConsecutiveLosses`, `requiresManualResume` warning banner (explaining breach or sibling account disarm pause) + explicit **`Resume Live`** button (emitting/calling `resumeLive`, disabled when global `HALT` active), and renders both `DeploymentPositionsTable` and `DeploymentParityCard` (with `unpricedClosuresCount` indicator when `> 0`) for `LIVE` deployments.
- [ ] **Step 2:** Run `npx vitest run tests/unit/strategies/DeploymentLiveViews.spec.ts` → FAIL.
- [ ] **Step 3:** Update `DeploymentPanel.vue` to wire `LivePromotionModal` trigger, lineage metadata, `requiresManualResume` / **`Resume Live`**, positions table, and parity card.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-018): add LIVE REAL lineage, no-auto-resume recovery, positions, and parity views`.

---

### Task 4: EN/ES i18n, Spec `011` Glossary & `Mt5BridgeSetupSteps.vue`

**Files:**
- Modify: `features/strategies/composables/messages.ts`
- Modify: `features/mt5-connection/composables/messages.ts`
- Modify: `features/help/` (Spec `011` glossary entries: `live_risk_disclaimer`, `allow_real_execution`, `no_auto_resume`)
- Modify: `features/mt5-connection/components/Mt5BridgeSetupSteps.vue`
- Test: `tests/unit/strategies/liveMessagesParity.spec.ts` (or existing i18n/help parity tests)

- [ ] **Step 1:** Write failing tests verifying EN/ES key parity for all new live-promotion / disclaimer / `no_auto_resume` keys, Spec `011` glossary entries (`live_risk_disclaimer`, `allow_real_execution`, `no_auto_resume`), and `AllowRealAccountExecution` guidance in `Mt5BridgeSetupSteps.vue`.
- [ ] **Step 2:** Run Vitest → FAIL.
- [ ] **Step 3:** Add EN/ES copy, Spec `011` glossary entries + `<AppHelpTooltip>` bindings, and EA real-execution unlock instructions in `Mt5BridgeSetupSteps.vue`.
- [ ] **Step 4:** Run Vitest → PASS.
- [ ] **Step 5:** Commit `feat(spec-018): add EN/ES i18n, glossary entries, and MT5 real-execution setup guidance`.

---

### Task 5: Full Verification & Spec Closure

- [ ] **Step 1:** Run `npx vitest run` (all tests green, 0 skipped).
- [ ] **Step 2:** Run `npx nuxi typecheck` and `npm run build` (clean exit `0`).
- [ ] **Step 3:** Verify zero `$fetch` / `useApiClient(` calls inside `.vue` files and update `specs/018-live-real-money-execution-ui/design.md` and `specs/README.md` status to `done` upon QA Go.

## Rulings

1. **Step Order Alignment (`LivePromotionModal.vue`):** Ordered as `1. Real Account & Symbol` -> `2. Live Mandate` -> `3. 8-Check Pre-Flight` -> `4. Legal Disclaimer` to mirror `BrokerDemoLaunchModal.vue` and the Task 2 delivery spec.
2. **Legacy Spec `003` Compatibility (`MandateConfirmModal.vue`):** Retained `<MandateConfirmModal>` inside `DeploymentPanel.vue` for legacy `expected_trade_mode="demo"` flows while routing `MT5 DEMO -> LIVE REAL` promotion through `<LivePromotionModal>`.
3. **Cross-Account Symbol Suggestion:** `suggestBrokerSymbol` checks both `canonicalSymbol` and the source demo `brokerSymbol` (e.g., `GOLD` -> `GOLD.pro`) before falling back to `canonicalSymbol`.
4. **Defense-in-Depth on `allowMinLotFloorOverride`:** Hidden/disabled in `LivePromotionModal.vue` AND unconditionally forced to `false` inside `executionApi.promoteLive` whenever `expectedTradeMode === 'real'`.
