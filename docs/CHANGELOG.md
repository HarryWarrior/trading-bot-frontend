# Changelog - Trading Bot Frontend


## [Unreleased]

### Changed
- mt5-connection: the ingest token is dropped from the store when the copy modal unmounts; the whitelist URL helper handles a relative `NUXT_PUBLIC_API_BASE_URL` and the setup steps note that the dev proxy shows the web app origin (the bridge origin, e.g. `http://localhost:8005`, also works).
- Frontend runs on the real services (auth, journal, analytics, mt5) through the dev proxy; real data only, no simulated trades, balances or candles.
- Pages are thin and compose `features/auth`, `journal`, `analytics`, `mt5-connection`, `market`; a global route guard requires a session.
- Analytics dashboard shows a loading state on retry and account switch; KPI money values are coloured by sign; the trade chart shows "No market data" when the trade is outside the loaded candles.
- MT5 connection: failed syncs refresh the account status; the admin view loads reactively; link/sync/unlink are guarded against double runs.
- Vitest is now real (`npx vitest run`); `npx nuxi typecheck` is clean for app code.

### Added (Spec 020)
- Multi-Market & Multi-Symbol Strategy Backtesting UI (`features/strategies/`, `features/help/`, `pages/strategies/index.vue`):
  - Added `BatchStatus`, `AssetClass`, `SpecSource`, `CreateBacktestBatchInput`, `BatchSymbolItem`, `NormalizedEquitySeries`, `BacktestBatchAggregate`, `BacktestBatchSummary`, `BacktestBatchDetail` types (`types/index.ts`), `backtesterApi` batch endpoints (`createBatch`, `listBatches`, `getBatch`, `setBatchFavorite`), reactive `batches` / `selectedBatch` state & cancellable batch polling in `useStrategiesStore` / `useStrategies` (cleared on `reset()`).
  - Added `MultiMarketSymbolPicker.vue` (`1..20` symbols, quick market groups FX Majors/Metals/Indices/Crypto, stored candle readiness badges, 1-click **Sync Missing from MT5**, and automatic MT5 `BridgeSymbolSpec` override detection vs `Default Spec` badge).
  - Added `MultiMarketComparisonPanel.vue` (live batch progress bar, 5-KPI aggregate strip, Plotly normalized `% return` overlay chart + **Equal-Weight Composite** curve, sortable cross-market comparison matrix with `<StrategyChartVisual>` thumbnails, per-symbol failure details, and 1-click **Inspect Trades** → Spec `010` / **Deploy Demo** → Spec `016`).
  - Wired **Single Market / Multi-Market** mode switcher in `BacktestRunPanel.vue` & `pages/strategies/index.vue`, strict EN/ES i18n keys (`strategies.multimarket.*`), Spec `011` glossary topic `multi_market_backtest`, and Vitest unit/component coverage (`multiMarketBacktestApi.spec.ts`, `MultiMarketBacktestComponents.spec.ts`).

### Added (Spec 019 & Spec 020 Draft)
- Institutional UI Design System, `transitions.dev` Motion & Atmospheric Trading Visuals (`assets/css/`, `components/Common/`, `layouts/`, `pages/`, `features/strategies/`):
  - Added `assets/css/transitions.css` sourced from `Jakubantalik/transitions.dev` (`--duration-*`, `--ease-*`, `--distance-*`, `--scale-*`, `--blur-*`, semantic `--motion-*` layer, `t-press`, `t-modal`, `t-dropdown`, `t-icon-swap`, `t-tooltip`, `t-error-shake`, `t-panel-slide`, `t-number-pop`, `t-skeleton`, with `@media (prefers-reduced-motion: reduce)` guards).
  - Defined 4-tier layered glass system (`.glass-canvas`, `.glass-surface` / `.dub-card`, `.glass-elevated`, `.glass-overlay`), 8-point grid spacing tokens, semantic typographic scale (`display`, `page-title`, `section-title`, `card-title`, `kpi`, `body`, `caption`, `micro`), and `.tabular-nums-mono` in `tailwind.config.js` & `assets/css/main.css` (plus `./features/**/*.{js,vue,ts}` Tailwind content scan and Inter / JetBrains Mono webfont links in `nuxt.config.ts`).
  - Added full-screen institutional trading-chart artwork (`public/images/trading-charts-ambient.svg`) and `<AppAmbientBackground>` (`landing`, `auth`, `workspace` variants + GPU-composited ambient light orbs + subtle 32 px grid) mounted across `pages/index.vue`, `layouts/auth.vue`, and `layouts/default.vue`.
  - Upgraded all shared `components/Common/App*` primitives (`AppHeader`, `AppSidebar`, `AppButton`, `AppInput`, `AppModal`, `AppConfirmDeleteModal`, `AppMetricCard`, `AppThemeToggle`, `AppTooltip`, `AppSkeleton`, `AppPagination`, `AppEmptyState`, `AppBadge`), `AuthShell.vue`, and top-level pages to the 8-point grid, layered glass, `transitions.dev` motion recipes, and Lucide iconography (removing legacy emojis).
  - Added deterministic trading-chart visual previews (`features/strategies/components/StrategyChartVisual.vue`) to `StrategyPresetSelector.vue` and `StrategyCatalogPanel.vue` (reflecting strategy archetype & real latest backtest outcome without fabricated numbers).
  - Drafted Spec `020` (`specs/020-multi-market-backtesting-ui/design.md`) for multi-market / multi-symbol strategy backtesting.

