# 015 — Guided Autonomous Strategy Discovery UI (frontend design)

- **Status:** draft
- **Date:** 2026-12-18
- **Backend (source of truth):** `Trading-bot-backend/specs/015-guided-strategy-discovery-agent/design.md`
- **Depends on:** [003](../003-strategies-ui/design.md) (`strategies` lifecycle), [009](../009-observability-ui/design.md) (`AppErrorBanner` with `requestId`), [010](../010-backtest-inspector-ui/design.md) (`BenchmarkSuite`, `CostSensitivityPanel`, `PeriodStabilityReport`), [011](../011-contextual-help-ui/design.md) (`AppHelpTooltip`), [014](../014-strategy-builder-ui/design.md) (`/strategies/builder` & JSON Export/Import)

## 1. Intent

Give traders a transparent, interactive **Strategy Discovery Lab** at `/strategies/discovery` where an autonomous discovery agent **first interviews the user with structured options** (never deciding everything unilaterally), lets the user review and approve the experimentation plan, optionally creates an isolated **Financial Sandbox Account**, runs multi-strategy experiments across templates, Spec `014` blueprints, and new composed `custom_dsl` rules (in fast worker mode or live Playwright browser mode), and presents a ranked leaderboard of surviving strategies with plain-language stakeholder verdicts and 1-click adoption into the trader's main account.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Dedicated Discovery Route (`/strategies/discovery`):** Accessible via CTA `"Autonomous Strategy Discovery"` on `/strategies` and `/strategies/builder` (never alters existing `/strategies` backtest flows).
- **Interactive 5-Step Guided Intake Wizard (`DiscoveryIntakeWizard.vue`):**
  - *Step 1 — Trading Style(s):* Selectable multi-choice cards (`Trend / TSMOM`, `Breakout`, `Mean Reversion`, `Session Liquidity Sweep`, `SMC BOS + FVG`, `Balanced Portfolio Mix`) with plain-language pros/cons and 2025–2026 empirical notes.
  - *Step 2 — Real MT5 Markets & Timeframes:* Checkboxes populated strictly from `availableMt5Symbols` (never hardcoded fake availability) + timeframe pills (`M15`, `H1`, `H4`, `D1`), showing an explicit empirical warning banner (`arXiv:2607.01550` & Cost/SL arithmetic) explaining why `M1`/`M5` are blocked/discouraged and `H1`/`H4` are recommended for FX trend.
  - *Step 3 — Risk & Exit Rules:* Selectable risk caps (`Max DD 5% | 10% | 15%`), risk per trade (`0.25%..1.0%`), and exit style cards highlighting why `Deferred Breakeven +1.5R` and `Wide 2.0x ATR Trail` outperform premature `1.0R` breakeven (`FL-05` vs `FL-15` empirical result).
  - *Step 4 — Search Scope, Sandbox & Runner Mode:* Toggles for `Templates`, `Starter Blueprints (7)`, `Compose New Custom DSL`, Trial Budget `M` (`10 / 20 / 40 / 60`), `Provision Isolated Sandbox Account` toggle, and Execution Driver (`Fast API Worker` vs `Visual Browser Mode (Playwright)`).
  - *Step 5 — Experiment Plan Review & Approval Gate:* Human-readable summary of exactly which families, symbols, timeframes, and trial budget `M` will run, plus estimated duration and an explicit **"Approve & Launch Discovery"** CTA.
- **Live Campaign Monitor (`DiscoveryCampaignMonitor.vue`):**
  - Real-time polling/SSE progress (`Trial k / M`), active family/symbol badge, cumulative `M` & honest `Deflated Sharpe Ratio (DSR)` transparency badge, `Pause / Resume / Cancel` buttons, and (when Browser Mode is selected) a collapsible live step trace & milestone screenshot viewer.
- **Quality-Diversity Leaderboard (`DiscoveryLeaderboardTable.vue`):**
  - Ranked table showing Strategy Name, Family, Source Badge (`Template | Blueprint | Custom DSL`), Trades (`Total / OOS`), Net Profit, PF, OOS Sharpe, `1.5x` Cost Return, Random-Anchor Check (`Pass | Fail | N/A`), Honest `DSR`, and Gate Verdict (`Qualified | Rejected: Costs | Rejected: OOS | Rejected: Sample | Rejected: Anchor`).
- **Candidate Verdict & Adoption Modal (`DiscoveryCandidateDetailModal.vue`):**
  - Opens with a **Non-Technical Stakeholder Verdict** ("Why it worked / what risks remain"), followed by full Spec `010` rigor metrics, and actions: **"Adopt to Main Account"**, **"Open in Custom Builder (`014`)"**, and **"Export JSON"**.
- **Deterministic Browser Automation Hooks (`data-testid`):** Add explicit, stable `data-testid` attributes to key controls across `/auth/register`, `/strategies`, `/strategies/builder`, and `/strategies/discovery` so Playwright browser automation never relies on brittle CSS or localized text selectors.
- **Full EN/ES i18n, Spec `011` `<AppHelpTooltip>`, and Spec `009` `AppErrorBanner`.**

