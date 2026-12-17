# 013 — Hybrid AI Strategies & Benchmark Suite UI (frontend design)

- **Status:** draft
- **Date:** 2026-12-17
- **Backend (source of truth):** `Trading-bot-backend/specs/013-hybrid-ai-strategies-and-benchmarking/design.md`

## 1. Intent

Give traders and quant builders transparent, honest visibility into **why** a strategy or AI model performs (or overfits) by surfacing Buy-and-Hold and Monte Carlo random benchmarks, transaction-cost break-even limits, multi-seed stability, feature drift, and a structured 4-slot **Hybrid AI Strategy Composer** uniting rules ([003](../003-strategies-ui/design.md)/[010](../010-backtest-inspector-ui/design.md)), Classical ML / Deep Learning / guarded RL ([006](../006-ml-lab-ui/design.md)), and point-in-time GenAI / TSFM context ([007](../007-investing-research-ui/design.md)) inside `/strategies` and `/ml-lab`.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Backtest Benchmark & Stress Suite (`features/strategies/`):**
  - Equity comparison chart (Plotly) overlaying **Strategy**, **Buy-and-Hold** (with matching fees), and **Random Policy Monte Carlo P5–P95** shaded confidence band + median curve.
  - `AppMetricCard` tiles for `Skill Percentile` (vs random distribution), `Exposure %`, `Turnover / 30d`, `Break-Even Friction Multiplier`, and `OHLCV Integrity` status `AppBadge`.
  - **Cost Sensitivity Table & Chart:** shows net return, cost drag (pp), and trade count across `0x / 1x / 1.5x / 2x / 3x` friction multipliers.
  - **Period Stability & Overfitting Audit Panel:** side-by-side `Train / Validation / Test` or Walk-Forward fold table (`Return %`, `vs B&H (pp)`, `Sharpe`, `Max Drawdown %`, `Trades`), Deflated Sharpe Ratio / `effective_trials_count`, and prominent overfitting warning banner when train-to-OOS degradation exceeds threshold.
- **Multi-Paradigm Training & Diagnostics Lab (`features/ml-lab/`):**
  - Paradigm selector supporting **Classical ML** (`LightGBM`/`XGBoost`/`CatBoost`), **Deep Learning Sequence** (`TCN`/`LSTM`/`PatchTST`), and **RL Sizer / Exit Controller** (with raw directional RL `BUY/SELL/HOLD` gated behind an explicit `experimental_sandbox` warning toggle).
  - **Multi-Seed Leaderboard:** displays `mean ± std`, min/max across `K >= 3` seeds, selection score, and `effective_trials_count` (never hiding failed seeds).
  - **Anti-Leakage, Drift & Action Profiling Panels:** pass/fail badge for the truncation anti-leakage gate, `Train → Val → Test` feature z-score drift heatmap/table (`DI_threshold` & `PSI`), and **Action-Conditioned Feature Profile** table (`BUY / SELL / HOLD / VETO`) paired with cross-fold SHAP stability.
- **Composable 4-Slot Hybrid Strategy Builder (`features/strategies/`):**
  - Structured builder connecting `Slot A: Primary Signal` → `Slot B: Meta-Filter / Regime / Point-in-Time GenAI Veto` → `Slot C: Sizer / Exit Controller` → read-only `Slot D: Mandate & HALT Kill Switch` summary.
  - Controls for `fusion_mode` (`hierarchical_gate | weighted_ensemble | regime_router`), `fallback_policy` (`flat | primary_rule_only | reduced_size`), point-in-time `ContextSnapshot` replay timeline indicator, and **Promotion Gate Readiness Checklist** modal blocking `paper`/`live` promotion when gates fail.
- **Standard states & i18n:** loading skeletons, `AppEmptyState`, `AppErrorBanner` with copyable `requestId` ([009](../009-observability-ui/design.md)), `AppHelpTooltip` hooks ([011](../011-contextual-help-ui/design.md)), and full EN/ES localization.

**Non-goals**
- Running PyTorch, RL training, or random Monte Carlo simulations inside the browser.
- Freeform Python code or `eval()` editors in the frontend.
- Bypassing `Mandate` or `HALT` controls or hiding failed validation/cost-stress gates.

**Anti-goals**
- Displaying a strategy equity curve without its Buy-and-Hold baseline and friction assumptions.
- Reporting only the best single seed while concealing multi-seed variance or `effective_trials_count`.
- Calling `useApiClient()` or `$fetch` directly from `.vue` pages/components instead of `page -> composable -> store -> api -> useApiClient`.
- Fabricating synthetic numbers or fallback chart points when backend endpoints fail.