### Added (Spec 018)
- Hardened Real-Money Live Execution, Cross-Account Promotion & Legal Disclaimer UI (`features/strategies/`, `features/mt5-connection/`, `features/help/`):
  - Extended `features/strategies/types/`, `api/executionApi.ts`, `composables/strategyView.ts`, `stores/strategies.ts`, and `composables/useStrategies.ts` with `LiveRiskDisclaimer`, `LiveDisclaimerClause`, `LiveDisclaimerAcceptanceInput`, `LivePreflightReport` (defensive array + dict check normalization), `PendingSettlement`, `ResumeLiveResult`, additive `Deployment` fields (`sourceDemoAccountRef`, `requiresManualResume`, `liveDisclaimerVersion`, `liveDisclaimerAcceptedAt`, `liveMaxConsecutiveLosses`, `pendingSettlements`), `ParityDriftReport.unpricedClosuresCount`, `executionApi.getLiveDisclaimer`, `getLivePreflight`, extended `promoteLive` (forcing `allow_min_lot_floor_override: false` on `real`), `resumeLive`, and Spec 018 error keys (`RISK_DISCLAIMER_REQUIRED`, `DISCLAIMER_VERSION_MISMATCH`, `LIVE_PREFLIGHT_FAILED`, `MANUAL_RESUME_REQUIRED`).
  - Added 4-step `LivePromotionModal.vue` wired into `DeploymentPanel.vue` and `pages/strategies/index.vue` (retaining `MandateConfirmModal.vue` for legacy Spec `003` `demo` mode): (1) `real` account selection excluding `sourceDemoAccountRef` + `targetBrokerSymbol` auto-suggestion & live contract telemetry, (2) Live Mandate caps (`maxConsecutiveLosses` `1..50`, default `5`; `allowMinLotFloorOverride` forbidden/hidden on real), (3) 8-check live pre-flight highlighting `AllowRealAccountExecution = true`, `demo_gate_and_parity_passed`, `unpricedClosuresCount`, refresh, and warmup sync, and (4) backend-rendered EN/ES legal disclaimer with 4 required unchecked checkboxes, `409 DISCLAIMER_VERSION_MISMATCH` auto-refresh/reset handling, and exact `LIVE <targetAccountRef>` confirmation phrase.
  - Upgraded `DeploymentPanel.vue` & `DeploymentParityCard.vue` for `LIVE REAL` deployments with `sourceDemoAccountRef -> accountRef` lineage badge, `liveDisclaimerVersion` / accepted UTC timestamp & `liveMaxConsecutiveLosses`, `requiresManualResume` warning banner + explicit manual **"Resume Live"** button (disabled when global `HALT` is active), `Emergency Flatten`, `DeploymentPositionsTable`, `DeploymentParityCard`, and `unpricedClosuresCount` warning banner when `> 0`.
  - Added strict EN/ES i18n parity in `features/strategies/composables/messages.ts` & `features/mt5-connection/composables/messages.ts`, Spec `011` glossary entries (`live_risk_disclaimer`, `allow_real_execution`, `no_auto_resume`), `AllowRealAccountExecution` real-terminal unlock guidance in `Mt5BridgeSetupSteps.vue`, and unit/component tests (`livePromotionApi.spec.ts`, `LivePromotionModal.spec.ts`, `DeploymentLiveViews.spec.ts`, extended `DeploymentDemoViews.spec.ts` & `helpContent.spec.ts`).

