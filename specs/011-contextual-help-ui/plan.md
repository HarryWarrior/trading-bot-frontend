# 011 — Contextual Help, Tooltips & Interactive Tutorials UI Implementation Plan

**Goal:** Deliver a reusable, bilingual (`en` / `es`) contextual help system across `/strategies`, `/mt5`, `/journal` (analytics), and `/trades` (journal) with an accessible `AppHelpTooltip.vue` primitive, a searchable `HelpGlossaryDrawer`, an interactive non-blocking `HelpTutorialTour`, a dismissible `HelpFirstVisitBanner`, a persistent `?` header trigger, and `localStorage` persistence.
**Architecture:** Pure presentational primitive `components/Common/AppHelpTooltip.vue` (zero imports from `features/`), self-contained `features/help/` module (`types/ -> data/ -> utils/ -> stores/ -> composables/ -> components/ -> index.ts`), Pinia `useHelpStore` registered with `resetUserStatePlugin`, and `layouts/default.vue` integration via `AppHeader`'s `#actions` slot.
**Tech Stack:** Nuxt 3, Vue 3 (`<script setup lang="ts">`), TypeScript strict, Pinia, Tailwind CSS, Lucide icons (`lucide-vue-next`), Vitest + Vue Test Utils + happy-dom.
**Spec:** `specs/011-contextual-help-ui/design.md` (approved 2026-12-17) · Backend: `Trading-bot-backend/specs/011-contextual-help-and-tutorials/design.md`

## Global constraints

- Hexagonal / layering rule: `components/Common/AppHelpTooltip.vue` NEVER imports from `features/` and NEVER uses `v-html`.
- `components/Common/` primitive check: every `<AppX>` tag in templates must resolve to `components/Common/`.
- `no-random-data.spec.ts`: never use `Math.random` outside `components/Common/AppInput.vue`.
- `resetUserStatePlugin`: `useHelpStore` defines clean initial state and a `reset()` action compatible with `resetUserStores()`.
- English only in code, identifiers, and translation keys; full `en` / `es` parity via `useI18n`.
- Safe fallbacks: missing `topicId` or unmounted DOM tour `targetSelector` must never crash or render raw translation keys.
- Route mapping note: `/journal` renders `AnalyticsDashboard` -> `'analytics'` tour (and `/analytics` also resolves to `'analytics'`); `/trades` renders `TradesPanel` -> `'journal'` tour.

---

### Task 1: Shared primitive `AppHelpTooltip.vue` & `features/help/` data layer

**Files:**
- Create: `components/Common/AppHelpTooltip.vue`
- Create: `features/help/types/help.ts`
- Create: `features/help/data/glossary.ts`
- Create: `features/help/data/tours.ts`
- Create: `features/help/utils/helpPersistence.ts`

**Interfaces:**
- Produces:
  - `<AppHelpTooltip>` with `title`, `body`, `formula?`, `example?`, `topicId?`, `placement?`, `learnMoreLabel?` props and `learn-more(topicId: string)` emit, keyboard `Enter`/`Space`/`Escape`, hover + click/tap toggle, outside-click dismiss, and `z-[80]` layering.
  - Complete bilingual `HELP_GLOSSARY` covering all 23 topics across `strategies` (11), `mt5` (4), `analytics` (4), and `journal` (4).
  - Complete bilingual `HELP_TOURS` for `strategies`, `mt5`, `analytics`, and `journal` plus `resolveTourRouteKey(path)`.
  - `HelpPersistenceAdapter` + `localStorageHelpPersistence` (`tb.help.v1`).

- [x] **Step 1:** Create `components/Common/AppHelpTooltip.vue`.
- [x] **Step 2:** Create `features/help/types/help.ts`, `data/glossary.ts`, `data/tours.ts`, and `utils/helpPersistence.ts`.

---

### Task 2: Help Pinia store, i18n messages, and `useContextualHelp` composable

**Files:**
- Create: `features/help/stores/help.ts`
- Create: `features/help/composables/messages.ts`
- Create: `features/help/composables/useContextualHelp.ts`
- Modify: `stores/i18n.ts`