## 3. Constraints

- Follow `.agents/rules/architecture.md`: `page -> composable -> store -> api -> useApiClient`.
- Reuse `AppMetricCard`, `AppBadge`, `AppEmptyState`, `AppErrorBanner`, and Plotly wrappers consistently with existing `features/strategies/` and `features/ml-lab/` modules.
- Strict EN/ES parity in `i18n` locale files; consistent formatting (`USD` 2 dp, percentages 2 dp, `null` metrics displayed as `—`).
- Read-only enforcement of backend `promotion_eligible` and `blocking_reasons` (UI never overrides backend promotion gates).

## 4. Approaches

1. **Extend `features/strategies/` (benchmarks, cost stress, hybrid composer) and `features/ml-lab/` (multi-paradigm trainer, multi-seed, drift, action profiling) with lazy tab fetching (Chosen):** keeps existing navigation coherent, avoids duplicating chart/store boilerplate, and loads heavy diagnostic matrices only when the user opens the Benchmarks or Diagnostics tab.
2. **Build a separate top-level `/hybrid-studio` route duplicating backtest and ML views:** rejected — fragments the strategy lifecycle (`Define → Train → Benchmark → Paper → Live`) across redundant pages.

## 5. Design

- **Types (`features/strategies/types/` & `features/ml-lab/types/`):** camelCase DTOs mapped from backend `snake_case` (`BenchmarkSuite`, `CostSensitivityReport`, `PeriodStabilityReport`, `DataIntegrityReport`, `TrainingJobSpec`, `TrainingGateReport`, `HybridStrategySpec`, `PromotionCheckResult`).
- **API Clients:**
  - `backtesterApi.ts`: `getRunBenchmarks(runId)`, `getRunCostSensitivity(runId)`.
  - `mlLabApi.ts`: `createTrainingJob(spec)`, `getTrainingJob(jobId)`, `getModelDiagnostics(modelId)`.
  - `strategiesApi.ts`: `createHybridStrategy(spec)`, `validateHybridGraph(id)`, `checkHybridPromotion(id)`.
- **Key UI Components:**
  - `BacktestBenchmarkChart.vue` (Strategy vs Buy-and-Hold vs Random P5–P95 band + skill percentile cards)
  - `BacktestCostSensitivityPanel.vue` (friction multiplier sweep table & break-even badge)
  - `BacktestPeriodStabilityTable.vue` (Train/Val/Test & Walk-Forward matrix + DSR + overfit warning)
  - `MlParadigmTrainingForm.vue` (Classical ML / Deep Learning / RL Sizer-Exit + gated Experimental Sandbox toggle)
  - `MlDiagnosticsPanel.vue` (Multi-seed leaderboard, truncation anti-leakage badge, z-score drift table, action-conditioned feature profile + SHAP)
  - `HybridStrategyComposer.vue` (4-slot pipeline, fusion/fallback selectors, point-in-time GenAI snapshot preview, promotion readiness checklist)

## 6. Open questions

1. **Experimental raw RL toggle placement:** Keep raw directional RL (`BUY/SELL/HOLD`) hidden unless the user enables an explicit `Experimental Sandbox` toggle with an academic/high-overfit-risk acknowledgment banner? *(Recommended default: yes.)*
2. **Default chart overlay visibility:** Show the Random Policy P5–P95 shaded band enabled by default on the benchmark equity chart, or toggleable via legend pill? *(Recommended default: enabled by default on the Benchmarks tab so skill vs noise is immediately visible.)*

## 7. Done when

1. Backtest results screen renders Buy-and-Hold + Random P5–P95 Monte Carlo band, `Skill Percentile`, `DataIntegrityReport`, `CostSensitivityReport`, and `PeriodStabilityReport` directly from backend endpoints without client-side calculation.
2. ML Lab UI supports configuring `classical_ml`, `deep_learning`, and `rl_policy` jobs and displays multi-seed variance, truncation anti-leakage pass/fail, `Train/Val/Test` drift z-scores, and action-conditioned feature profiles.
3. Hybrid Strategy Composer lets users wire the 4-slot pipeline (`Primary → Meta/GenAI Veto → Sizer/Exit → Mandate`), choose `fusion_mode` and `fallback_policy`, and inspect backend `promotion-check` blockers before promoting to `paper`/`live`.
4. `vitest`, `nuxi typecheck`, and `npm run build` pass cleanly with full EN/ES i18n coverage.
