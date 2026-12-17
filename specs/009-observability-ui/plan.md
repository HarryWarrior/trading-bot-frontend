# 009 — Observability & Activity Audit UI Implementation Plan

**Goal:** Capture backend `X-Request-ID` / `ErrorResponse.request_id` in `useApiClient`, render copyable Trace IDs in a shared `AppErrorBanner` across core features, and deliver the `/activity` user audit log (`features/audit/`).
**Architecture:** Extend `ApiError` and `useApiClient` in `composables/useApiClient.ts` to extract `X-Request-ID` headers and JSON `request_id` fallbacks (including blob errors and 401 refresh retries). Build a feature-agnostic `components/Common/AppErrorBanner.vue` driven by `composables/errorBanner.ts`, wire it into `journal`, `analytics`, `mt5-connection`, `auth`, `strategies`, and `audit`, and implement `features/audit/` following the `features/_template` hexagonal layers (`types/`, `api/`, `stores/`, `composables/`, `components/`, `index.ts`) backed by `GET /api/v1/audit/events`.
**Tech Stack:** Nuxt 3, Vue 3 (`<script setup lang="ts">`), TypeScript strict, Pinia, Tailwind CSS, Lucide icons (`lucide-vue-next`), Vitest.
**Spec:** `specs/009-observability-ui/design.md` · Backend: `Trading-bot-backend/specs/009-observability-and-audit-trail/design.md`

## Global constraints

- Hexagonal feature rule: only `features/audit/api/` imports `useApiClient`; snake_case DTOs never leak out of `api/`.
- `components/Common/AppErrorBanner.vue` never imports from `features/` and never leaks raw stacktraces or internal service URLs.
- `no-random-data.spec.ts`: never use `Math.random` outside `AppInput.vue`; unavailable data shows explicit empty/error/loading state.
- `resetUserStatePlugin`: `useAuditStore` resets cleanly on sign-out/user switch.
- English only in code, identifiers, and translation keys; user-facing text in `en` and `es` via `useI18n`.
- Read-only audit log loaded on route visit and manual refresh (no background polling).

## Review focus

- `ApiError.requestId` captures `X-Request-ID` (case-insensitive) and `ErrorResponse.request_id` across standard JSON responses, `getBlob` blob error responses, and single-flight 401 refresh retries.
- `AppErrorBanner` always shows the copyable Trace ID chip on `5xx`, `INTERNAL_ERROR`, or `status === 0`, and hides it behind a collapsible "Details" toggle on `4xx`.
- `auditApi.listAuditEvents` maps snake_case `AuditEventOut` and `Pagination` DTOs to camelCase and omits empty filter params.
- `useAuditStore` rejects invalid date ranges (`from > to`), resets to page 1 when filters change, ignores out-of-order responses, and resets on `resetUserStores()`.

---

### Task 1: `useApiClient` Trace ID (`requestId`) extraction

**Files:**
- Modify: `composables/useApiClient.ts`
- Test: `tests/unit/useApiClient.spec.ts`

**Interfaces:**
- Produces: `ApiError(code, message, status, details?, requestId = null)`

- [x] **Step 1:** Extend `tests/unit/useApiClient.spec.ts` with tests for `X-Request-ID` header extraction (case-insensitive), `ErrorResponse.request_id` JSON fallback, `getBlob` error `requestId` capture (header + JSON body), and 401 refresh retry `requestId` preservation.
- [x] **Step 2:** Extend `ApiError` and `useApiClient.ts` (`extractRequestId`, `readBlobError` preserving `response`, `onResponseError` hook, and retry preservation).
- [x] **Step 3:** Run `npx vitest run tests/unit/useApiClient.spec.ts` → PASS.

---

### Task 2: `AppErrorBanner` primitive and feature error wiring