**Interfaces:**
- Produces:
  - `useHelpStore` (`activeTour`, `currentStepIndex`, `completedTours`, `dismissedBanners`, `isGlossaryOpen`, `selectedTopicId`, `searchQuery`, `selectedCategory`) with persistence hydration/save and safe missing-topic fallback.
  - `helpMessages` (`en` and `es` parity) spread into `stores/i18n.ts`.
  - `useContextualHelp` composable exposing localized topic lookup, debounced/reactive glossary filtering, tour navigation, and banner state.

- [x] **Step 1:** Implement `stores/help.ts` with `HelpPersistenceAdapter` injection support and `reset()`.
- [x] **Step 2:** Implement `composables/messages.ts`, `composables/useContextualHelp.ts`, and wire `helpMessages` into `stores/i18n.ts`.

---

### Task 3: Help UI components and public barrel export

**Files:**
- Create: `features/help/components/HelpGlossaryDrawer.vue`
- Create: `features/help/components/HelpTutorialTour.vue`
- Create: `features/help/components/HelpFirstVisitBanner.vue`
- Create: `features/help/components/HelpHeaderTrigger.vue`
- Create: `features/help/index.ts`

**Interfaces:**
- Consumes: `useContextualHelp`, `useI18n`, `useRoute`, `App*` primitives, `lucide-vue-next`.
- Produces:
  - Searchable bilingual glossary drawer (`300ms` debounced search, category tabs, formula/example & why-it-matters callouts, `Escape` dismiss).
  - Non-blocking walkthrough popover/card (`Next`, `Previous`, `Skip`, `Restart`, `1 / N` counter, graceful centered/floating fallback when `targetSelector` is absent).
  - Subtle dismissible `HelpFirstVisitBanner` per route.
  - Always-available `?` `HelpHeaderTrigger` in the header.

- [x] **Step 1:** Build the four `Help*` components and `features/help/index.ts`.

---

### Task 4: Cross-page wiring, unit tests, verification, and docs closure

**Files:**
- Modify: `layouts/default.vue`
- Modify: `pages/strategies.vue`, `pages/mt5.vue`, `pages/journal.vue`, `pages/trades.vue`
- Modify: `features/strategies/components/{StrategyCatalogPanel.vue,BacktestRunPanel.vue,DeploymentPanel.vue}`
- Modify: `features/mt5-connection/components/{Mt5BridgeTokenPanel.vue,Mt5BridgeEaDownload.vue,Mt5BridgeSetupSteps.vue,Mt5BridgeAccountList.vue}`
- Modify: `features/analytics/components/{AnalyticsDashboard.vue,KpiGrid.vue,HourlyBars.vue}`
- Modify: `features/journal/components/TradesPanel.vue`
- Create: `tests/unit/help/{appHelpTooltip.spec.ts,helpStore.spec.ts,helpContent.spec.ts,helpWiring.spec.ts}`
- Modify: `docs/features-catalog.md`, `docs/CHANGELOG.md`, `specs/README.md`, `specs/011-contextual-help-ui/design.md`

- [x] **Step 1:** Wire `<HelpHeaderTrigger />`, `<HelpGlossaryDrawer />`, `<HelpTutorialTour />` into `layouts/default.vue`.
- [x] **Step 2:** Wire `<HelpFirstVisitBanner />`, `<AppHelpTooltip />`, and `data-help-id` tour anchors into `/strategies`, `/mt5`, `/journal`, and `/trades`.
- [x] **Step 3:** Add Vitest unit tests (`AppHelpTooltip`, `useHelpStore` persistence/re-hydration, missing-topic & missing-DOM-anchor fallbacks, strict EN/ES completeness, route mapping & cross-page wiring).
- [x] **Step 4:** Run `npx vitest run`, `npx nuxi typecheck`, and `npm run build`; update `docs/features-catalog.md`, `docs/CHANGELOG.md`, `specs/README.md`, and `specs/011-contextual-help-ui/design.md` (`done`).
