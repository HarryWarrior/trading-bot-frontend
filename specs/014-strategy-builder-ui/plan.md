# 014 — Custom Strategy Builder UI Implementation Plan

**Goal:** Implement the Spec 014 Custom Strategy Builder (`/strategies/builder`), 5 Starter Blueprints gallery, recursive causal Condition Block Builder (`AND`/`OR`/`NOT`), 10-indicator configurator, Spec `010` Risk/Guards integration, live EN/ES Rule Preview with `450ms` debounced validation, immutable `vN+1` versioning, 2-click Backtester quick-launch, and Promotion Readiness (`010` -> `003`) gate visibility.
**Architecture:** Strict hexagonal frontend layering (`pages/strategies/builder.vue -> composables/useStrategyBuilder.ts -> stores/strategyBuilder.ts -> api/strategyBuilderApi.ts -> useApiClient()`). `pages/strategies.vue` moves to `pages/strategies/index.vue`, `AppSidebar` keeps `/strategies` active on `/strategies/builder`, all `snake_case` DTOs (including recursive `ConditionNode`/`Operand` ASTs) map strictly inside `api/`, and `useStrategyBuilderStore` implements `reset()` for `resetUserStatePlugin`.
**Spec:** `specs/014-strategy-builder-ui/design.md` · **Backend Contract:** `Trading-bot-backend/specs/014-strategy-builder/design.md` (§6.4)

## Global constraints

- Never touch root `trading-bot-frontend`; work strictly inside `trading-bot-frontend-014`.
- Zero `$fetch` or `useApiClient()` inside `.vue` components or stores; only `features/strategies/api/` calls `useApiClient()`.
- All components inside `features/strategies/components/` use the `Strategy*` prefix (`StrategyBlueprintGallery.vue`, `StrategyIndicatorList.vue`, `StrategyRuleGroupEditor.vue`, `StrategyConditionRow.vue`, `StrategyRiskAndGuardsPanel.vue`, `StrategyRulePreviewCard.vue`, `StrategyVersionHistoryBar.vue`).
- Hard DSL guardrails enforced in UI & store: `maxIndicators <= 12`, `maxAstDepth <= 6`, `maxAstNodes <= 64`, `maxLookbackOffset <= 50`, `HigherTimeframeEMA.htf > baseTimeframe`, `SessionRangeBox` disallowed on `D1` and requires `sessionStartUtc !== sessionEndUtc`.
- Zero `Math.random` outside `AppInput.vue`; zero `eval()`; explicit loading skeletons, `AppEmptyState`, `AppErrorBanner` with copyable `requestId` (`009`), `<AppHelpTooltip>` (`011`), and 100% EN/ES parity in `messages.ts` and `features/help/`.
- Verification gates: `npx vitest run`, `npx nuxi typecheck`, `npm run build`.

## Review focus

- Recursive `ConditionNode` and `Operand` (`price`, `indicator`, `constant`, optional `atrAdjustment`) round-trip mapping (`snake_case <-> camelCase`) without dropping fields or mutating props.
- Dirty-draft protection: cloning a blueprint with unsaved edits prompts confirmation; launching `"Test in Backtester (010)"` auto-saves `v1`/`vN+1` when unsaved/dirty before calling `backtesterApi.createRun`.
- Backward compatibility of `UserStrategy` (`templateKey: string | null`, `kind`), `StrategyVersion`, `BacktestRunSummary`, and `Deployment` (`custom_dsl` Paper promotion gate).
- Clean debounce timer cleanup on unmount and `resetUserStores()`.

---

### Task 1: Types & API Boundary Mappers (`features/strategies/`)

**Files:**
- Create: `features/strategies/types/builder.ts`
- Create: `features/strategies/api/strategyBuilderApi.ts`
- Modify: `features/strategies/types/index.ts`
- Modify: `features/strategies/api/strategiesApi.ts`
- Modify: `features/strategies/api/backtesterApi.ts`
- Modify: `features/strategies/api/executionApi.ts`
- Test: `tests/unit/strategies/strategyBuilderApi.spec.ts`

