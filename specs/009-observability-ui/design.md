# 009 — Observability & Activity Audit UI (frontend design)

- **Status:** draft
- **Date:** 2026-12-17
- **Backend (source of truth):** `Trading-bot-backend/specs/009-observability-and-audit-trail/design.md`

## Intent

Give traders and support two practical Level 1 observability tools backed directly by backend Spec 009—without any external monitoring SaaS or extra infrastructure:
1. **Instant Error Trace Correlation:** capture the backend `X-Request-ID` / `ErrorResponse.request_id` in `useApiClient.ts` and display a copyable support trace ID on unexpected/5xx error banners so users can report incidents unambiguously.
2. **Account Activity & Security Audit Log:** provide a read-only paginated timeline of the user's own `audit_events` (sign-ins, password resets, MT5 ingest token creation/revocation, and future live-trading mandate/halt actions).

Also document the **Level 2 Production Decision** (Sentry / GlitchTip Nuxt plugin) to activate upon Linux/Docker production deployment.

## Goals

**Level 1 (To Develop Now)**
- **`composables/useApiClient.ts` trace capture:**
  - Extend `ApiError` with `public readonly requestId: string | null = null` (backwards-compatible optional parameter).
  - Read `X-Request-ID` from HTTP response headers (via `ofetch` response/error hooks) and fall back to `ErrorResponse.request_id` in the JSON body (including `readBlobError` for binary downloads).
  - Preserve `requestId` across single-flight 401 refresh retries so the thrown `ApiError` carries the failing response's trace ID.
- **Copyable Trace ID on Error Banners (`components/Common/AppErrorBanner.vue`):**
  - Render clear, human-readable error messaging (i18n `en` / `es`, never raw stacktraces or internal service names) plus a compact monospace `Trace ID: <requestId>` chip with a one-click Copy button and "Copied" confirmation on `5xx` / `INTERNAL_ERROR` / unexpected errors (and optionally collapsible details on `4xx` when `requestId` is present).
  - Surface `AppErrorBanner` in shared layouts and feature error states (`journal`, `analytics`, `mt5-connection`, `auth`, `audit`).
- **Feature `features/audit/` (Account Security & Activity Log):**
  - Follow `.agents/rules/architecture.md` layers: `types/`, `api/auditApi.ts`, `stores/audit.ts`, `composables/useAuditEvents.ts`, `components/AuditEventTable.vue`, `index.ts`.
  - Route (e.g. `/activity` or `/settings/security` linked from `AppSidebar` / `AppHeader` user menu) displaying paginated `audit_events` (`page`, `page_size`, filters by `action`, `service`, `outcome`, date range) using `AppBadge` (`success`, `danger`, `warning`), human-readable action labels, sanitized device/IP summary, and copyable `requestId`.
  - Explicit loading skeleton, `AppEmptyState` ("No security or account activity recorded yet"), and `AppErrorBanner` on failure.

**Level 2 (Documented Production Decision — NOT Implemented in Level 1)**
- **Sentry / GlitchTip Nuxt 3 plugin** (`plugins/sentry.client.ts` gated by `NUXT_PUBLIC_SENTRY_DSN`):
  - Captures unhandled Vue component errors, router navigation failures, and `5xx` `ApiError` instances.
  - Strict `beforeSend` scrubbing: strips `Authorization` headers, `localStorage` refresh tokens, email addresses, and sensitive form inputs.
  - Attaches `tags.request_id` (`ApiError.requestId`) and sanitized `user.id` (UUID only) so frontend crashes link directly to backend logs and traces.

## Non-goals

- Shipping Sentry/GlitchTip packages or DSN configuration in Level 1 local development.
- Building an admin multi-tenant audit console in the initial trader UI (admin endpoint exists on backend; UI admin view can follow when an admin panel spec is opened).
- Displaying real-time streaming log tails or raw backend exception tracebacks in the browser.
- Polling `/api/v1/audit/events` continuously in the background (load on route visit / manual refresh).

## Anti-goals

- Leaking JWTs, refresh tokens, or raw API responses inside error banners or Level 2 error reports.
- Bypassing `useApiClient()` or calling `$fetch` directly inside `features/audit/`.
- Rendering invented/placeholder audit events when the backend is unavailable.

## Decisions (recommended defaults locked 2026-12-17)

1. **Navigation placement & proxy:** Mount the Activity / Audit Log at `/activity`, linked from the `AppHeader` user menu and `AppSidebar` footer, with `nuxt.config.ts` devProxy `/api/v1/audit` → `NUXT_AUDIT_URL` (`http://localhost:8010`).
2. **Trace ID visibility:** Always show the copyable Trace ID chip on `5xx` / `INTERNAL_ERROR` in `AppErrorBanner`, and provide a subtle muted copyable ID inside a details toggle on `4xx` errors.

## Done when

1. `useApiClient()` attaches `ApiError.requestId` from `X-Request-ID` / `ErrorResponse.request_id` (including blob responses), verified by Vitest unit tests.
2. Triggering an unexpected `500` or `INTERNAL_ERROR` displays `AppErrorBanner` with a working copyable Trace ID and zero raw stacktrace leakage.
3. A signed-in user opens the Activity / Audit Log view, sees their own paginated `audit_events` from `GET /api/v1/audit/events`, filters by outcome/action, and views empty/error states cleanly in both `en` and `es`.
4. `vue-tsc`, `nuxt build`, and `vitest run` pass with zero Level 2 Sentry runtime dependencies required in Level 1.