### Added (Spec 016)
- Universal Strategy-to-Broker-Demo Execution & Drift Monitor UI (`features/strategies/`, `features/mt5-connection/`, `features/help/`):
  - Extended `features/mt5-connection/` (`BridgeAccount` execution capability fields `tradeMode`, `marginMode`, `orderExecutionEnabled`, `allowDemoExecution`, `allowRealExecution`; `BridgeSymbolSpec`, `BridgeAccountSymbols`, and `bridgeApi.listAccountSymbols`) exported cleanly from the `~/features/mt5-connection` barrel.
  - Extended `features/strategies/types/`, `api/executionApi.ts`, `composables/strategyView.ts`, `stores/strategies.ts`, and `composables/useStrategies.ts` with `sim_paper` / `broker_demo` deployment modes, `DemoMandate`, `PositionManagementState`, 7-check `PreflightReport`, `PreflightSyncResult`, `FlattenResult`, `ParityDriftReport`, and store actions (`createDeploymentFromBacktest`, `loadPreflight`, `syncPreflightCandles`, `startBrokerDemo`, `flattenDeployment`, `loadParityDrift`, `loadBridgeAccountSymbols`) cleared on `resetUserStores()`.
  - Enforced **D1** in `isPromotionEligible` (`mode === 'broker_demo' && paperTradesCount >= minPaperTrades && !hasUnresolvedMismatch`), keeping `SIM PAPER` strictly ineligible for `LIVE` promotion.
  - Added `StrategyPipelineStepper.vue` (`1. Built` -> `2. Backtested` -> `3. MT5 Demo` -> `4. Live`) in `StrategyCatalogPanel.vue`, `BacktestRunPanel.vue`, and `DeploymentPanel.vue`, plus 1-click **"Deploy to MT5 Demo"** CTAs on completed runs in `BacktestHistoryPanel.vue` and `BacktestRunPanel.vue`.
  - Added 4-step `BrokerDemoLaunchModal.vue` wired into `pages/strategies/index.vue`: (1) dynamic inherited `RiskConfig` + `ExecutionGuards` with unsaved `paramsOverride` guard prompting **"Save as Version vN+1 & Continue"**, (2) `tradeMode === 'demo'` account filter + `canonicalSymbol -> brokerSymbol` mapper with live broker contract telemetry, (3) `DemoMandate` + **D2** `allowMinLotFloorOverride` opt-in toggle (`false` default), and (4) 7-check live pre-flight with **"Sync Warmup Candles from MT5"** and Launch disabled until `ready === true`.
  - Added `DeploymentPositionsTable.vue` (dynamic `BE Active` / `ATR Trail` / `R-Trail` badges driven by `RiskConfig` + `PositionManagementState`) and `DeploymentParityCard.vue` (`—` on `0` demo trades / `null` metrics); upgraded `DeploymentPanel.vue` with `SIM PAPER` / `MT5 DEMO` / `LIVE REAL` mode badges, deterministic timeframe close countdown, `magicNumber`, `brokerSymbol`, `Emergency Flatten`, unified `promotion-readiness` checks (`template` & `custom_dsl`), and **D1** `Promote to Live` gating.
  - Documented EA v2.1 **D4** dual safety toggles (`AllowDemoExecution = true`, `AllowRealAccountExecution = false`) in `Mt5BridgeSetupSteps.vue` & `mt5Messages`; added `broker_demo`, `magic_number`, and `parity_drift` EN/ES glossary entries in `features/help/`; and added full Vitest coverage (`executionDemoApi.spec.ts`, `StrategyPipelineStepper.spec.ts`, `BrokerDemoLaunchModal.spec.ts`, `DeploymentDemoViews.spec.ts`, and strict EN/ES key parity).

### Added (Specs & Research)
- Drafted frontend specs `005`–`013`, enriched `004`, locked recommended decisions in `009`–`012`, marked `002` & `003` as `done`, and updated `docs/features-catalog.md`.

