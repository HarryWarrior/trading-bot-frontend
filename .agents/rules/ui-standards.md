# UI standards

Institutional dark-first design system built on **6 visual pillars** + **`transitions.dev` motion tokens** (Spec `019`).
Always reuse `components/Common/App*` — catalog: `docs/architecture.md`.

## Visual Architecture (Spec 019)

1. **Visual hierarchy:** 3 elevation & attention tiers — Tier 1 (P&L KPIs, live execution status, primary CTA), Tier 2 (charts, strategy cards, data tables), Tier 3 (metadata, tooltips, secondary nav).
2. **8-point spatial grid:** all layout spacing uses multiples of **8 px** (`8, 16, 24, 32, 48, 64` → Tailwind `2, 4, 6, 8, 12, 16`; `4 px` half-steps only for micro chips/badges). Header height `h-16` (64 px), sidebar `w-64` (256 px), cards `p-4` / `p-6`, grids `gap-4` / `gap-6`.
3. **Typographic scale:** use Tailwind semantic scale (`text-display`, `text-page-title`, `text-section-title`, `text-card-title`, `text-kpi`, `text-body`, `text-caption`, `text-micro`) with Inter (UI) and JetBrains Mono + `.tabular-nums-mono` (`tabular-nums`) for all financial numbers so values never jitter.
4. **Full-screen trading-chart canvas:** `<AppAmbientBackground>` renders `/images/trading-charts-ambient.svg` full-bleed on `landing` and `auth`, and subtly behind the `workspace` shell (`layouts/default.vue`).
5. **Layered glass (`assets/css/main.css`):**
   - `.glass-canvas` — shell surfaces (`AppHeader`, `AppSidebar`)
   - `.glass-surface` / `.dub-card` — cards, KPIs, panels
   - `.glass-elevated` — dropdowns, popovers, tooltips, auth card, active strategy cards
   - `.glass-overlay` — modals (`AppModal`), confirmations, drawers
6. **Ambient light:** GPU-composited radial glow orbs in `<AppAmbientBackground>` (`pointer-events-none`) behind glass layers; never obstruct chart or table contrast.

## Motion (`transitions.dev` — `assets/css/transitions.css`)

- Never use `transition-all` on interactive buttons or inputs; animate explicit properties using `--motion-*` tokens.
- Use scoped `t-*` recipes: `.t-press` / `.t-press--icon` (buttons), `<Transition name="t-modal">` + `.t-modal-panel` (modals), `<Transition name="t-dropdown">` + `data-origin` (dropdowns), `.t-icon-swap` (Sun/Moon, Eye/EyeOff), `.t-tooltip`, `.t-error-shake` (validation error), `.t-number-pop` (KPI updates), `.t-skeleton` (loading shimmer).
- Every motion primitive MUST preserve `@media (prefers-reduced-motion: reduce)` guards.

## Buttons (`AppButton`)

| Action | Variant | Lucide icon | Behavior |
|---|---|---|---|
| Add / create | `primary` | `Plus` / `Upload` | Opens create modal or upload |
| Delete | `danger` | `Trash2` | **Always** `AppConfirmDeleteModal` first |
| Edit | `secondary` | `Pencil` | Inline or modal edit |
| Filter / search | `subtle` | `Search` / `SlidersHorizontal` | Toggles filters |
| Loading | `loading` prop | `Loader2` spinner | Disables the button |

## Lists and data

- Collections use `AppPagination` (← →, "Page X of Y", sizes 10/20/50/100) backed by the backend pagination contract.
- Search inputs debounce **300 ms** before calling the API.
- Async states: `AppSkeleton` (`.t-skeleton`) while loading (no layout flash), `AppEmptyState` when empty (with CTA), visible `AppErrorBanner` with retry on failure.

## Financial display

- P&L: green with `+` for profit, red with `−` for loss, USD formatted, 2 decimals, `.tabular-nums-mono`.
- Trend icons: `TrendingUp` / `ArrowUpRight` (positive), `TrendingDown` / `ArrowDownRight` (negative).
- Trade status badges: WINNER emerald, LOSER rose, BREAK_EVEN slate.
- Every financial metric has an `AppTooltip` or `AppHelpTooltip` with its definition.
- Strategy cards display deterministic `<StrategyChartVisual>` candlestick schematics (no fabricated numbers or `Math.random`).

## Forms

- `AppInput` with label, hint, error (triggers `.t-error-shake`), and password fields always include the `t-icon-swap` Eye/EyeOff toggle.
- File upload: drag & drop zone, `.csv`/`.xlsx` only, ≤ 10 MB, validated before sending.

## Icons, theme, i18n, layout

- Icons strictly from Lucide (`lucide-vue-next`) — no raw emojis in chrome or cards.
- Dark theme via `useTheme`; colors from Tailwind tokens, no hard-coded hex in components.
- All visible text through `useI18n` (en/es).
- Responsive: mobile single column; tablet 2–3 KPI columns; desktop 5 KPI columns.
- Accessible focus rings (`focus-visible:ring-2`).
