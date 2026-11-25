# 003 — Strategies, backtests, paper/live UI Implementation Plan

**Goal:** Deliver the `/strategies` workspace and global `HALT` kill switch in Nuxt 3 so users can version strategies, launch/inspect pessimistic backtests, run paper deployments, confirm an immutable `Mandate` to promote live, and audit `ClampEvent`s, `OrderCommand`s, `BrokerCapabilities`, and `BookMismatch` alerts.
**Architecture:** Feature module `features/strategies/` copied from `features/_template` with dedicated `api/` clients (`strategiesApi`, `backtesterApi`, `executionApi`, `bridgeMarketApi`) backed by `useApiClient`, Pinia stores registered with `resetUserStatePlugin`, `App*` primitives, Plotly.js equity curves, and a header-mounted global kill switch in `layouts/default.vue`.
**Tech Stack:** Nuxt 3, Vue 3 (`<script setup lang="ts">`), TypeScript strict, Pinia, Tailwind CSS, Lucide icons, Plotly.js, Vitest + Vue Test Utils.
**Spec:** `specs/003-strategies-ui/design.md` (approved 2026-11-25) · Backend: `Trading-bot-backend/specs/003-strategy-backtest-live/design.md`

## Global constraints

- Hexagonal feature rule: only `features/strategies/api/` imports `useApiClient`; snake_case DTOs never leak out of `api/`.
- `components/Common/` never imports from `features/`; any `<AppX>` tag in templates must exist in `components/Common/`.
- `no-random-data.spec.ts`: never use `Math.random` outside `AppInput.vue`; unavailable data shows explicit empty/error/stale state.
- `resetUserStatePlugin`: every user-scoped Pinia store resets cleanly on sign-out/user switch.
- English only in code, identifiers, and translation keys; user-facing text in `en` and `es` via `useI18n`.
- No path enables live trading without showing Mandate limits + requiring explicit confirmation; global `HALT` reachable from header with confirmation.

## Review focus

- DTO mappers handle nullable backtest metrics (`profitFactor`, `sharpe`, `maxDrawdownPct`) and `intraBarAmbiguous` counts accurately.
- `useStrategiesStore` and `useKillSwitchStore` reset cleanly via `resetUserStores()` and map errors via `ApiError.code`.
- Promotion to live stays disabled until `promotionGate.eligible === true` (unless explicit override toggle) and always opens the Mandate review/confirmation modal first.
- Stale market feed (`dataQuality.isStale === true`) and `BookMismatch` render explicit warning banners.
- Global `HALT` button in header opens confirmation modal before calling `executionApi.haltAll()`.

---

### Task 1: Dev proxy, `features/strategies/` scaffold, types, and `api/` clients

**Files:**
- Modify: `nuxt.config.ts`, `specs/003-strategies-ui/design.md`
- Create: `specs/003-strategies-ui/plan.md`, `features/strategies/{index.ts,types/index.ts,api/strategiesApi.ts,api/backtesterApi.ts,api/executionApi.ts,composables/messages.ts}`
- Modify: `stores/i18n.ts`
- Test: `tests/unit/strategies/strategiesApis.spec.ts`

**Interfaces:**
- Produces:
  - `nuxt.config.ts` devProxy routes `/api/v1/strategies` (`8006`), `/api/v1/backtester` (`8007`), `/api/v1/execution` (`8008`)
  - CamelCase view types (`StrategyTemplate`, `UserStrategy`, `StrategyVersion`, `BacktestRun`, `BacktestTrade`, `Deployment`, `Mandate`, `BrokerCapabilities`, `DataQuality`, `ExecutionEvent`, `KillSwitchStatus`)
  - `strategiesApi`, `backtesterApi`, `executionApi`

- [x] **Step 1:** Copy `features/_template` to `features/strategies`, update `nuxt.config.ts` devProxy.
- [x] **Step 2:** Write failing `tests/unit/strategies/strategiesApis.spec.ts` asserting snake_case → camelCase mapping for catalog/strategies, backtest runs/trades (incl. `ambiguousBarsCount`), deployments/Mandate/events, kill switch, and CSV candle upload `FormData`.
- [x] **Step 3:** Run `npx vitest run tests/unit/strategies/strategiesApis.spec.ts` → FAIL.
- [x] **Step 4:** Implement `types/index.ts`, `api/{strategiesApi,backtesterApi,executionApi}.ts`, and i18n `messages.ts` (`en`/`es` wired in `stores/i18n.ts`).
- [x] **Step 5:** Run `npx vitest run tests/unit/strategies/strategiesApis.spec.ts` → PASS.
- [x] **Step 6:** Commit `feat(strategies): api clients, view types, i18n, and dev proxy`.

