# 003 — Strategies, backtests, paper/live UI (frontend design)

- **Status:** approved
- **Date:** 2026-11-23 (updated and approved 2026-11-25)
- **Backend (source of truth):** `Trading-bot-backend/specs/003-strategy-backtest-live/design.md`

## Intent

One place to go from a strategy to a backtest, to paper trading, to live money — with risk controls, broker capabilities, data-quality status, and execution audit trails always visible.

## Goals

- Feature `strategies` (`features/strategies/` + `/strategies` route): list curated & user strategies, create versions and edit validated parameters.
- Backtest runs: launch against MT5 bridge / imported candles with cost model settings (spread, commission, slippage), poll async progress, and inspect results (KPIs reusing `AppMetricCard` + `AppTooltip`, Plotly equity curve, trades table, and explicit **ambiguous intra-bar SL/TP** warning/count).
- Deployments (`paper` → `live`): launch paper trading on live quotes, track promotion gate checklist (`min_paper_trades`, zero open `BookMismatch`), and confirm an immutable **Mandate** (`max_daily_loss_usd`, `max_position_lots`, `max_open_positions`, `allowed_symbols`, `expires_at`, bound `account_ref` + `trade_mode`) via explicit modal before activating live trading.
- **Broker capability & data-quality indicators:** display `AppBadge` tags for `BrokerCapabilities` (`native` / `simulated` / `unsupported` order types, hedging `position=ticket` mode) and explicit staleness warnings when `data_quality.is_stale` is true.
- **Risk & audit visibility:** view `ClampEvent`s, `OrderCommand` states, `SessionRecord` ledger hashes, and `BookMismatch` alert banners with one-click reconcile/pause.
- **Global kill switch (`HALT`):** always reachable from `AppHeader` with explicit confirmation modal (and instant resume option after review), calling `execution` independently of any strategy loop.

## Non-goals

Visual strategy builder, arbitrary code/AST editor (`006`), marketplace.

## Anti-goals

Any path that enables live trading without showing Mandate risk limits and requiring confirmation; hiding broker capability limitations, ambiguous backtest bar assumptions, or stale-feed states.

## Done when

The backend 003 scenario can be completed entirely from `/strategies` and `AppHeader`, including strategy versioning, backtest execution & inspection, paper deployment, promotion gate + Mandate confirmation, live monitoring (`ClampEvent`, `OrderCommand`, `BookMismatch`), and global `HALT` kill switch activation.
