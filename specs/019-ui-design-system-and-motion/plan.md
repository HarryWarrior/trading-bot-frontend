# 019 — Institutional UI Design System, `transitions.dev` Motion & Atmospheric Trading Visuals Implementation Plan

**Goal:** Standardize `trading-bot-frontend` on `transitions.dev` motion tokens/recipes, a 4-tier layered glass system, ambient lighting, full-screen trading-chart canvas, 8-point grid, typographic scale, and strategy trading-chart visuals.
**Architecture:** Pure CSS token & recipe layer (`assets/css/transitions.css`) loaded ahead of `assets/css/main.css` and paired with Tailwind semantic typography/spacing tokens, `AppAmbientBackground.vue`, upgraded `components/Common/App*`, and deterministic SVG trading-chart visuals in `features/strategies/`.
**Spec:** `specs/019-ui-design-system-and-motion/design.md`

## Global constraints

- Zero `Math.random` outside `AppInput.vue` (`no-random-data.spec.ts`).
- All `<App*>` components registered in `components/Common/` (`component-registration.spec.ts`).
- Preserve `:user-email="user?.email"` and `{{ userEmail }}` (`appHeaderEmail.spec.ts`) and all existing `data-testid` hooks.
- Every motion rule ships `@media (prefers-reduced-motion: reduce)` guards.
- Sequential verification on `harrylab-dell` (`npx vitest run` → `npx nuxi typecheck` → `npm run build`).

---

### Task 1: Motion tokens, glass layers, typography & ambient trading visual
- Create: `public/images/trading-charts-ambient.png`, `assets/css/transitions.css`, `components/Common/AppAmbientBackground.vue`
- Modify: `nuxt.config.ts`, `tailwind.config.js`, `assets/css/main.css`

### Task 2: Upgrade shared `components/Common/App*` primitives
- Modify: `AppButton.vue`, `AppInput.vue`, `AppModal.vue`, `AppConfirmDeleteModal.vue`, `AppHeader.vue`, `AppSidebar.vue`, `AppMetricCard.vue`, `AppThemeToggle.vue`, `AppTooltip.vue`, `AppSkeleton.vue`, `AppPagination.vue`, `AppBadge.vue`, `AppEmptyState.vue`

### Task 3: Upgrade layouts, landing, auth & top-level pages
- Modify: `app.vue`, `layouts/default.vue`, `layouts/auth.vue`, `pages/index.vue`, `features/auth/components/AuthShell.vue`, `pages/journal.vue`, `pages/trades.vue`, `pages/mt5.vue`, `pages/upload.vue`, `pages/activity.vue`

### Task 4: Strategy trading-chart visuals
- Create: `features/strategies/components/StrategyChartVisual.vue`
- Modify: `features/strategies/components/StrategyPresetSelector.vue`, `features/strategies/components/StrategyCatalogPanel.vue`

### Task 5: Unit tests, verification & documentation
- Create: `tests/unit/designSystem.spec.ts`
- Modify: `.agents/rules/ui-standards.md`, `specs/README.md`, `docs/features-catalog.md`, `docs/CHANGELOG.md`
- Verify: `npx vitest run`, `npx nuxi typecheck`, `npm run build`