### Added (Spec 014 v2)
- Causal Market Structure/SMC Indicators & Portable Strategy JSON Export/Import (`features/strategies/` & `features/help/`):
  - Extended `INDICATOR_TYPES` (`types/builder.ts`), `composables/builderAst.ts`, `api/dslMappers.ts`, and `StrategyIndicatorList.vue` with 4 causal indicators (`SwingPivotStructure` [`swing`], `FairValueGap` [`fvg`], `SessionVWAP` [`vwap` + D1 guard], and `AtrPercentileRegime` [`vol_regime`]) and bidirectional `snake_case <-> camelCase` parameter mappers (`left_bars`, `right_lag`, `min_body_atr`, `max_age_bars`, `atr_period`, `session_start_utc`, `rank_window`).
  - Added `StrategyConfigExport` (`exportSchemaVersion: 1`), `strategyBuilderApi.exportStrategyVersion`, `toStrategyConfigExport`, `buildPortableStrategyExportPayload`, `serializeStrategyConfigExport`, and `parseImportedStrategyConfigJson` (supporting full export bundles, standalone `{ definition, risk_config?, execution_guards? }` JSON, and bare `StrategyDefinition`).
  - Added `exportCurrentConfig()` and `importConfigFromJson(rawJson)` to `useStrategyBuilderStore` / `useStrategyBuilder`, and `exportStrategyConfig(strategyId, versionId?)` to `useStrategiesStore` / `useStrategies`.
  - Updated `StrategyVersionHistoryBar.vue` with **Export JSON**, **Copy JSON** (`Copied` feedback), and **Import JSON** (`AppModal` with `.json` file picker + paste textarea + **Apply JSON**), and `StrategyCatalogPanel.vue` with 1-click **Export JSON** on every saved strategy card wired cleanly through `pages/strategies/builder.vue` and `pages/strategies/index.vue`.
  - Added 5 bilingual EN/ES glossary topics (`swing_pivot_structure`, `fair_value_gap`, `session_vwap`, `atr_percentile_regime`, `strategy_export_json`) in `features/help/`, EN/ES i18n keys in `features/strategies/composables/messages.ts`, and Vitest unit/component coverage.

### Added (Spec 014)
- Custom Strategy Builder UI (`features/strategies/` & `/strategies/builder`):
  - Refactored `pages/strategies.vue` to `pages/strategies/index.vue` (adding `?tab=...&runId=...` query support and a `"Custom Strategy Builder"` header CTA) and added `pages/strategies/builder.vue` (`/strategies/builder`, supporting `?strategyId=...&versionId=...` and `?blueprint=...`), keeping `/strategies` active in `AppSidebar.vue`.
  - Added camelCase builder DTOs (`features/strategies/types/builder.ts`), pure recursive AST `snake_case <-> camelCase` mappers (`api/dslMappers.ts`, `api/strategyBuilderApi.ts`), backward-compatible `UserStrategy` / `StrategyVersion` / `BacktestRunSummary` / `Deployment` extensions (`kind`, `blueprintKey`, `definition`, `definitionSha256`, `warmupBars`, `lastRigorRunId`, nullable `templateKey`), AST complexity helpers (`composables/builderAst.ts`), `useStrategyBuilderStore` (`resetUserStatePlugin`-compatible), and `useStrategyBuilder` (`450ms` debounced validation).
  - Built 7 `Strategy*` components: `StrategyBlueprintGallery.vue` (5 Phase 1 blueprints + dirty-draft confirmation modal), `StrategyIndicatorList.vue` (10-indicator allowlist + `HigherTimeframeEMA` and `SessionRangeBox` guardrails), `StrategyRuleGroupEditor.vue` (recursive `AND`/`OR`/`NOT` blocks with `depth / 6` & `nodes / 64` counters and inline `errors[path]` highlighting), `StrategyConditionRow.vue` (`GT`, `LT`, `CROSSES_ABOVE`, `CROSSES_BELOW`, `BETWEEN`, `IN_SESSION_UTC`, `PRICE_RELATION` with typed operands & optional ATR offset), `StrategyRiskAndGuardsPanel.vue` (Spec `010` risk/guards + `conflictPolicy: 'skip'`), `StrategyRulePreviewCard.vue` (sticky EN/ES deterministic rule summary, `Warmup Bars`, `Validate`, `Save as Version vN+1`, and 2-click `Test in Backtester (010)` quick-launch modal), and `StrategyVersionHistoryBar.vue` (version pills, `definitionSha256`, and `Promotion Readiness (010 -> 003)` modal).
  - Updated `StrategyCatalogPanel.vue` (`Custom DSL` badge + `Open in Builder` + `New Custom Strategy`) and `DeploymentPanel.vue` (`custom_dsl` Paper promotion gate blocking `Start Paper` until `paperReady === true`).
  - Added 9 bilingual Spec 014 help topics in `features/help/` (`higher_timeframe_ema`, `session_range_box`, `crosses_above`, `lookback_offset`, `warmup_bars`, `custom_dsl_builder`, `promotion_readiness`, `price_relation`, `atr_adjustment`), full EN/ES i18n parity in `features/strategies/composables/messages.ts`, and unit/component/architecture tests in `tests/unit/strategies/`.