---

### Task 2: Pinia stores (`strategies`, `killSwitch`) and composables (`useStrategies`, `useKillSwitch`, `useQuoteStream`)

**Files:**
- Create: `features/strategies/stores/{strategies.ts,killSwitch.ts}`, `features/strategies/composables/{useStrategies.ts,useKillSwitch.ts,useQuoteStream.ts}`
- Modify: `features/strategies/index.ts`
- Test: `tests/unit/strategies/{strategiesStore.spec.ts,killSwitchStore.spec.ts}`

**Interfaces:**
- Consumes: `strategiesApi`, `backtesterApi`, `executionApi`.
- Produces: `useStrategiesStore`, `useKillSwitchStore`, `useStrategies`, `useKillSwitch`, `useQuoteStream`.

- [x] **Step 1:** Write failing `strategiesStore.spec.ts` and `killSwitchStore.spec.ts` verifying loading/error state via `ApiError.code`, 300ms search debounce helper, promotion gate & Mandate submission, `haltAll` / `resumeAll` state updates, and `resetUserStores()` cleanup.
- [x] **Step 2:** Run `npx vitest run tests/unit/strategies/` → FAIL.
- [x] **Step 3:** Implement stores and composables, exporting public surface via `features/strategies/index.ts`.
- [x] **Step 4:** Run `npx vitest run tests/unit/strategies/` → PASS.
- [x] **Step 5:** Commit `feat(strategies): Pinia stores, quote stream, and composables`.

---

### Task 3: UI components, `/strategies` page, sidebar navigation, and global header `HALT`

**Files:**
- Create: `features/strategies/components/{StrategyCatalogPanel.vue,BacktestRunPanel.vue,DeploymentPanel.vue,MandateConfirmModal.vue,GlobalKillSwitchControl.vue}`, `pages/strategies.vue`
- Modify: `layouts/default.vue`, `components/Common/AppHeader.vue` (slot `#actions` so `components/Common` stays free of `features/` imports), `components/Common/AppSidebar.vue`
- Test: `tests/unit/strategies/strategiesUi.spec.ts`

**Interfaces:**
- Consumes: `useStrategies`, `useKillSwitch`, `useQuoteStream`, `App*` primitives, `plotly.js-dist-min`.

- [ ] **Step 1:** Write failing `strategiesUi.spec.ts` verifying: live promotion requires Mandate confirmation modal (`MandateConfirmModal`), ambiguous intra-bar count renders warning badge, `dataQuality.isStale` and `BookMismatch` banners appear when active, `GlobalKillSwitchControl` requires confirmation before triggering `haltAll()`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/strategies/strategiesUi.spec.ts` → FAIL.
- [ ] **Step 3:** Implement components (`AppMetricCard`, `AppTooltip`, `AppBadge`, `AppModal`, `AppButton`, `AppInput`, `AppEmptyState`, `AppSkeleton`), `/strategies` page, `AppSidebar` nav item, and `#actions` slot in `AppHeader` mounted from `layouts/default.vue`.
- [ ] **Step 4:** Run `npx vitest run` (including `component-registration.spec.ts` and `no-random-data.spec.ts`) → PASS.
- [ ] **Step 5:** Commit `feat(strategies): strategies page, Mandate modal, and global HALT control`.

---

### Task 4: Verification, typecheck, build, and docs closure

**Files:**
- Modify: `docs/features-catalog.md`, `docs/architecture.md`, `docs/CHANGELOG.md`, `specs/README.md`, `specs/003-strategies-ui/design.md`

- [ ] **Step 1:** Update `docs/features-catalog.md`, `docs/architecture.md`, `docs/CHANGELOG.md`, `specs/README.md`, and `specs/003-strategies-ui/design.md`.
- [ ] **Step 2:** Run `npx vitest run`, `npx nuxi typecheck`, and `npm run build` → PASS.
- [ ] **Step 3:** Commit `docs(strategies): update catalog, changelog, and spec 003 status`.

## Rulings

Deviations decided during execution: `Task N: <finding> — <decision> — <cost if wrong>`.