**Interfaces:**
- `StrategyDefinition`, `IndicatorSpec`, `ConditionNode`, `Operand`, `AtrAdjustment`, `StrategyBuilderCatalog`, `StarterBlueprint`, `StrategyDslValidation`, `DslValidationIssue`, `PromotionReadiness`, `PromotionGateCheck`
- Backward-compatible updates to `UserStrategy`, `StrategyVersion`, `BacktestRunSummary`, `Deployment` (`templateKey: string | null`, `kind`, `blueprintKey`, `definition`, `definitionSha256`, `warmupBars`, `lastRigorRunId`)
- `strategyBuilderApi.{getBuilderCatalog, validateStrategyDsl, createCustomStrategy, createCustomStrategyVersion, checkVersionPromotionReadiness}`

- [ ] **Step 1:** Write failing tests in `tests/unit/strategies/strategyBuilderApi.spec.ts` for recursive AST mapping, catalog/blueprint mapping, validation errors with `path`, custom strategy/version creation, and promotion readiness mapping.
- [ ] **Step 2:** Implement `types/builder.ts`, update `types/index.ts`, implement `api/strategyBuilderApi.ts`, and update `strategiesApi.ts`, `backtesterApi.ts`, `executionApi.ts`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/strategyBuilderApi.spec.ts tests/unit/strategies/strategiesApis.spec.ts` → PASS.

---

### Task 2: Store, AST Helpers & Composable (`features/strategies/`)

**Files:**
- Create: `features/strategies/stores/strategyBuilder.ts`
- Create: `features/strategies/composables/useStrategyBuilder.ts`
- Modify: `features/strategies/stores/strategies.ts`
- Modify: `features/strategies/composables/useStrategies.ts`
- Modify: `features/strategies/index.ts`
- Test: `tests/unit/strategies/strategyBuilderStore.spec.ts`

**Interfaces:**
- `useStrategyBuilderStore`: state (`catalog`, `draftName`, `draftDescription`, `draftBlueprintKey`, `draftDefinition`, `draftRiskConfig`, `draftExecutionGuards`, `selectedStrategyId`, `selectedVersionId`, `versions`, `isDirty`, `lastValidation`, `promotionReadiness`, loading/error flags) and actions (`loadCatalog`, `loadStrategy`, `cloneBlueprint`, `resetToBlank`, `validateDraft`, `saveVersion`, `checkPromotionReadiness`, `launchBacktest`, `clearError`, `reset`)
- Pure AST helpers (`countAstNodes`, `computeAstDepth`, `createDefaultStrategyDefinition`, `createEmptyConditionNode`)
- `useStrategyBuilder`: exposes `storeToRefs`, `450ms` debounced validation watch, `errorsByPath`, and quick-launch helper
- `useStrategiesStore`: promotion readiness tracking for `custom_dsl` deployments

- [ ] **Step 1:** Write failing tests in `tests/unit/strategies/strategyBuilderStore.spec.ts` covering `loadCatalog`, `cloneBlueprint`, `validateDraft`, `saveVersion` (`v1` vs `vN+1`), `launchBacktest` (auto-save when dirty + `is_oos_split` + benchmarks + cost sensitivity), `checkPromotionReadiness`, and `resetUserStores()` cleanup.
- [ ] **Step 2:** Implement `stores/strategyBuilder.ts`, `composables/useStrategyBuilder.ts`, update `stores/strategies.ts`, `composables/useStrategies.ts`, and export via `features/strategies/index.ts`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/strategyBuilderStore.spec.ts tests/unit/strategies/strategiesStore.spec.ts` → PASS.

---

### Task 3: Contextual Help (`011`) & Bilingual EN/ES Messages

**Files:**
- Modify: `features/help/types/help.ts`
- Modify: `features/help/data/glossary.ts`
- Modify: `features/strategies/composables/messages.ts`
- Test: `tests/unit/help/helpContent.spec.ts`