### Added (Spec 010)
- Backtest Rigor, Benchmark Comparison & Lazy Trade Inspector UI (`features/strategies/`):
  - Extended `features/strategies/types/`, `strategiesApi.ts`, and `backtesterApi.ts` with camelCase DTO mappers matching Backend §6.6 (`StrategyTemplate.marketRegime` / `recommendedRiskConfig`, `RiskConfig`, `ExecutionGuards`, `ValidationConfig`, `SymbolSpecOverride`, `DataIntegrityReport`, `RepresentativePicks`, extended `RiskMetrics` & `BacktestTrade`, `RunBenchmarks`, `RunCostSensitivity`, and `TradeChartContext`).
  - Added lazy benchmark/cost-sensitivity loading and `tradeContextCache` (`Map<string, TradeChartContext>` keyed by `${runId}:${tradeNumber}:${barsBefore}:${barsAfter}`) with `resetUserStatePlugin` cleanup in `useStrategiesStore` and `useStrategies`.
  - Added `StrategyPresetSelector.vue` (curated `ema_atr_trend`, `rsi_mean_reversion`, `london_ny_breakout_rr` `2.5R` presets with market-regime badges) and `BacktestRiskConfigForm.vue` (SL/TP/sizing modes, break-even, trailing stop, UTC session, spread guards with warning above `0.15`, IS/OOS/Walk-Forward validation controls, and `<AppHelpTooltip>` glossary links).
  - Added `BacktestValidationSummary.vue` (`Avg R`, `Expectancy (R)`, `SQN`, `Total Swap`, `Skill Percentile`, `Exposure %`, `Turnover / 30d`, `Break-Even Friction`, `OHLCV Integrity` badge, guard audit chips, IS vs OOS cards, and run warnings), `BacktestBenchmarkChart.vue` (Plotly Strategy vs Buy-and-Hold vs Random Monte Carlo P5–P95 band), `BacktestCostSensitivityPanel.vue`, and `BacktestPeriodStabilityTable.vue` (DSR, effective trials, bootstrap CI, overfit warning).
  - Added `BacktestTradeInspectorDrawer.vue` using `lightweight-charts` v5 (`createChart`, `addSeries(CandlestickSeries, ...)`, `createSeriesMarkers`, `createPriceLine` for Entry, Initial/Final SL, TP, and BE trigger), representative quick-picks (`Winning TP`, `Losing SL`, `Signal Close`), Prev/Next stepping, `More Context (120/80)` toggle, `windowTruncated` banner, `AppSkeleton`, `AppEmptyState`, and `AppErrorBanner` with copyable `requestId`.
  - Added Spec `010` Backtest UX enhancements: `payoffRatio`, `isFavorite`, `startDate`/`endDate`, `paramsOverride`, and `StrategyVersion.riskConfig`/`executionGuards` mappers; `setRunFavorite` & `favoritesOnly` filter; `DEFAULT_TRADES_PAGE_SIZE = 20` & `loadRunTradesPage` with `<AppPagination>` below the trades table; `Total Trades`, `Won / Lost`, `Win Rate`, and `Payoff Ratio` KPI cards; prominent `BacktestHistoryPanel.vue` with All/Favorites filter pills, star toggles, Open Results, and Restore Params; and Strategy Version selector, editable Strategy Parameters grid (`paramSchema`), `restoreRunParams`, and `Save as vN+1` version creation.
  - Added full EN/ES i18n parity in `features/strategies/composables/messages.ts` and unit/component tests in `tests/unit/strategies/`.

