# 004 — AI journal UI (frontend design)

- **Status:** draft
- **Date:** 2026-11-23 (updated 2026-11-25 with grounded AI journal & MCP UI design)
- **Backend (source of truth):** `Trading-bot-backend/specs/004-ai-journal/design.md`

## Intent

Show the journal the AI writes alongside the trader's executions, surface deterministic behavioral-leak analytics and `EvidenceStore` numeric citations so the user can trust every AI reflection, and let the user review entries and manage scoped API/MCP tokens cleanly.

## Goals

- **Feature `ai-journal` (`features/ai-journal/` + `/ai-journal` route):**
  - Journal entries linked to trades and trading days (title, body, setup/mistake/emotion/behavioral tags, `1..5` rating, attachment links).
  - Clear provenance and review workflow: `AppBadge` for source (`Human` vs `AI · <client>`) and status (`suggested | accepted | edited | rejected`), with 1-click Accept, inline Edit, Reject, and Revision History / Revert controls so human notes are never lost.
  - **Grounded behavioral leaks & `ShadowAccount` attribution:** render deterministic behavioral leak badges (`revenge_trading`, `overtrading`, `post_loss_sizing_anomaly`, `session_drift`) and missed/noise PnL attribution cards using `AppMetricCard` + `AppTooltip`, plus clickable `EvidenceStore` metric chips (`e1..eN`) verifying AI figures against real `analytics`.
  - **Ex-post lesson settlement:** display timestamped AI lessons/hypotheses alongside baseline metrics, observation progress, and settled post-lesson outcomes (`improved | regressed | neutral`).
- **API / MCP tokens & setup guide:**
  - Create personal API tokens with scope checkboxes (`journal:read`, `journal:write`, `analytics:read`) and optional expiry; plaintext shown once in a copyable reveal banner (matching `Mt5BridgeTokensPanel` UX), list active/revoked tokens with `lastUsedAt`, and revoke via `AppConfirmDeleteModal`.
  - Copyable MCP client connection guide for Streamable HTTP (`/api/v1/journal-ai/mcp`) and local `stdio` config snippets (Claude Desktop/Code, Antigravity, Cursor).
- **Dev proxy & navigation:**
  - `nuxt.config.ts` devProxy for `/api/v1/journal-ai` (`NUXT_JOURNAL_AI_URL`, default `http://localhost:8009`).
  - Sidebar navigation link in `AppSidebar.vue` plus deep-link/entry badge from `/trades` (`TradesPanel.vue`) to view or annotate a trade in the AI journal.

## Non-goals

In-app conversational chat with an LLM (deferred); any broker order-execution or deployment controls inside `/ai-journal`.

## Anti-goals

Allowing AI suggestions to overwrite or hide human-written notes; rendering ungrounded AI performance statistics without real `analytics` backing or explicit empty/error states; displaying plaintext API tokens after initial creation; using `Math.random` or mock demo entries.

## Open questions (aligned with backend)

1. Confirm primary route layout: dedicated `/ai-journal` page with tabs (**Journal & Review**, **Behavioral Leaks & Lessons**, **API & MCP Tokens**) plus quick trade links from `/trades` — or also mount an inline journal drawer on `/trades` in v1?
2. Confirm default AI entry state (`suggested` requiring 1-click Accept in UI vs immediate `accepted` with revert) and attachment links-only in v1 (matching backend Questions 2 & 3).

## Done when

After an AI client annotates trades via MCP or REST `/api/v1/journal-ai`, the user views grounded entries marked `AI · <client>` alongside deterministic behavioral-leak flags and `EvidenceStore` citations in `/ai-journal`, can accept/edit/reject/revert entries without losing human notes, sees settled lesson outcomes, and can issue/revoke scoped MCP API tokens with Vitest, `nuxi typecheck`, and `npm run build` green.