**Interfaces:**
- Add `HelpTopicId` entries: `higher_timeframe_ema`, `session_range_box`, `crosses_above`, `lookback_offset`, `warmup_bars`, `custom_dsl_builder`, `promotion_readiness`, `price_relation`, `atr_adjustment`
- Add full EN & ES `strategies.builder.*` keys to `features/strategies/composables/messages.ts`

- [ ] **Step 1:** Extend `HelpTopicId` and `HELP_TOPICS` in `features/help/` with full EN/ES explanations, formulas, and examples.
- [ ] **Step 2:** Add complete EN/ES keys to `features/strategies/composables/messages.ts`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/help/helpContent.spec.ts` → PASS.

---

### Task 4: Builder UI Components (`features/strategies/components/`)

**Files:**
- Create: `features/strategies/components/StrategyBlueprintGallery.vue`
- Create: `features/strategies/components/StrategyIndicatorList.vue`
- Create: `features/strategies/components/StrategyRuleGroupEditor.vue`
- Create: `features/strategies/components/StrategyConditionRow.vue`
- Create: `features/strategies/components/StrategyRiskAndGuardsPanel.vue`
- Create: `features/strategies/components/StrategyRulePreviewCard.vue`
- Create: `features/strategies/components/StrategyVersionHistoryBar.vue`
- Modify: `features/strategies/components/StrategyCatalogPanel.vue`
- Modify: `features/strategies/components/DeploymentPanel.vue`
- Test: `tests/unit/strategies/strategyBuilderComponents.spec.ts`

- [ ] **Step 1:** Write mount tests in `tests/unit/strategies/strategyBuilderComponents.spec.ts` covering blueprint gallery + dirty confirm, indicator guards (`htf > baseTimeframe`, `SessionRangeBox` on `D1` and `start === end`), recursive `AND`/`OR`/`NOT` blocks + `errors[path]` highlighting, condition row operators & operands, sticky preview + 2-click backtester quick-launch modal, version history + promotion readiness modal, and `DeploymentPanel` `custom_dsl` Paper gate.
- [ ] **Step 2:** Implement all 7 `Strategy*` builder components and update `StrategyCatalogPanel.vue` and `DeploymentPanel.vue`.
- [ ] **Step 3:** Run `npx vitest run tests/unit/strategies/strategyBuilderComponents.spec.ts` → PASS.

---

### Task 5: Routing, Navigation, Architecture Guards & Docs

**Files:**
- Create: `pages/strategies/index.vue` (moved from `pages/strategies.vue`, adding `?tab=...&runId=...` and `"Custom Strategy Builder"` header CTA)
- Delete: `pages/strategies.vue`
- Create: `pages/strategies/builder.vue`
- Modify: `components/Common/AppSidebar.vue`
- Modify: `tests/unit/help/helpWiring.spec.ts`
- Modify: `tests/unit/strategies/strategiesUi.spec.ts`
- Modify: `tests/unit/appErrorBanner.spec.ts`
- Modify: `docs/features-catalog.md`
- Modify: `docs/CHANGELOG.md`
- Modify: `specs/README.md`
- Modify: `specs/014-strategy-builder-ui/design.md`

- [ ] **Step 1:** Move `pages/strategies.vue` -> `pages/strategies/index.vue`, create `pages/strategies/builder.vue`, update `AppSidebar.vue` `isActive`.
- [ ] **Step 2:** Update existing test path references (`pages/strategies/index.vue`) and add Spec 014 architecture/i18n/no-fetch-in-vue tests in `tests/unit/strategies/strategiesUi.spec.ts`.
- [ ] **Step 3:** Run `npx vitest run`, `npx nuxi typecheck`, and `npm run build` → ALL PASS.
- [ ] **Step 4:** Update `docs/features-catalog.md`, `docs/CHANGELOG.md`, `specs/README.md`, and mark `specs/014-strategy-builder-ui/design.md` as `done`.