**Files:**
- Create: `composables/errorBanner.ts`, `components/Common/AppErrorBanner.vue`
- Modify: `features/journal/{stores/journalTrades.ts,stores/journalImport.ts,components/TradesPanel.vue,components/UploadPanel.vue}`
- Modify: `features/analytics/{stores/analyticsDashboard.ts,components/AnalyticsDashboard.vue}`
- Modify: `features/mt5-connection/{stores/mt5Bridge.ts,stores/mt5Connection.ts,components/Mt5BridgeAccountList.vue,components/Mt5BridgeTokenPanel.vue,components/Mt5BridgeEaDownload.vue,components/Mt5ConnectionPanel.vue}`
- Modify: `features/auth/{stores/auth.ts,components/LoginForm.vue,components/RegisterForm.vue,components/ForgotPasswordForm.vue,components/ResetPasswordForm.vue,components/VerifyEmailForm.vue}`
- Modify: `features/strategies/{stores/strategies.ts,stores/killSwitch.ts}` and `pages/strategies.vue`
- Test: `tests/unit/appErrorBanner.spec.ts`

**Interfaces:**
- Consumes: `ApiError.requestId`, `ApiError.status`, `ApiError.code`, `useI18n`.
- Produces: `AppErrorBanner.vue` (`message`, `code`, `status`, `requestId`, `dismissible`, `retryable`, emits `dismiss`, `retry`).

- [x] **Step 1:** Implement `composables/errorBanner.ts` and `components/Common/AppErrorBanner.vue`.
- [x] **Step 2:** Wire `errorStatus` / `errorRequestId` and `<AppErrorBanner>` into `journal`, `analytics`, `mt5-connection`, `auth`, and `strategies`.
- [x] **Step 3:** Write `tests/unit/appErrorBanner.spec.ts` verifying 5xx/4xx trace visibility rules, stacktrace/URL sanitization, zero `features/` imports in `components/Common`, and feature error wiring.

---

### Task 3: `features/audit/`, `/activity` page, navigation, proxy & i18n

**Files:**
- Create: `features/audit/{index.ts,types/audit.ts,api/auditApi.ts,stores/audit.ts,composables/useAuditEvents.ts,composables/auditView.ts,composables/messages.ts,components/AuditEventTable.vue}`
- Create: `pages/activity.vue`
- Modify: `components/Common/AppHeader.vue`, `components/Common/AppSidebar.vue`, `nuxt.config.ts`, `stores/i18n.ts`
- Test: `tests/unit/audit/{auditApi.spec.ts,auditStore.spec.ts,auditUi.spec.ts}`

**Interfaces:**
- Consumes: `useApiClient().get('/audit/events', ...)`, `AppErrorBanner`, `AppBadge`, `AppSkeleton`, `AppEmptyState`, `AppPagination`, `AppButton`, `AppInput`.
- Produces: `auditApi`, `useAuditStore`, `useAuditEvents`, `AuditEventTable`, `/activity` route, `/api/v1/audit` devProxy.

- [x] **Step 1:** Create `features/audit/` types, `auditApi.ts`, `auditView.ts`, `messages.ts` (`en`/`es` parity including `errorBanner.*` and `nav.activity`), `stores/audit.ts`, `composables/useAuditEvents.ts`, `components/AuditEventTable.vue`, and `index.ts`.
- [x] **Step 2:** Create `pages/activity.vue`, add `/activity` links to `AppHeader.vue` user menu and `AppSidebar.vue` footer, configure `/api/v1/audit` devProxy (`NUXT_AUDIT_URL`, default `http://localhost:8010`) in `nuxt.config.ts`, and spread `auditMessages` in `stores/i18n.ts`.
- [x] **Step 3:** Add comprehensive tests under `tests/unit/audit/` and run `npx vitest run`.

---

### Task 4: Verification & documentation closure

**Files:**
- Modify: `docs/features-catalog.md`, `docs/CHANGELOG.md`, `specs/009-observability-ui/design.md`, `specs/README.md`

- [x] **Step 1:** Update `docs/features-catalog.md`, `docs/CHANGELOG.md`, `specs/009-observability-ui/design.md`, and `specs/README.md`.
- [x] **Step 2:** Run `npx vitest run`, `npx nuxi typecheck`, and `npm run build` → PASS.
