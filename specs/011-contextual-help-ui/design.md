# 011 — Contextual Help, Tooltips & Interactive Tutorials UI (frontend design)

- **Status:** draft
- **Date:** 2026-12-17
- **Backend (source of truth):** `Trading-bot-backend/specs/011-contextual-help-and-tutorials/design.md`

## 1. Intent

Give both novice and quantitative traders instant, jargon-free explanations of trading metrics, risk parameters, and MT5 bridge setup steps directly next to the controls they are using—across `/strategies`, `/mt5`, `/analytics`, and `/journal`—without leaving the page or adding backend microservice complexity.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Shared primitive `components/Common/AppHelpTooltip.vue`:** lightweight, accessible (`aria-label`, keyboard `Enter`/`Escape`, hover + tap support) tooltip/popover accepting typed props (`title`, `summary`, optional `formula`, optional `learnMoreTopicId`) with **zero imports from `features/`**.
- **Pluggable feature module `features/help/`:**
  - Strongly typed bilingual (`en` / `es`) glossary & field tutorial registry covering `/strategies`, `/mt5`, `/analytics`, and `/journal`.
  - Searchable **Glossary & Quick-Reference Drawer** (`HelpGlossaryDrawer.vue`).
  - Interactive **Step-by-Step Walkthrough Tour** (`HelpTutorialTour.vue`) per route (`strategies`, `mt5`, `analytics`, `journal`) with Next / Previous / Skip / Restart controls and graceful anchor fallback if a target element is not currently mounted.
  - Persistent user dismissal/completion state in `localStorage` (behind a thin persistence adapter so `auth` preferences sync can plug in later without touching components).
- **Cross-page adoption:** wire tooltips & "Page Guide" launch buttons into `/strategies` (`003`, `010`, `012`), `/mt5` (`002`), `/analytics` (`001`), and `/journal` (`001`, `004`).

**Non-goals**
- Making HTTP calls to a backend help CMS in v1.
- Rendering unsanitized HTML (`v-html`) from external sources.
- Blocking interactive inputs behind mandatory full-screen onboarding overlays on first login.

**Anti-goals**
- Importing `features/help/` inside `components/Common/AppHelpTooltip.vue` (violates `.agents/rules/architecture.md`).
- Hardcoding English-only explanations when the user switches the app locale to Spanish (`es`).
- Crashing or displaying raw translation keys when a topic ID or DOM tour anchor is missing.

## 3. Constraints

- **Layering (`.agents/rules/architecture.md`):**
  - `components/Common/AppHelpTooltip.vue` is purely presentational and uses props/events only (no `features/` imports).
  - `features/help/` follows `types/ -> stores/ -> composables/ -> components/ -> index.ts` (`components/` prefix `Help*`).
- **Accessibility & UX:** Keyboard-navigable, mobile-friendly tap toggle (not hover-only), `z-index` safe inside drawers/modals (`010`, `012`).
- **i18n:** Complete `en` and `es` parity for every glossary entry, tooltip, and walkthrough step.

## 4. Approaches

1. **Pure-Vue `features/help/` typed registry + `AppHelpTooltip.vue` primitive + `localStorage` persistence (Chosen):**
   - *Pros:* Zero third-party tour library bloat/licensing risk, full Nuxt 3 / Tailwind styling parity, strict TypeScript topic-ID checking, zero backend dependency.
   - *Cons:* Requires maintaining step anchor `data-help-id` attributes on target views.
2. **Adopt `driver.js` / `shepherd.js` third-party tour dependency:**
   - *Pros:* Pre-built spotlight positioning.
   - *Cons:* Extra bundle/DOM mutation outside Vue reactivity and styling overrides for dark/light theme. *Rejected (re-evaluate only if spotlight positioning becomes complex).*

## 5. Design

- **Shared UI (`components/Common/AppHelpTooltip.vue`):**
  - Props: `title: string`, `body: string`, `example?: string`, `topicId?: string`, `placement?: 'top' | 'bottom' | 'left' | 'right'`.
  - Emits: `learn-more(topicId: string)` so parent pages/composables can open `features/help` glossary drawer directly to that entry.
- **Feature `features/help/`:**
  - `types/help.ts`: `HelpLocaleCopy` (`en`, `es`), `HelpTopicEntry` (`id`, `category`, `title`, `summary`, `whyItMatters`, `formulaOrExample`), `TutorialStep` (`id`, `targetSelector`, `title`, `body`), `TourRouteKey` (`'strategies' | 'mt5' | 'analytics' | 'journal'`).
  - `data/glossary.ts` & `data/tours.ts`: typed EN/ES entries covering:
    - `/strategies`: `sl_mode`, `target_rr`, `be_trigger_r`, `trail_mode`, `max_spread_to_sl_ratio`, `is_oos_split`, `embargo_bars`, `expectancy_r`, `sqn`, `quantifiability_score`, `in_sample_bias`.
    - `/mt5`: `ingest_token`, `allow_webrequest`, `ea_heartbeat`, `hedging_ticket`.
    - `/analytics`: `profit_factor`, `max_drawdown`, `sharpe_sortino`, `hourly_edge`.
    - `/journal`: `round_trip`, `r_multiple`, `behavioral_leaks`, `evidence_grounding`.
  - `stores/help.ts`: tracks `activeTour`, `currentStepIndex`, `completedTours`, `isGlossaryOpen`, `selectedTopicId`.
  - `composables/useContextualHelp.ts`: public surface exported from `features/help/index.ts`.
  - `components/HelpTutorialTour.vue`, `components/HelpGlossaryDrawer.vue`.

## 6. Decisions (recommended defaults locked 2026-12-17)

1. **First-visit tour behavior:** Show a subtle dismissible, non-blocking chip/banner on first visit per route, paired with an always-available `?` Help trigger in the header/page toolbar.
2. **Tour persistence:** Persist completed/dismissed tour state and glossary state in browser `localStorage` for v1 (aligned with backend `011` decision).

## 7. Done when

1. `AppHelpTooltip.vue` renders cleanly via keyboard and click/hover with zero imports from `features/`.
2. Every target route (`/strategies`, `/mt5`, `/analytics`, `/journal`) exposes contextual tooltips and a working step-by-step tour + searchable glossary in both `en` and `es`.
3. Dismissing or completing a tour persists across page reloads without blocking any trading control if an anchor is absent.
4. `vue-tsc`, `nuxt build`, and Vitest unit tests (help store state, missing-topic fallback, EN/ES dictionary completeness) pass.
