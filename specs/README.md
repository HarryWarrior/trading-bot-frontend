# Specs (frontend)

Workflow: [`.agents/rules/docs-and-specs.md`](../.agents/rules/docs-and-specs.md). Numbers are shared
with `Trading-bot-backend`, whose design of the same number is the source of truth for intent.
**Next free number: 021.**

| # | Title | Status | Frontend | Backend counterpart |
|---|---|---|---|---|
| 000 | Agents foundation | done | [design](000-agents-foundation/design.md) | `specs/000-agents-foundation/` (design + plan) |
| 001 | Real data only: login + feature modules | done | [design](001-feature-migration/design.md) | `specs/001-service-migration/` |
| 002 | MT5 connection UI | done | [design](002-mt5-connection-ui/design.md), [plan](002-mt5-connection-ui/plan.md) | `specs/002-mt5-ea-bridge-sync/` |
| 003 | Strategies, backtests, paper/live UI | done | [design](003-strategies-ui/design.md), [plan](003-strategies-ui/plan.md) | `specs/003-strategy-backtest-live/` |
| 004 | AI journal UI | draft | [design](004-ai-journal-ui/design.md) | `specs/004-ai-journal/` |
| 005 | EA distribution, MQL5 Market and selling | draft | none (backend/MQL5 only) | `specs/005-ea-distribution-and-market/` |
| 006 | ML Strategy Lab & ONNX Export UI | draft | [design](006-ml-lab-ui/design.md) | `specs/006-ml-strategy-lab/` |
| 007 | Long-Term Investing, Sentiment & Multi-Agent Research UI | draft | [design](007-investing-research-ui/design.md) | `specs/007-long-term-investing-and-agents/` |
| 008 | Isolated AI & Quant Experimentation Lab (`trading-ai-lab`) | draft | none (sibling lab workspace) | `specs/008-ai-experimentation-lab/` |
| 009 | Observability & Activity Audit UI | done | [design](009-observability-ui/design.md), [plan](009-observability-ui/plan.md) | `specs/009-observability-and-audit-trail/` |
| 010 | Backtest Rigor & Lazy Trade Inspector UI | done | [design](010-backtest-inspector-ui/design.md), [plan](010-backtest-inspector-ui/plan.md) | `specs/010-backtest-rigor-and-trade-inspector/` |
| 011 | Contextual Help, Tooltips & Interactive Tutorials UI | done | [design](011-contextual-help-ui/design.md), [plan](011-contextual-help-ui/plan.md) | `specs/011-contextual-help-and-tutorials/` |
| 012 | History-to-Strategy Draft & Counterfactual Replay UI | draft | [design](012-history-strategy-draft-ui/design.md) | `specs/012-history-strategy-draft-and-replay/` |
| 013 | Hybrid AI Strategies & Benchmark Suite UI | draft | [design](013-hybrid-ai-strategies-ui/design.md) | `specs/013-hybrid-ai-strategies-and-benchmarking/` |
| 014 | Custom Strategy Builder UI | done | [design](014-strategy-builder-ui/design.md), [plan](014-strategy-builder-ui/plan.md) | `specs/014-strategy-builder/` |
| 015 | Guided Autonomous Strategy Discovery UI | draft | [design](015-guided-strategy-discovery-ui/design.md) | `specs/015-guided-strategy-discovery-agent/` |
| 016 | Universal Strategy-to-Broker-Demo Execution & Drift Monitor UI | done | [design](016-broker-demo-execution-ui/design.md), [plan](016-broker-demo-execution-ui/plan.md) | `specs/016-broker-demo-execution-and-parity/` |
| 017 | Autonomous Strategy Self-Exploration & Continuous Improvement UI | draft | [design](017-continuous-strategy-evolution-ui/design.md) | `specs/017-continuous-strategy-evolution/` |
| 018 | Hardened Real-Money Live Execution, Cross-Account Promotion & Legal Disclaimer UI | done | [design](018-live-real-money-execution-ui/design.md), [plan](018-live-real-money-execution-ui/plan.md) | `specs/018-live-real-money-execution-and-disclaimer/` |
| 019 | Institutional UI Design System, `transitions.dev` Motion & Atmospheric Trading Visuals | done | [design](019-ui-design-system-and-motion/design.md), [plan](019-ui-design-system-and-motion/plan.md) | none (frontend design system) |
| 020 | Multi-Market & Multi-Symbol Strategy Backtesting UI | done | [design](020-multi-market-backtesting-ui/design.md), [plan](020-multi-market-backtesting-ui/plan.md) | `specs/020-multi-market-backtesting/` |
