# Features catalog

Status: `active` · `in-progress` · `planned`.

| Feature | Purpose | Status | Backend services | Spec |
|---|---|---|---|---|
| `_template` | Canonical feature module to copy | active | `template` | [000](../specs/000-agents-foundation/design.md) |
| `auth` | Sign-in/up, verify email, reset password, session | active | `auth` | [001](../specs/001-feature-migration/design.md) |
| `journal` | Trades list, filters, upload, trade detail | active | `journal` | [001](../specs/001-feature-migration/design.md) |
| `analytics` | KPIs, equity, heatmaps | active | `analytics` | [001](../specs/001-feature-migration/design.md) |
| `mt5-connection` | EA bridge for every user: ingest tokens (shown once, revoke), EA download, setup guide (Allow WebRequest), bridge accounts with connected / last seen / last deal. Legacy: link/sync/unlink the open MT5 terminal (admin only) | active | `mt5-bridge`, `mt5` | [002](../specs/002-mt5-connection-ui/design.md) |
| `market` | Real candles for the trade chart ("No market data" when unavailable) | active | `mt5` | [001](../specs/001-feature-migration/design.md) |
| `strategies` | Strategies catalog & versioning (with per-version risk/guards), curated presets (`ema_atr_trend`, `rsi_mean_reversion`, `london_ny_breakout_rr`), **Custom Strategy Builder (`/strategies/builder`)** with Phase 1/2 starter blueprints, 14-indicator allowlist (incl. causal `SwingPivotStructure`, `FairValueGap`, `SessionVWAP`, `AtrPercentileRegime`), recursive causal `AND`/`OR`/`NOT` Condition Block AST editor, `450ms` debounced EN/ES rule preview & `warmupBars`, immutable `vN+1` versioning, portable Strategy JSON Export/Copy/Import (`export_schema_version: 1`) + 1-click catalog export, 2-click Spec `010` quick-launch & `promotion-readiness` gate, causal backtester UI with editable template params, `Save as vN+1`, prominent history & favorites panel, param restore, Decimal risk/guard/validation config, paginated trades table, benchmark Monte Carlo & cost-sensitivity panels, period stability audit, lazy Lightweight Charts v5 trade inspector drawer, paper/live execution workspace, immutable `Mandate` modal, SHA-256 ledger, global header `HALT` kill switch | active | `strategies`, `backtester`, `execution` | [003](../specs/003-strategies-ui/design.md), [010](../specs/010-backtest-inspector-ui/design.md), [014](../specs/014-strategy-builder-ui/design.md) |
| `ai-journal` | Journal entries, grounded AI annotations, behavioral-leak flags, API/MCP tokens | planned | `journal`, `journal-ai`, `analytics`, `auth` | [004](../specs/004-ai-journal-ui/design.md) |
| `audit` | Activity / security audit log (`/activity`), Trace ID correlation (`AppErrorBanner`) | active | `audit` | [009](../specs/009-observability-ui/design.md) |
| `help` | Reusable contextual help tooltips (`AppHelpTooltip`), bilingual EN/ES glossary drawer, first-visit banners, and step-by-step product tours | active | — (frontend v1, `localStorage`) | [011](../specs/011-contextual-help-ui/design.md) |
| `ml-lab` | Meta-labeling runs, SHAP stability, drift/TTL monitoring, ONNX EA export | planned | `ml-lab`, `strategies`, `backtester` | [006](../specs/006-ml-lab-ui/design.md) |
| `investing-research` | Fundamental snapshots, FinBERT sentiment, multi-agent Bull/Bear theses, portfolio optimizer | planned | `market-intel`, `research-agents`, `execution` | [007](../specs/007-investing-research-ui/design.md) |