**Non-goals**
- Running an LLM or backtest math inside the browser frontend.
- Allowing the discovery UI to promote candidates directly to `paper` or `live` without passing Spec `014` `promotion-readiness` in the main account.
- Editing existing `/strategies` or `/strategies/builder` workflows beyond adding non-intrusive navigation links and `data-testid` attributes.

**Anti-goals**
- Letting the wizard auto-skip intake questions or auto-launch without explicit user approval on Step 5.
- Hiding rejected trials or showing only the lucky best run without displaying `effective_trials_count = M` and `DSR`.
- Calling `$fetch` or `useApiClient()` directly inside `.vue` files (enforce `page -> composable -> store -> api -> useApiClient`).
- Displaying synthetic/placeholder backtest charts or mock candidates before backend trials complete.

## 3. Constraints

- **Architecture (`.agents/rules/architecture.md`):** Place feature module inside `features/strategies/` (or `features/discovery/` consuming `features/strategies/` public `index.ts`):
  - `pages/strategies/discovery.vue`
  - `types/discovery.ts`
  - `api/discoveryApi.ts`
  - `stores/discovery.ts`
  - `composables/useStrategyDiscovery.ts`
  - `components/Discovery*.vue` (`DiscoveryIntakeWizard.vue`, `DiscoveryCampaignMonitor.vue`, `DiscoveryLeaderboardTable.vue`, `DiscoveryCandidateDetailModal.vue`, `DiscoverySandboxAccountsCard.vue`)
- **UI & Design System:** Reuse `AppCard`, `AppButton`, `AppBadge`, `AppModal`, `AppEmptyState`, `AppPagination`, `AppErrorBanner` (`009`), and `<AppHelpTooltip>` (`011`).
- **Formatting & i18n:** Strict EN/ES parity in `i18n/locales/en.json` and `es.json`; USD `2 dp`, FX rates `4–5 dp`, `null` metrics as `—`.

## 4. Approaches

1. **Multi-Step Guided Intake Wizard + Live Campaign Monitor + Quality-Diversity Leaderboard inside `/strategies/discovery` (Chosen):**
   - *Pros:* Solves the exact user problem ("ask me preferences with options instead of deciding everything, then iterate autonomously toward profitable strategies"), keeps Spec `014` `/strategies/builder` clean and focused, and surfaces both plain-language verdicts and full institutional Spec `010` rigor.
   - *Cons:* Adds a new dedicated sub-route and 5 `Discovery*` components.
2. **Inline Chat Drawer inside `/strategies/builder`:**
   - *Pros:* No new route.
   - *Cons:* Cramped layout, poor visibility for multi-trial leaderboards, Quality-Diversity comparisons, and live browser screenshots. *Rejected.*

## 5. Design Highlights

- **Navigation:** Top action bar on `/strategies` (`pages/strategies/index.vue`) displays `"Autonomous Discovery Lab"` linking to `/strategies/discovery`, alongside `"Custom Strategy Builder"` (`/strategies/builder`).
- **Real MT5 Data Guard in Wizard Step 2:** If `availableMt5Symbols` is empty or lacks sufficient bars (`< 2,000`), Step 2 shows an inline action linking to `/mt5` ("Sync MT5 History First") instead of letting the user launch an empty campaign.
- **Browser Mode Visibility:** When `execution_driver` is `browser_playwright` or `hybrid_spotlight`, `DiscoveryCampaignMonitor.vue` displays a live step timeline (e.g., `"Provisioned sandbox account"`, `"Navigated /strategies/builder"`, `"Cloned session_sweep_reversal"`, `"Set BE=1.5R"`, `"Submitted Spec 010 backtest"`) with expandable milestone screenshots captured by the backend adapter.

## 6. Acceptance Criteria (UI)

1. User can configure preferences across Steps 1–4, cannot launch without reviewing/clicking **"Approve & Launch Discovery"** on Step 5, and sees clear warnings on `M1/M5` friction or `BE=1.0R`.
2. Sandbox account management card lets the user inspect/delete active `discovery_sandbox` accounts (max quota displayed clearly).
3. Live monitor shows `k / M` trial progress, cumulative `M`, honest `DSR`, and Pause/Resume/Cancel controls.
4. Leaderboard filters/sorts trials, distinguishes `Qualified` vs `Rejected (Cost / OOS / Drawdown / Sample / Anchor)`, and lets the user adopt any winner into their main account or open it in `/strategies/builder` (`014`).
5. Vitest unit/component tests, `nuxi typecheck`, `npm run build`, and EN/ES i18n checks pass cleanly with zero `$fetch` outside `api/`.

## 7. Open Decisions (aligned with Backend Spec 015)

- **D1:** Ship *Fast API Worker + Playwright Browser Mode* together in v1, OR Worker + Live UI Monitor in v1 and Browser Driver in v1.1?
- **D2:** Dedicated `strategy-discovery` (`8011`) microservice vs hosted module inside `strategies` (`8006`)?
- **D3:** Sandbox accounts persistent up to max `3` (manual delete) vs `30`-day auto-cleanup?
- **D4:** Default qualification thresholds (`min_oos_trades = 30`, `cost_1_5x_return_pct > 0`, `oos_sharpe >= 0.50`, `skill_percentile >= 70`, `random_anchor_passed = true`, `DSR < 0.95` warning banner)?
