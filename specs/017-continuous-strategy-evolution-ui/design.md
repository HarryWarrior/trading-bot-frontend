# 017 — Autonomous Strategy Self-Exploration & Continuous Improvement UI (frontend design)

- **Status:** draft
- **Date:** 2026-12-18
- **Backend (source of truth):** `Trading-bot-backend/specs/017-continuous-strategy-evolution/design.md`
- **Depends on:** [010](../010-backtest-inspector-ui/design.md), [011](../011-contextual-help-ui/design.md), [014](../014-strategy-builder-ui/design.md), [015](../015-guided-strategy-discovery-ui/design.md), [016](../016-broker-demo-execution-ui/design.md)

## 1. Intent

Give traders a transparent **Continuous Evolution Lab** (`/strategies/evolution`) where scheduled sandbox searches continually refine and stress-test strategy rules across symbols and timeframes, alert when active `MT5 DEMO` champions show decay (`Spec 016` `ParityDriftReport`), compare graduated Challengers against an explicit **Hurdle Rate** (e.g., `10% EA` CDT), and let the user adopt winning Challengers with 1 click into `/strategies` → `MT5 DEMO`.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Evolution Program Configurator:** Choose target symbols, timeframes (`H1`, `H4`, `D1`), weekly/weekend schedule, trial budget, max drawdown cap, and **Benchmark Hurdle Rate** (`10% EA` CDT default).
- **Pareto Frontier & MAP-Elites Archive View:** Visual scatter/table comparing `% EA (CAGR)`, `Max DD %`, `Cost 1.5x Return %`, `Honest Global DSR (M_global)`, `Correlation vs. Active Bots`, and a clear **`Beats CDT 10% EA`** badge.
- **Decay Alerts & Champion vs. Challenger Modal:** Side-by-side comparison of current Champion (`Spec 016` live/demo metrics) vs. Vault-verified Challenger, plain-language explanation of what changed (e.g., added `HigherTimeframeEMA(D1)` filter), and 1-click **"Adopt Challenger → Deploy to MT5 Demo"**.
- **Full EN/ES i18n, Spec `011` `<AppHelpTooltip>`, and Spec `009` `AppErrorBanner`.**

**Non-goals & Anti-goals**
- Never auto-deploying evolved challengers to `LIVE` real capital without human approval and `Spec 003` `Mandate`.
- Never hiding `M_global` or presenting non-Vault training scores as Vault-verified results.
- Never calling `$fetch` outside `api/`.

## 3. Open Decisions (aligned with Backend Spec 017)

- **D1:** Weekend-only default schedule vs. user-configurable overnight runs?
- **D2:** Confirm `10% EA` (`CDT 10% EA`) default hurdle benchmark UI card?
- **D3:** Manual 1-click Challenger adoption vs. optional `0.25%`-risk Shadow `MT5 DEMO` auto-launch?
- **D4:** `90`-day automatic Holdout Vault rotation vs. manual rotation?
