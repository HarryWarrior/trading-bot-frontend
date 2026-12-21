# 018 — Hardened Real-Money Live Execution, Cross-Account Promotion & Legal Disclaimer UI (design) *(Spec 016 Phase 2)*

- **Status:** approved
- **Date:** 2026-12-21
- **Backend (source of truth):** `Trading-bot-backend/specs/018-live-real-money-execution-and-disclaimer/design.md`
- **Depends on:** [002](../002-mt5-connection-ui/design.md) (`mt5-bridge` connection & EA setup guide), [003](../003-strategies-ui/design.md) (`DeploymentPanel`, `MandateConfirmModal`, `HALT`), [009](../009-observability-ui/design.md) (`AppErrorBanner` with `requestId`), [010](../010-backtest-inspector-ui/design.md) (`RiskConfig`, `ExecutionGuards`), [011](../011-contextual-help-ui/design.md) (`AppHelpTooltip`, glossary), [016](../016-broker-demo-execution-ui/design.md) (`BrokerDemoLaunchModal`, `DeploymentPositionsTable`, `DeploymentParityCard`, EA v2.1 dual locks)

## 1. Intent

Connect the validated `MT5 DEMO` pipeline (`Spec 016`) to a hardened, transparent **Real-Money `LIVE` Promotion & Supervision UX** inside `/strategies` so traders can promote a qualifying demo bot onto a real MT5 account (including a different real account and broker symbol alias) only after passing all **8 server-side live preflight checks**, explicitly acknowledging the **immutable versioned bilingual legal risk disclaimer**, and typing `LIVE {target_account_ref}`—and supervise active `LIVE REAL` bots with clear lineage, real positions/parity, and `No-Auto-Resume` recovery controls.

## 2. Goals, non-goals, anti-goals

**Goals**
- **4-Step `LivePromotionModal.vue` Wizard:**
  1. *Target Real Account & Symbol Mapping:* Display `sourceDemoAccountRef`, pick target `trade_mode === "real"` MT5 account (or keep current account for Spec `003` demo-target compatibility), map `brokerSymbol` (auto-suggested from `/mt5-bridge/accounts/{ref}/symbols`), and inspect live contract telemetry.
  2. *8-Check Live Preflight:* Fetch and render exact 8 backend checks (`ea_heartbeat_fresh`, `trade_mode_is_real`, `ea_real_execution_unlocked`, `broker_symbol_verified`, `warmup_bars_ready`, `promotion_readiness_passed`, `demo_gate_and_parity_passed`, `kill_switch_clear`) with clear pass/fail reasons and blocking callouts; surface demo sample-size progress (`paperTradesCount / minPaperTrades`) and `unpricedClosuresCount` (from `ParityDriftReport`) on `demo_gate_and_parity_passed`; include 1-click warmup candle sync when `warmup_bars_ready` is false.
  3. *Live Risk Mandate:* Configure `maxDailyLossUsd`, `maxPositionLots`, `maxOpenPositions`, `maxConsecutiveLosses` (`1..50`, default `5`), and `validDays`. Hide/disable `allowMinLotFloorOverride` for `real` accounts (forced `false` per backend P0 safety rule).
  4. *Immutable Legal Risk Disclaimer & Consent Phrase:* Load canonical versioned EN/ES disclaimer from `GET /api/v1/execution/live-disclaimer` (matching active locale), require checking all 4 clauses (`capital_loss_risk`, `algorithmic_execution_risk`, `broker_slippage_connectivity_risk`, `manual_supervision_responsibility`), and require typing exact `LIVE {target_account_ref}` (case-insensitive trimmed). Submit disabled until all 8 checks pass, all 4 clauses are checked, and consent phrase matches.
