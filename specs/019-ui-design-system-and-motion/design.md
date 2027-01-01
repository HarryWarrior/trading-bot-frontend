# 019 — Institutional UI Design System, `transitions.dev` Motion & Atmospheric Trading Visuals (design)

- **Status:** done
- **Date:** 2026-12-29
- **Repos:** frontend (`trading-bot-frontend`) · backend counterpart: none (frontend design-system spec)
- **Related specs:** `020-multi-market-backtesting-ui` (drafted separately for multi-market strategy backtesting)

## 1. Intent

Elevate `trading-bot-frontend` from flat dark-mode SaaS cards with generic `transition-all duration-150` animations into a cohesive institutional-grade quantitative trading workstation built on six visual pillars plus standardized motion primitives from `transitions.dev`:

1. **Visual hierarchy** — clear 3-tier surface & attention elevation; migrate remaining emoji icons (`AppSidebar`, `pages/index.vue`, `AppConfirmDeleteModal`) to Lucide (`lucide-vue-next`).
2. **8-point spatial grid** — strict 8 px spacing rhythm (`8, 16, 24, 32, 48, 64 px`, 4 px half-step only for micro badges/controls) across layouts, headers (`h-16`), cards (`p-4` / `p-6`), and grids (`gap-4` / `gap-6`).
3. **Typographic scale** — semantic display/heading/body/caption/micro ramp in `tailwind.config.js` with `tabular-nums` on monospace financial metrics so live numeric updates never jitter.
4. **Full-screen trading-chart canvas** — bespoke dark institutional candlestick/trading-chart atmospheric backdrop (`public/images/trading-charts-ambient.png`) full-bleed on Landing and Auth, and ultra-subtle behind the Workstation shell (`layouts/default.vue`).
5. **Layered glass (`glass-canvas` → `glass-surface` → `glass-elevated` → `glass-overlay`)** — calibrated `backdrop-filter: blur() saturate()`, translucent dark/light fills, crisp 1 px hairline borders, and top inner specular edge highlight.
6. **Ambient light** — GPU-composited radial lighting layer (`AppAmbientBackground.vue`) behind glass surfaces, neutral slate/indigo/emerald in normal state, strictly `pointer-events-none` and `prefers-reduced-motion` compliant.
7. **`transitions.dev` motion tokens & recipes** — authentic `:root` scale (`--duration-*`, `--ease-*`, `--distance-*`, `--scale-*`, `--blur-*`), semantic `--motion-*` layer, and scoped `t-*` primitives (`t-press`, `t-modal`, `t-dropdown`, `t-icon-swap`, `t-tooltip`, `t-error-shake`, `t-panel-slide`, `t-skeleton`, `t-number-pop`) with built-in `prefers-reduced-motion` guards.
8. **Strategy trading-chart visuals** — deterministic regime-specific trading-chart SVG schematics (candlesticks + EMA / mean-reversion bands / session breakout box / custom DSL motif) inside `StrategyPresetSelector.vue` and `StrategyCatalogPanel.vue` (`StrategyChartVisual.vue`), strictly decorative/structural with zero fabricated numeric claims.

## 2. Goals, non-goals, anti-goals

**Goals**
- Single source of truth for motion tokens (`assets/css/transitions.css`) sourced directly from `Jakubantalik/transitions.dev` (`transitions-ds/_tokens.css` & core recipes).
- Multi-tier glassmorphism, ambient light, 8-point grid, and typographic scale applied across shared `components/Common/App*`, `layouts/default.vue`, `layouts/auth.vue`, `pages/index.vue`, auth shell, primary pages, and strategy cards.
- Every `<App*>` component preserves backwards-compatible props, slots, events, and test hooks (`data-testid`).
- Full dark and light theme legibility (WCAG AA contrast) and zero `prefers-reduced-motion` violations.
- All unit tests, `npx nuxi typecheck`, and `npm run build` pass.

**Non-goals**
- Changing backend APIs, Pinia store contracts, or Plotly / Lightweight Charts financial calculations.
- Multi-market strategy backtesting engine (tracked in Spec `020`).
- Adding paid `transitions.dev` Pro recipes or heavy JS animation runtimes (GSAP, Framer Motion).