### Added (Spec 009)
- Trace ID correlation & `AppErrorBanner`:
  - Extended `ApiError` and `useApiClient` (`composables/useApiClient.ts`) with `requestId` extracted from `X-Request-ID` response headers (case-insensitive) and `ErrorResponse.request_id` JSON fallback, including `getBlob` blob error responses and single-flight 401 refresh retries.
  - Added feature-agnostic `components/Common/AppErrorBanner.vue` + `composables/errorBanner.ts` showing a copyable monospace Trace ID chip on `5xx`/`INTERNAL_ERROR`/`status === 0`, a collapsible `Details` toggle on `4xx`, and stacktrace/internal-URL sanitization.
  - Wired `AppErrorBanner` into `journal`, `analytics`, `mt5-connection`, `auth`, `strategies`, and `audit`.
- `features/audit` & `/activity` page:
  - Added `GET /api/v1/audit/events` adapter (`auditApi.ts`), Pinia store (`useAuditStore`, `resetUserStatePlugin`-compatible), `useAuditEvents` composable, `AuditEventTable.vue` (300ms debounced search/action filters, outcome/service/date-range filters, `AppBadge`, sanitized Client/IP summary, copyable `requestId` chip, `AppSkeleton`, `AppEmptyState`, `AppErrorBanner`, `AppPagination`, manual refresh), and full EN/ES i18n parity.
  - Added `/activity` route (`pages/activity.vue`), links in `AppHeader` user menu and `AppSidebar` footer, and `/api/v1/audit` devProxy (`NUXT_AUDIT_URL`, default `http://localhost:8010`).

### Added (Spec 011)
- `components/Common/AppHelpTooltip.vue` accessible contextual tooltip/popover primitive (zero `features/` imports, no `v-html`, keyboard `Enter`/`Space`/`Escape`, hover + click/tap, outside-click dismiss, `z-[80]`, `@learn-more` emit).
- `features/help/` contextual help module:
  - Bilingual (`en` / `es`) glossary (`data/glossary.ts`) covering all 23 strategy, MT5 bridge, analytics, and journal terms with formulas, examples, and "Why it matters" callouts.
  - Bilingual interactive walkthrough tours (`data/tours.ts`) for `strategies` (`/strategies`), `mt5` (`/mt5`), `analytics` (`/journal`, `/analytics`), and `journal` (`/trades`) with `resolveTourRouteKey()` and graceful fallback when DOM anchors are unmounted.
  - `HelpGlossaryDrawer.vue` (300ms debounced search, category tabs, `Escape` close), `HelpTutorialTour.vue` (`1 / N` stepper, Next/Previous/Skip/Restart), `HelpFirstVisitBanner.vue`, and `HelpHeaderTrigger.vue` (`?` menu in `AppHeader` `#actions` via `layouts/default.vue`).
  - `useHelpStore` + `localStorageHelpPersistence` (`tb.help.v1`) with `resetUserStatePlugin` support and safe missing-topic fallbacks.

### Added (Spec 003)
- `features/strategies` and `/strategies` page + sidebar navigation item:
  - Curated strategy catalog (`ema_atr_trend`, `rsi_mean_reversion`) & versioned user strategies (`/api/v1/strategies` -> `8006`).
  - Causal backtest runner (`/api/v1/backtester` -> `8007`) with CSV OHLCV import, date presets (`1D`, `1W`, `1M`, `3M`, `1Y`, `All`), clickable stored candle dataset chips, on-demand `Sync from MT5` + command status polling, live backtest progress bar + async polling (`useStrategies` with clean timer cancellation on logout/unmount), Plotly equity curve, risk metrics KPI cards (`AppMetricCard`), `Decimal` reconciliation status, and intra-bar ambiguous collision warnings.
  - Paper & Live deployment panel (`/api/v1/execution` -> `8008` + direct dev delta WS URL via `runtimeConfig.public.executionWsUrl` defaulting to `ws://127.0.0.1:8008` in dev and same-origin in production, preventing Nitro devProxy WS `ECONNRESET` crashes): promotion gate progress, `MandateConfirmModal` requiring typed `"promote-live"` authorization, `BrokerCapabilities` badge, `dataQuality.isStale` / `BookMismatch` warnings, and SHA-256 audit ledger verification.
  - `GlobalKillSwitchControl` mounted in `AppHeader` `#actions` slot via `layouts/default.vue` with confirmation modal before calling `haltAll()`.