- **Upgraded `DeploymentPanel.vue` for `LIVE REAL`:**
  - Show `LIVE REAL` badge, `sourceDemoAccountRef` audit lineage (`Promoted from Demo: ...`), accepted `liveDisclaimerVersion` / timestamp, and `liveMaxConsecutiveLosses`.
  - Surface prominent `requiresManualResume` warning banner when a breach, mismatch, timeout, or exception paused the bot (including sibling `LIVE` deployments paused when their shared `account_ref` was disarmed), with explicit **`Resume Live`** button calling `POST /api/v1/execution/deployments/{id}/resume-live` (disabled if global `HALT` active).
  - Render `DeploymentPositionsTable` and `DeploymentParityCard` (including `unpricedClosuresCount` badge when `> 0`) for `LIVE` deployments just like `MT5 DEMO` (`Spec 016` `R1` parity).
- **EN/ES i18n, Spec `011` Glossary & EA Setup Docs:** Add full EN/ES copy in `features/strategies/composables/messages.ts` and `features/mt5-connection/composables/messages.ts`, add glossary entries (`live_risk_disclaimer`, `allow_real_execution`, `no_auto_resume`), and clarify `AllowRealAccountExecution = true` manual unlock steps in `Mt5BridgeSetupSteps.vue`.

**Non-goals**
- Auto-checking legal disclaimer clauses or pre-filling the `LIVE {target_account_ref}` consent phrase.
- Removing or breaking Spec `003` `MandateConfirmModal` behavior for `expected_trade_mode="demo"`.
- Performing broker risk checks, sizing math, or disclaimer hash calculation solely in the browser (backend is always authoritative).

**Anti-goals**
- Calling `$fetch` or `useApiClient()` inside `.vue` components (`page -> composable -> store -> api -> useApiClient`).
- Allowing promotion submission when any of the 8 preflight checks fail or when disclaimer version/hash is stale (handle `409 DISCLAIMER_VERSION_MISMATCH` by refetching disclaimer and clearing checkboxes).
- Displaying `LIVE REAL` bots without `DeploymentPositionsTable` / `DeploymentParityCard` or hiding `requiresManualResume` behind a silent auto-retry.
- Hardcoding disclaimer prose inside Vue templates instead of rendering `GET /api/v1/execution/live-disclaimer`.
- Using placeholder or mock data.

## 3. Constraints

- **Architecture (`.agents/rules/architecture.md`):** Respect `page -> composable -> store -> api -> useApiClient`; reuse existing `components/Common/` primitives (`AppBadge`, `AppButton`, `AppModal`, `AppInput`, `AppEmptyState`, `AppErrorBanner`, `AppHelpTooltip`); feature cards use `<div class="dub-card ...">`.
- **Cross-feature imports:** Import MT5 bridge types/API from `~/features/mt5-connection` barrel only.
- **i18n & tests (Spec `016` rulings):** Keep EN/ES strings in `features/*/composables/messages.ts` (direct lookup without placeholder interpolation) and place Vitest specs under `tests/unit/strategies/`, `tests/unit/help/`, and `tests/unit/mt5-connection/`.
- **Formatting:** USD `2 dp`, R-multiples `2 dp`, `null` metrics as `—`, UTC timestamps formatted cleanly.
- **English-only code/identifiers/comments**; UI copy supports strict EN/ES parity.

## 4. Approaches

1. **4-Step `LivePromotionModal.vue` + Upgraded `DeploymentPanel.vue` (Chosen):**
   - *Pros:* Mirrors the familiar `BrokerDemoLaunchModal.vue` UX (`Spec 016`) while elevating legal consent, 8-check preflight, cross-account symbol mapping, and `No-Auto-Resume` controls directly inside `/strategies`.
   - *Cons:* Adds one focused wizard component and API mappers.
2. **Inline Disclaimer Checkbox Inside `MandateConfirmModal.vue`:**
   - *Pros:* Smaller diff.
   - *Cons:* Overloads Spec `003` modal, lacks room for 8-check preflight, cross-account selection, live symbol telemetry, and full bilingual legal disclaimer clauses. *Rejected.*

## 5. Exact Cross-Repo HTTP Contract (verbatim)