**Anti-goals**
- Obscuring candlestick charts, P&L tables, or form controls with overly bright background imagery or excessive blur.
- Using `Math.random()` or fabricated equity numbers in strategy chart visuals (violates `no-random-data.spec.ts` and "real data only").
- Leaving `transition-all` on interactive buttons/inputs where it animates focus rings or layout properties.

## 3. Constraints

- `AGENTS.md` golden rules: shared UI lives strictly in `components/Common/App*` (`component-registration.spec.ts`); English identifiers/keys; i18n EN/ES parity; `no-random-data.spec.ts` clean.
- Feature branch `feat/019-ui-design-system` from `dev`; never push to `main` or `dev` directly.
- License compliance: `transitions.dev` free CSS tokens & recipes are permitted for unlimited personal and commercial production apps (no redistribution as a competing kit).

## 4. Research

| Candidate | URL | License | Fit | Verdict |
|---|---|---|---|---|
| `transitions.dev` (`transitions-ds` + core `t-*`) | https://github.com/Jakubantalik/transitions.dev | Free commercial/personal app use (MIT tooling, custom no-redistribution library license) | Pure CSS custom properties + `t-*` classes + `prefers-reduced-motion`; zero framework lock-in; native Vue 3 / Nuxt 3 fit | **Adopt** (tokens + core CSS recipes in `assets/css/transitions.css`) |
| `@vueuse/motion` / GSAP | — | MIT / Commercial | Adds JS runtime weight for standard UI states | Reject (overkill vs pure CSS primitives) |

## 5. Architecture & Design

- **`assets/css/transitions.css`**: Imported via `nuxt.config.ts` right before `assets/css/main.css`. Contains the `transitions-ds` primitive & semantic `--motion-*` `:root` scale, `prefers-reduced-motion` neutralizer, and scoped recipes (`t-press`, `t-modal`, `t-dropdown`, `t-icon-swap`, `t-tooltip`, `t-error-shake`, `t-panel-slide`, `t-skeleton`, `t-number-pop`).
- **`tailwind.config.js`**: Adds `./features/**/*.{js,vue,ts}` to `content`, semantic `fontSize` typographic scale (`display`, `page-title`, `section-title`, `card-title`, `body`, `caption`, `micro`), refined glass shadow & highlight utilities.
- **`assets/css/main.css`**: Defines the 4-tier layered glass system (`.glass-canvas`, `.glass-surface`, `.glass-elevated`, `.glass-overlay`, updating `.dub-card` to map onto `.glass-surface`), `.btn*` wired to `t-press` (explicit properties, no `transition-all`), and `.tabular-nums-mono`.
- **`public/images/trading-charts-ambient.png`**: Widescreen dark institutional candlestick & quantitative trading charts artwork.
- **`components/Common/AppAmbientBackground.vue`**: Full-screen background image + calibrated dark/light scrim + multi-orb ambient lighting layer supporting `variant: 'landing' | 'auth' | 'workspace'` and `tone: 'neutral' | 'emerald' | 'danger'`.
- **`components/Common/App*.vue`**: Upgraded to 8-pt grid, layered glass, typographic scale, Lucide icons, and `transitions.dev` hooks (`AppButton`, `AppInput`, `AppModal`, `AppConfirmDeleteModal`, `AppHeader`, `AppSidebar`, `AppMetricCard`, `AppThemeToggle`, `AppTooltip`, `AppSkeleton`, `AppPagination`, `AppBadge`, `AppEmptyState`).
- **`features/strategies/components/StrategyChartVisual.vue`**: Compact institutional SVG candlestick/trading-chart preview rendered inside `StrategyPresetSelector.vue` and `StrategyCatalogPanel.vue` rows (modeled by regime: `trend`, `mean_reversion`, `breakout`, `custom_dsl`, with real latest run outcome accent when available).

## 6. Done when

- `assets/css/transitions.css`, `assets/css/main.css`, `tailwind.config.js`, and `public/images/trading-charts-ambient.png` are integrated.
- All shared `components/Common/App*`, `layouts/default.vue`, `layouts/auth.vue`, `pages/index.vue`, `AuthShell.vue`, top-level pages, and strategy preset/catalog cards reflect the 6 pillars + `transitions.dev`.
- Unit tests (`npx vitest run`), `npx nuxi typecheck`, and `npm run build` all pass cleanly.
- `.agents/rules/ui-standards.md`, `specs/README.md`, `docs/features-catalog.md`, and `docs/CHANGELOG.md` are updated.
