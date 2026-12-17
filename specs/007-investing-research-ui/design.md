# 007 — Long-Term Investing, Sentiment & Multi-Agent Research UI (frontend design)

- **Status:** draft
- **Date:** 2026-11-25
- **Backend (source of truth):** `Trading-bot-backend/specs/007-long-term-investing-and-agents/design.md`

## Intent

Provide a dedicated workspace for long-term fundamental analysis, news sentiment tracking,
multi-agent Bull/Bear investment committee reports, and risk-constrained portfolio allocation.

## Goals

- Feature `investing-research`:
  - **Fundamental & Quality Snapshot:** deterministic DCF/Reverse DCF, `true_fcf`, Piotroski/Altman/Beneish scores (`AppMetricCard` + `AppTooltip`), with explicit missing-field reliability (`Applicable | Limited | Not Applicable`) and `freshness` `AppBadge`s.
  - **Sentiment Timeline:** FinBERT news/filing sentiment time series overlaid on price charts (`Lightweight Charts` / `Plotly`).
  - **Multi-Agent Thesis Runner:** trigger async Bull vs Bear committee runs (SSE/polling progress), display structured thesis + `RiskOverridePlan` badges + clickable `EvidenceStore` citations + ex-post `settlement` performance tracker.
  - **Portfolio Optimizer:** interactive weights/CVaR/drawdown breakdown (`skfolio` / `Riskfolio-Lib` / Black-Litterman) with optional export or `003` IBKR rebalance preview.

## Non-goals

Intraday scalping dashboards; presenting research theses as regulated personalized financial advice.

## Done when

A user looks up a ticker, reviews deterministic fundamentals with explicit missing-data alerts and
FinBERT sentiment, runs an async multi-agent thesis with verifiable numeric citations, and generates
an optimized target portfolio allocation.