All responses use `trading_shared` `ok(...)` envelope, `snake_case`:
1. `GET /api/v1/execution/live-disclaimer` (`200`, JWT): `{ version, sha256, title_en, title_es, body_en, body_es, required_clauses: [{ key, label_en, label_es }] }`
2. `GET /api/v1/execution/deployments/{id}/live-preflight?target_account_ref=&target_broker_symbol=` (`200`, JWT, `404` cross-tenant): `{ deployment_id, target_account_ref, target_broker_symbol, ready, required_warmup_bars, available_bars, blocking_reasons, checks: list[{ key, label, passed, reason, detail }] }`
3. `POST /api/v1/execution/deployments/{id}/promote-live` (`200`, JWT, Spec 003 backward-compatible): adds optional `target_account_ref`, `target_broker_symbol`, `max_consecutive_losses` (default 5, 1..50), `allow_min_lot_floor_override` (default false), `disclaimer_acceptance: { disclaimer_version, disclaimer_sha256, accepted_clauses, acknowledged_account_ref } | null` (required when `expected_trade_mode == "real"`).
4. `POST /api/v1/execution/deployments/{id}/resume-live` (`200`, JWT, `404` cross-tenant): returns `{ deployment: DeploymentOut }`.
5. `DeploymentOut` additive fields: `source_demo_account_ref`, `requires_manual_resume`, `live_disclaimer_version`, `live_disclaimer_accepted_at`, `live_max_consecutive_losses`.
6. `GET /api/v1/journal/internal/trades/by-position?user_id=&account_ref=&position_id=` (`200` / `404`, `X-Service-Key`): returns `{ trade: TradeOut }`.

## 6. Locked Decisions (aligned with Backend Spec 018 — approved 2026-12-21)

- **R1 [LOCKED]:** `LIVE REAL` shares `step_managed_broker` parity with `MT5 DEMO`; UI displays identical `DeploymentPositionsTable` and `DeploymentParityCard`.
- **R2 [LOCKED]:** `LivePromotionModal.vue` supports cross-account Demo → Real promotion with broker symbol mapping and displays `sourceDemoAccountRef` lineage on the active `LIVE REAL` card.
- **R3 [LOCKED]:** Canonical EN/ES legal risk disclaimer rendered from backend `GET /live-disclaimer`; all 4 clauses + exact `LIVE {target_account_ref}` phrase required before promoting to `real`.
- **R4 [LOCKED]:** 8-check live preflight must pass before promoting (showing sample-size progress and `unpricedClosuresCount`); `allowMinLotFloorOverride` is disabled/hidden for `real` accounts; breached `LIVE REAL` deployments (and any sibling `LIVE` bots paused on account disarm) display `requiresManualResume` warning and require explicit manual **`Resume Live`**.

## 7. Open Questions

- None blocking implementation (`R1–R4` approved `2026-12-21`).

## 8. Done when (Acceptance Criteria)

1. User can open `LivePromotionModal.vue` from an eligible `MT5 DEMO` deployment, select a `real` MT5 account (distinct from `sourceDemoAccountRef`) and broker symbol alias, inspect all 8 live preflight checks (with sample-size progress and `unpricedClosuresCount`), configure the live mandate (`maxConsecutiveLosses`, with `allowMinLotFloorOverride` hidden/disabled on `real`), review the EN/ES legal disclaimer from the backend, check all 4 clauses, type `LIVE {target_account_ref}`, and promote.
2. Promote button remains disabled if any preflight check fails, any clause is unchecked, or consent phrase mismatches; stale disclaimer (`409 DISCLAIMER_VERSION_MISMATCH`) triggers refetch and resets clause checkboxes.
3. `DeploymentPanel.vue` displays `LIVE REAL` badge, `sourceDemoAccountRef` lineage, `liveDisclaimerVersion`, `requiresManualResume` banner (including sibling `LIVE` pauses after account disarm) + **`Resume Live`** button, `DeploymentPositionsTable`, and `DeploymentParityCard` (with `unpricedClosuresCount` visibility when `> 0`).
4. Full EN/ES i18n parity, Spec `011` glossary entries (`live_risk_disclaimer`, `allow_real_execution`, `no_auto_resume`), and `Mt5BridgeSetupSteps.vue` `AllowRealAccountExecution` guidance are in place.
5. `npx vitest run`, `npx nuxi typecheck`, and `npm run build` pass with zero errors and zero `$fetch` / `useApiClient(` calls inside `.vue` files.
