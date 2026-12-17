# 012 — History-to-Strategy Draft & Counterfactual Replay UI (frontend design)

- **Status:** draft
- **Date:** 2026-12-17
- **Backend (source of truth):** `Trading-bot-backend/specs/012-history-strategy-draft-and-replay/design.md`

## 1. Intent

Let traders turn their real historical executions into an inspectable, editable `UserStrategy` draft—seeing a clear breakdown of quantifiable rules vs discretionary habits, a grounded AI narrative backed by clickable evidence, and an honest side-by-side counterfactual & Out-of-Sample comparison without misleading overfitting claims.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Extraction Launcher (accessible from `/strategies` and `/journal`):** choose synced account, symbol, timeframe, and date window to trigger `POST /api/v1/strategies/extractions`.
- **Behavioral Fingerprint & Sample-Size Guardrails:**
  - Prominent warning banners when `sample_tier === 'insufficient'` (`N < 20`) or `'small_caution'` (`20..49`).
  - Visual breakdown: 24h UTC session histogram, directional long/short bias bar, win-vs-loss holding duration quartiles, `bar[k-1]` entry context summary (`EMA`, `RSI`, `ATR` regime), and ranked template affinity pills (`ema_atr_trend`, `rsi_mean_reversion`, `london_ny_breakout_rr`).
- **Grounded AI Explainer & Quantifiability Panel:**
  - `quantifiability_score` gauge/badge alongside two distinct columns: **Quantifiable Rules** vs **Discretionary / Non-Quantifiable Factors**.
  - AI explanation card rendering clickable `EvidenceStore` metric chips verifying every cited figure against real `journal`/`analytics`/`backtester` data (plus subtle indicator when deterministic fallback narrative was used).
- **Editable `UserStrategy` Draft Editor:** pre-filled `RiskConfig` (`010`) and entry parameters editable by the user before saving or launching replay.
- **Counterfactual Comparison & One-Click OOS Replay:**
  - **Mandatory non-dismissible `in_sample_bias_warning` banner** above the comparison panel.
  - Explicit **Counterfactual Differences Disclosure** accordion/box (spread assumptions, rollover swaps, closed-bar triggers, omitted discretionary vetoes).
  - Side-by-side `AppMetricCard` grid (`Real History` vs `Strategy Draft`: Net PnL, Win Rate, Avg RR, Max Drawdown, Trade Count).
  - Overlaid dual-series equity curve (`Real History` vs `Strategy Draft`) over the exact historical window.
  - Primary **"Run Out-of-Sample Replay"** CTA button displaying OOS validation results side-by-side.
- **Standard states & i18n:** loading skeletons during async extraction/replay, `AppEmptyState` when no closed trades/candles exist, `AppErrorBanner` with copyable `requestId` (`009`), `AppHelpTooltip` (`011`) on `quantifiability_score` and `in_sample_bias`, full `en` / `es` localization.

**Non-goals**
- Auto-enabling live trading from an extracted draft (must go through `003` paper-trading & `Mandate` gates).
- Inventing synthetic equity curves or placeholder metrics if `journal` trades or `mt5` candles are unavailable.
- Allowing the user to permanently dismiss or hide the `in_sample_bias_warning` on an in-sample counterfactual view.

**Anti-goals**
- Presenting counterfactual in-sample PnL as guaranteed future performance.
- Rendering ungrounded AI numbers without `EvidenceStore` attribution.
- Calling `$fetch` outside `useApiClient()` or importing internal files from `features/journal` / `features/analytics` directly (only `index.ts` or dedicated `api/`).

## 3. Constraints

- Follow `.agents/rules/architecture.md`: `page -> composable -> store -> api -> useApiClient`.
- Consistent display rules: USD rounded to 2 dp, percentages/RR to 2 dp, `null` metrics as `—`, complete EN/ES translations.
- Reuses `AppMetricCard`, `AppBadge`, `AppEmptyState`, `AppErrorBanner` (`009`), and `AppHelpTooltip` (`011`).

## 4. Approaches

1. **Dedicated workspace view/drawer under `features/strategies/` (`StrategyHistoryExtractor.vue`) with a deep-link entry CTA from `/journal` (Chosen):** keeps all `UserStrategy` and `backtester` state cleanly inside `features/strategies/` without cross-feature store coupling.
2. **Separate top-level `features/strategy-extractor/` module:** viable if extraction grows much larger, but unnecessary duplication of `RiskConfig` and backtest chart types in v1. *Deferred.*

## 5. Design

- **Types (`features/strategies/types/extraction.ts`):** `HistoryExtraction`, `TradeFingerprint`, `QuantifiabilityReport`, `EvidenceItem`, `CounterfactualComparison`, `OosReplayResult`.
- **API (`features/strategies/api/extractionsApi.ts`):** `createExtraction(payload)`, `getExtraction(id)`, `runCounterfactualReplay(id, draftOverrides?)`, `runOosReplay(id)`.
- **UI Components (`features/strategies/components/`):**
  - `StrategyExtractionWizard.vue` (source account/symbol/timeframe/date form + sample-size guardrail banner)
  - `StrategyFingerprintPanel.vue` (UTC histogram, directional bias, holding quartiles, `bar[k-1]` regime, template affinity)
  - `StrategyQuantifiabilityCard.vue` (score, quantifiable vs discretionary split, grounded AI narrative + `EvidenceStore` chips)
  - `StrategyCounterfactualPanel.vue` (non-dismissible `in_sample_bias_warning`, disclosures, `Real History vs Strategy Draft` `AppMetricCard`s, dual equity chart, **"Run Out-of-Sample Replay"** CTA)

## 6. Decisions (recommended defaults locked 2026-12-17)

1. **Entry point UX:** Launch extraction on a dedicated `/strategies/extract` sub-route linked from both `/strategies` and `/journal` ("Extract Strategy from History") so charts and side-by-side equity curves have full viewport width.
2. **OOS CTA state:** Mirror backend `012` — display the resolved OOS `70%/30%` holdout or explicit date-range picker clearly next to **"Run Out-of-Sample Replay"** before launching the replay.

## 7. Done when

1. User triggers extraction from real `journal` trades, sees sample-size guardrail banners (`N < 20` / `20..49`), fingerprint charts, and `quantifiability_score` split.
2. Grounded AI explanation renders clickable `EvidenceStore` badges matching real numbers and supports editing the `UserStrategy` draft before replay.
3. Counterfactual replay displays the non-dismissible `in_sample_bias_warning`, disclosures, `Real History vs Strategy Draft` KPIs, overlaid equity curves, and a working **"Run Out-of-Sample Replay"** flow.
4. `vue-tsc`, `nuxt build`, and Vitest unit tests (API mappers, guardrail banners, non-dismissible bias warning, error/empty states) pass in EN and ES.