### Added
- MT5 EA bridge UI (spec 002) on `/mt5` for every signed-in user: generate ingest tokens (plaintext shown once in a copy modal, never stored), revoke them, download the EA ("EA not available yet" until it is published), setup steps incl. the MT5 Allow WebRequest whitelist URL, and bridge accounts with connected / last seen / last deal. The legacy admin-only terminal link stays in its own section.
- Dev proxy `/api/v1/mt5-bridge` → `NUXT_BRIDGE_URL` (default `http://localhost:8005`); `useApiClient().getBlob` for authenticated downloads.
- `AGENTS.md`, `.agents/rules/`, `.agents/templates/`: single source of rules for AI agents (replaces `.gemini/rules`).
- `features/_template` feature module and `composables/useApiClient.ts` (envelope unwrap, `ApiError`).
- `docs/`: architecture, features catalog, ADR 0001; `specs/`: workflow and drafts 001-004.

### Removed
- Unused `AppAuthCard`; the landing page no longer mentions demo data.
- `docs/project-spec.md`, `docs/tech-spec.md` (folded into `docs/architecture.md` and `.agents/rules/`).
- `TROUBLESHOOTING-DATOS.md` (obsolete debugging notes for the old data-loading issue).

---

## [1.1.0] - Dub.co Design System & Reusable UI Component Library 🎨

### ✨ Features
* **Modern SaaS / Dub.co Design Tokens:**
  * Injected full `zinc` neutral palette, micro-borders (`1px`), and soft multi-layered shadows (`shadow-card`, `shadow-subtle`, `shadow-modal`) in `tailwind.config.js`.
  * Added global utility classes in `assets/css/main.css` for standardized buttons (`.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-subtle`) and micro-border cards (`.dub-card`).
* **Reusable UI Component Library (`components/Common/`):**
  * `<AppButton>`: Multi-variant button primitive with size scales, loading spinner, and icon slots.
  * `<AppInput>`: Form input with labels, error hints, micro-borders, and **mandatory interactive eye password visibility toggle (`👁️` / `🙈`)**.
  * `<AppBadge>`: Status and indicator badge with live pulse dot support.
  * `<AppMetricCard>`: Institutional KPI card with tooltips and percentage delta indicators.
  * `<AppModal>`: Accessible backdrop-blurred modal dialog with `Escape` key handling.
  * `<AppConfirmDeleteModal>`: Double-confirmation modal with typed confirmation safeguard.
  * `<AppEmptyState>`: Dashed-border empty state container with CTA button.
  * `<AppHeader>`: Workstation header with workspace switcher, `⌘K` search trigger, and i18n switcher.
  * `<AppSidebar>`: Workstation navigation sidebar with usage progress meter.
  * `<AppAuthCard>`: Multi-mode Login/Register form with OAuth and password checklist.
* **Theme Management (Dark / Light Mode):**
  * Created `composables/useTheme.ts` with local storage persistence and root class toggling.
  * Added `<AppThemeToggle>` component with Sun/Moon Lucide icons and smooth transitions across all main pages and headers.
* **Iconography Standardization:**
  * Adopted [Lucide Icons](https://lucide.dev/icons/) (`lucide-vue-next`) as the single, universal icon system across all UI primitives and views.
* **Documentation & Architecture:**
  * Updated `AGENTS.md`, `docs/project-spec.md`, `docs/tech-spec.md`, and `docs/README.md` with the new design system contracts, Lucide Icons directives, and component specifications.

## [1.0.0] - Initial Release & Analytics Suite 📊

### ✨ Features
* **Interactive Dashboard:**
  * High-performance KPI cards (Total Profit, Win Rate, Profit Factor, Max Drawdown, Best Streak).
  * Dynamic Equity Curve chart powered by Plotly.js (`EquityCurveChart.vue`).
  * Calendar performance heatmap (`CalendarHeatmap.vue`).
  * Real-time filtered trades table (`TradesTable.vue`) with symbol, status, and date range filters.
* **File Ingestion:**
  * Drag & Drop file uploader (`upload.vue`) supporting MT5 CSV and Excel reports with client-side validation.
* **Advanced Charting & Comparison:**
  * Multi-trade comparison modal (`BacktestingCompareModal.vue`) with 1x1, 2x1, 2x2 grid views.
  * TradingView Lightweight Charts candlestick viewer (`TradeChartModal.vue`).
* **State & Architecture:**
  * Pinia store (`stores/analytics.ts`) managing API synchronization, loading states, and error handling.
  * TypeScript type definitions (`types/analytics.ts` and `types/analytics.extended.ts`).
  * Dark theme financial terminal styling with Tailwind CSS.
