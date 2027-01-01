# 020 — Multi-Market & Multi-Symbol Strategy Backtesting UI Implementation Plan (Frontend)

**Goal:** Deliver a Multi-Market Backtesting workflow in `features/strategies/` with symbol readiness & 1-click MT5 sync, live batch polling, normalized `%` Plotly equity overlay + equal-weight composite, sortable cross-market comparison matrix, and 1-click Spec `010` inspection / Spec `016` MT5 Demo launch.
**Architecture:** Additive DTOs & API mappers in `features/strategies/types/` & `api/backtesterApi.ts`, reactive batch state + cancellable polling in `stores/strategies.ts` & `composables/useStrategies.ts`, modular `MultiMarketSymbolPicker.vue` & `MultiMarketComparisonPanel.vue` wired into `BacktestRunPanel.vue` & `pages/strategies/index.vue`.
**Spec:** `specs/020-multi-market-backtesting-ui/design.md`

## Global constraints

- Preserve 100% backward compatibility with single-symbol backtests and all existing Vitest suites.
- Strict EN/ES i18n parity (`features/strategies/composables/messages.ts`) and Spec `011` glossary entry (`multi_market_backtest`).
- Clear all batch state & polling timers in `resetUserStores()` and component unmount.
- Zero `Math.random` outside `AppInput.vue`.

---

### Task 1: Multi-market types, API adapter, store/composable & EN/ES i18n (TDD)
- Modify: `features/strategies/types/index.ts`, `api/backtesterApi.ts`, `stores/strategies.ts`, `composables/useStrategies.ts`, `composables/messages.ts`, `features/help/data/glossary.ts`
- Create: `tests/unit/strategies/multiMarketBacktestApi.spec.ts`

### Task 2: `MultiMarketSymbolPicker.vue` & `MultiMarketComparisonPanel.vue` + wiring (TDD)
- Create: `features/strategies/components/MultiMarketSymbolPicker.vue`, `features/strategies/components/MultiMarketComparisonPanel.vue`, `tests/unit/strategies/MultiMarketBacktestComponents.spec.ts`
- Modify: `features/strategies/components/BacktestRunPanel.vue`, `pages/strategies/index.vue`
- Verify: `npx vitest run`, `npx nuxi typecheck`, `npm run build`
