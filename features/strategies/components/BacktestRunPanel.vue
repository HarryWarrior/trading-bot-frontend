<template>
  <div class="space-y-6">
    <div data-help-id="strategies-backtest" class="dub-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-section-title text-zinc-950 dark:text-zinc-50">
            {{ t('strategies.backtest.title') }}
          </h2>
          <AppHelpTooltip v-bind="getTooltipProps('in_sample_bias')" @learn-more="openGlossary" />
          <AppHelpTooltip v-bind="getTooltipProps('is_oos_split')" @learn-more="openGlossary" />
          <AppHelpTooltip v-bind="getTooltipProps('embargo_bars')" @learn-more="openGlossary" />
          <AppHelpTooltip v-bind="getTooltipProps('multi_market_backtest')" @learn-more="openGlossary" />
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex items-center p-0.5 rounded-lg border border-zinc-200/80 dark:border-white/[0.1] bg-zinc-100/80 dark:bg-white/[0.05]">
            <button
              type="button"
              data-testid="backtest-mode-single"
              :class="[
                't-press px-2.5 py-1 text-caption font-semibold rounded-md cursor-pointer',
                backtestMode === 'single'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-subtle'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200',
              ]"
              @click="backtestMode = 'single'"
            >
              {{ t('strategies.multimarket.mode_single') }}
            </button>
            <button
              type="button"
              data-testid="backtest-mode-multi"
              :class="[
                't-press px-2.5 py-1 text-caption font-semibold rounded-md cursor-pointer',
                backtestMode === 'multi'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-subtle'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200',
              ]"
              @click="backtestMode = 'multi'"
            >
              {{ t('strategies.multimarket.mode_multi') }}
            </button>
          </div>
          <span class="text-xs text-zinc-500 dark:text-zinc-400">
            {{ candleSymbols.length }} candle sets stored
          </span>
        </div>
      </div>

      <!-- Optional Curated Risk Presets -->
      <div v-if="catalog.length > 0" class="space-y-2">
        <StrategyPresetSelector
          :catalog="catalog"
          :selected-key="activePresetKey"
          @select="applyTemplatePreset"
        />
      </div>

      <form class="space-y-4" @submit.prevent="submitBacktest">
        <div class="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div class="md:col-span-2">
            <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              {{ t('strategies.backtest.strategy_label') }}
            </label>
            <select
              v-model="selectedStrategyId"
              data-testid="backtest-strategy-select"
              class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option v-for="s in sortedStrategies" :key="s.id" :value="s.id">
                {{ s.isFavorite ? '★ ' : '' }}{{ s.name }}{{ s.isLocked ? ' 🔒' : '' }}
              </option>
            </select>
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              {{ t('strategies.backtest.version_label') }}
            </label>
            <select
              v-model="selectedVersionId"
              data-testid="strategy-version-select"
              class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              @change="onVersionSelectChange"
            >
              <option v-for="v in strategyVersions" :key="v.id" :value="v.id">
                v{{ v.versionNumber }}{{ v.notes ? ` — ${v.notes}` : '' }}
              </option>
              <option v-if="strategyVersions.length === 0 && currentStrategy" value="">
                v{{ currentStrategy.activeVersion }}
              </option>
            </select>
          </div>
          <AppInput v-if="backtestMode === 'single'" :model-value="symbol" label="Symbol" @update:model-value="onSymbolInput" />
          <AppInput :model-value="timeframe" label="Timeframe" @update:model-value="onTimeframeInput" />
          <div class="md:col-span-2">
            <AppInput v-model="initialBalance" type="number" step="any" label="Initial Balance" />
          </div>
          <div class="md:col-span-2">
            <AppInput :model-value="startDate" type="date" :label="t('strategies.backtest.start_date')" @update:model-value="onStartDateInput" />
          </div>
          <div class="md:col-span-2">
            <AppInput :model-value="endDate" type="date" :label="t('strategies.backtest.end_date')" @update:model-value="onEndDateInput" />
          </div>
          <div class="md:col-span-2 flex items-end">
            <AppButton
              type="submit"
              variant="primary"
              data-testid="run-backtest-submit-btn"
              :loading="runningAction"
              :disabled="!selectedStrategyId || (backtestMode === 'multi' && multiSymbols.length === 0)"
            >
              {{ backtestMode === 'multi' ? t('strategies.multimarket.run_batch_btn') : t('strategies.backtest.run_btn') }}
            </AppButton>
          </div>
        </div>

        <MultiMarketSymbolPicker
          v-if="backtestMode === 'multi'"
          v-model="multiSymbols"
          :timeframe="timeframe"
          :candle-symbols="candleSymbols"
          :bridge-specs="bridgeSpecs"
          :syncing-candles="syncingCandles"
          :can-sync-candles="Boolean(timeframe.trim() && startDate.trim() && endDate.trim())"
          @sync-missing="submitSyncMissingMarkets"
        />

        <div class="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div class="md:col-span-6 flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-medium text-zinc-500 dark:text-zinc-400 mr-1">
              {{ t('strategies.backtest.date_presets') }}:
            </span>
            <button
              v-for="preset in BACKTEST_DATE_PRESETS"
              :key="preset"
              type="button"
              :data-testid="`date-preset-${preset}`"
              :class="[
                'rounded-md border px-2 py-1 text-xs font-medium transition-colors',
                activePreset === preset
                  ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/70 hover:border-emerald-500 dark:hover:border-emerald-500 text-zinc-700 dark:text-zinc-200',
              ]"
              @click="applyDatePreset(preset)"
            >
              {{ preset === 'All' ? t('strategies.backtest.preset_all') : preset }}
            </button>
            <AppButton
              type="button"
              variant="secondary"
              size="xs"
              data-testid="sync-candles-btn"
              class="ml-auto"
              :loading="Boolean(syncingCandles)"
              :disabled="!canSyncCandles"
              @click="submitSyncCandles"
            >
              {{ t('strategies.backtest.sync_mt5') }}
            </AppButton>
          </div>
        </div>

        <!-- Editable Strategy Parameters & Save as Version -->
        <div
          v-if="paramEntries.length > 0"
          data-testid="strategy-params-section"
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-4 space-y-3"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-200">
                {{ t('strategies.backtest.params_title') }}
              </h3>
              <p class="text-[11px] text-zinc-500 dark:text-zinc-400">
                {{ t('strategies.backtest.params_subtitle') }}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <AppBadge
                v-if="savedVersionNumber !== null"
                variant="success"
                size="xs"
                data-testid="saved-version-badge"
              >
                {{ t('strategies.backtest.saved_as_prefix') }} v{{ savedVersionNumber }}
              </AppBadge>
              <div class="w-44">
                <AppInput
                  v-model="formVersionNotes"
                  size="sm"
                  :placeholder="t('strategies.backtest.version_notes_placeholder')"
                  data-testid="form-version-notes-input"
                />
              </div>
              <AppButton
                type="button"
                size="xs"
                variant="secondary"
                data-testid="form-save-version-btn"
                :loading="runningAction"
                :disabled="!selectedStrategyId || Boolean(currentStrategy?.isLocked)"
                :title="currentStrategy?.isLocked ? t('strategies.builder.locked_readonly_notice') : undefined"
                @click="saveAsVersion('form')"
              >
                {{ t('strategies.backtest.save_as_version') }} v{{ nextVersionNumber }}
              </AppButton>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" data-testid="strategy-params-grid">
            <AppInput
              v-for="[paramKey, spec] in paramEntries"
              :key="paramKey"
              :data-testid="`param-input-${paramKey}`"
              :model-value="strategyParams[paramKey] ?? ''"
              type="number"
              size="sm"
              :min="spec.min"
              :max="spec.max"
              :step="spec.type === 'int' ? 1 : 'any'"
              :label="getParamLabel(paramKey)"
              :hint="getParamHint(paramKey, spec)"
              @update:model-value="onParamInput(paramKey, $event, spec)"
            >
              <template #labelAction>
                <AppHelpTooltip v-bind="getTooltipProps(paramKey)" @learn-more="openGlossary" />
              </template>
            </AppInput>
          </div>
        </div>

        <div
          v-if="restoredNotice"
          role="status"
          data-testid="restore-params-notice"
          class="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-100 flex items-center justify-between gap-2"
        >
          <span>{{ t('strategies.backtest.params_restored') }} ({{ restoredNotice }})</span>
          <button
            type="button"
            class="text-emerald-700 dark:text-emerald-300 hover:underline text-xs"
            @click="restoredNotice = null"
          >
            {{ t('actions.close') }}
          </button>
        </div>

        <BacktestRiskConfigForm
          :risk-config="riskConfig"
          :execution-guards="executionGuards"
          :validation-config="validationConfig"
          :symbol-spec="symbolSpec"
          :preset-name="activePresetName"
          @update:risk-config="riskConfig = $event"
          @update:execution-guards="executionGuards = $event"
          @update:validation-config="validationConfig = $event"
          @update:symbol-spec="symbolSpec = $event"
        />
      </form>

      <div
        v-if="candleSyncMessage"
        data-testid="candle-sync-status"
        :class="[
          'rounded-lg border px-3 py-2 text-xs',
          syncingCandles
            ? 'border-sky-200 bg-sky-50/70 text-sky-900 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-100'
            : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100',
        ]"
      >
        {{ candleSyncMessage }}
      </div>

      <MultiMarketComparisonPanel
        v-if="selectedBatch && backtestMode === 'multi'"
        :batch="selectedBatch"
        :batches="batches"
        :running-action="runningAction"
        @inspect-run="$emit('inspect-run', $event)"
        @deploy-demo-run="$emit('deploy-demo-run', $event)"
        @select-batch="$emit('inspect-batch', $event)"
        @toggle-batch-favorite="$emit('toggle-batch-favorite', $event)"
      />

      <div v-if="candleSymbols.length > 0" class="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <p class="text-xs font-medium text-zinc-600 dark:text-zinc-300">
          {{ t('strategies.backtest.stored_datasets') }}
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="ds in candleSymbols"
            :key="`${ds.symbol}-${ds.timeframe}`"
            type="button"
            data-testid="candle-dataset-chip"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
              symbol === ds.symbol && timeframe === ds.timeframe
                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/70 hover:border-emerald-500 dark:hover:border-emerald-500 text-zinc-700 dark:text-zinc-200',
            ]"
            @click="applyDataset(ds)"
          >
            <span class="font-semibold">{{ ds.symbol }}</span>
            <span>·</span>
            <span>{{ ds.timeframe }}</span>
            <span>·</span>
            <span>{{ ds.count }} {{ t('strategies.backtest.candles_unit') }}</span>
            <span>·</span>
            <span class="text-zinc-500 dark:text-zinc-400">{{ formatDateRange(ds) }}</span>
          </button>
        </div>
      </div>

      <details class="pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <summary class="text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer">
          {{ t('strategies.backtest.import_csv_optional') }}
        </summary>
        <div class="mt-3 space-y-2">
          <p class="text-xs text-zinc-500 dark:text-zinc-400">
            {{ t('strategies.backtest.import_csv_hint') }}
          </p>
          <textarea
            v-model="csvContent"
            rows="3"
            placeholder="time,open,high,low,close,volume,spread_points"
            class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
          />
          <AppButton size="sm" variant="secondary" :loading="runningAction" :disabled="!csvContent.trim()" @click="submitCsv">
            {{ t('strategies.backtest.import_csv') }}
          </AppButton>
        </div>
      </details>
    </div>

    <!-- Prominent Backtest History & Favorites -->
    <BacktestHistoryPanel
      :runs="runs"
      :strategies="strategies"
      :selected-run-id="selectedRun?.id ?? null"
      @inspect-run="$emit('inspect-run', $event)"
      @restore-run-params="handleRestoreFromHistory"
      @toggle-favorite="$emit('toggle-favorite', $event)"
      @deploy-demo="$emit('deploy-demo', $event)"
    />

    <div v-if="selectedRun" class="dub-card p-5 space-y-5">
      <StrategyPipelineStepper
        compact
        :strategy-id="selectedRun.strategyId"
        :backtested="selectedRun.status === 'completed'"
        :runs="runs"
        :deployments="deployments"
      />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-start gap-2.5">
          <button
            type="button"
            data-testid="active-toggle-favorite-btn"
            :aria-pressed="selectedRun.isFavorite"
            :aria-label="selectedRun.isFavorite ? t('strategies.history.unfavorite') : t('strategies.history.favorite')"
            class="mt-0.5 text-lg leading-none transition-colors rounded"
            :class="selectedRun.isFavorite ? 'text-amber-500 hover:text-amber-600' : 'text-zinc-400 hover:text-amber-500'"
            @click="$emit('toggle-favorite', { runId: selectedRun.id, isFavorite: !selectedRun.isFavorite })"
          >
            {{ selectedRun.isFavorite ? '★' : '☆' }}
          </button>
          <div>
            <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {{ selectedRun.symbol }} · {{ selectedRun.timeframe }} · {{ selectedRunStrategyName }}
            </h3>
            <p class="text-xs text-zinc-500">
              Status: {{ selectedRun.status }}
              <span class="mx-1.5">·</span>
              <span data-testid="selected-run-executed-at" class="font-mono">
                {{ t('strategies.backtest.executed_at') }}: {{ formatRunExecutionTime(selectedRun.completedAt ?? selectedRun.createdAt) }}
              </span>
            </p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <AppButton
            v-if="selectedRun.status === 'completed'"
            size="xs"
            variant="primary"
            data-testid="active-deploy-demo-btn"
            @click="$emit('deploy-demo', selectedRun)"
          >
            {{ t('strategies.pipeline.deploy_to_demo') }}
          </AppButton>
          <AppButton
            size="xs"
            variant="subtle"
            data-testid="active-restore-params-btn"
            @click="restoreRunParams(selectedRun)"
          >
            {{ t('strategies.backtest.restore_params') }}
          </AppButton>
          <div class="w-40">
            <AppInput
              v-model="runVersionNotes"
              size="sm"
              :placeholder="t('strategies.backtest.version_notes_placeholder')"
              data-testid="active-version-notes-input"
            />
          </div>
          <AppButton
            size="xs"
            variant="secondary"
            data-testid="active-save-version-btn"
            :loading="runningAction"
            :disabled="!selectedRun.strategyId || Boolean(selectedRunStrategy?.isLocked)"
            :title="selectedRunStrategy?.isLocked ? t('strategies.builder.locked_readonly_notice') : undefined"
            @click="saveAsVersion('run')"
          >
            {{ t('strategies.backtest.save_as_version') }} v{{ nextRunVersionNumber }}
          </AppButton>
          <AppBadge
            v-if="savedVersionNumber !== null"
            variant="success"
            size="xs"
            data-testid="active-saved-version-badge"
          >
            {{ t('strategies.backtest.saved_as_prefix') }} v{{ savedVersionNumber }}
          </AppBadge>
          <AppBadge
            v-if="selectedRun.ambiguousBarsCount > 0"
            variant="warning"
            size="xs"
          >
            {{ selectedRun.ambiguousBarsCount }} {{ t('strategies.backtest.ambiguous_warning') }}
          </AppBadge>
          <AppBadge
            v-if="selectedRun.reconciliationOk !== null"
            :variant="selectedRun.reconciliationOk ? 'success' : 'danger'"
            size="xs"
          >
            {{ selectedRun.reconciliationOk ? t('strategies.backtest.reconciliation_ok') : t('strategies.backtest.reconciliation_fail') }}
          </AppBadge>
        </div>
      </div>

      <div v-if="isRunActive" class="space-y-1.5" data-testid="backtest-progress">
        <div class="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-300">
          <span>{{ t('strategies.backtest.running_progress') }} ({{ selectedRun.status }})</span>
          <span class="font-mono font-semibold">{{ clampedProgress }}%</span>
        </div>
        <div class="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div
            class="h-full bg-emerald-500 transition-all duration-300"
            :style="{ width: `${clampedProgress}%` }"
          />
        </div>
        <p
          v-if="selectedRun && selectedRun.progressPct <= 30"
          data-testid="backtest-sync-sublabel"
          class="text-xs text-zinc-500 dark:text-zinc-400"
        >
          {{ t('strategies.backtest.syncing_candles_sublabel') }}
        </p>
      </div>

      <div
        v-else-if="selectedRun.status === 'failed'"
        role="alert"
        data-testid="backtest-error-alert"
        class="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 p-3.5 text-xs text-rose-800 dark:text-rose-200 space-y-1"
      >
        <p class="font-semibold">{{ t('strategies.backtest.failed_title') }}</p>
        <p>{{ selectedRun.errorMessage || t('strategies.errors.generic') }}</p>
      </div>

      <div v-if="selectedRun.metrics" class="space-y-2">
        <div class="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span class="inline-flex items-center gap-1">
            {{ t('strategies.backtest.sharpe') }} / {{ t('strategies.backtest.sortino') }}
            <AppHelpTooltip v-bind="getTooltipProps('sharpe_sortino')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            {{ t('strategies.backtest.profit_factor') }}
            <AppHelpTooltip v-bind="getTooltipProps('profit_factor')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            {{ t('strategies.backtest.max_dd') }}
            <AppHelpTooltip v-bind="getTooltipProps('max_drawdown')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            Expectancy (R)
            <AppHelpTooltip v-bind="getTooltipProps('expectancy_r')" @learn-more="openGlossary" />
          </span>
          <span class="inline-flex items-center gap-1">
            SQN
            <AppHelpTooltip v-bind="getTooltipProps('sqn')" @learn-more="openGlossary" />
          </span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" data-testid="backtest-metrics-grid">
          <AppMetricCard
            :title="t('strategies.backtest.net_profit')"
            :value="selectedRun.metrics.netProfit.toFixed(2)"
            :value-class="selectedRun.metrics.netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
          />
          <AppMetricCard
            :title="t('strategies.backtest.total_trades')"
            :value="selectedRun.metrics.totalTrades"
            data-testid="metric-total-trades"
          />
          <AppMetricCard
            :title="t('strategies.backtest.won_lost')"
            :value="`${selectedRun.metrics.winningTrades} / ${selectedRun.metrics.losingTrades}`"
            data-testid="metric-won-lost"
          />
          <AppMetricCard
            :title="t('strategies.backtest.win_rate')"
            :value="`${selectedRun.metrics.winRatePct.toFixed(1)}%`"
            data-testid="metric-win-rate"
          />
          <AppMetricCard
            :title="t('strategies.backtest.payoff_ratio')"
            :value="selectedRun.metrics.payoffRatio !== null && selectedRun.metrics.payoffRatio !== undefined ? `${selectedRun.metrics.payoffRatio.toFixed(2)}:1` : '—'"
            data-testid="metric-payoff-ratio"
          />
          <AppMetricCard :title="t('strategies.backtest.sharpe')" :value="selectedRun.metrics.sharpeRatio.toFixed(2)" />
          <AppMetricCard :title="t('strategies.backtest.sortino')" :value="selectedRun.metrics.sortinoRatio.toFixed(2)" />
          <AppMetricCard :title="t('strategies.backtest.max_dd')" :value="`${selectedRun.metrics.maxDrawdownPct.toFixed(2)}%`" />
          <AppMetricCard
            :title="t('strategies.backtest.profit_factor')"
            :value="selectedRun.metrics.profitFactor === null ? '—' : selectedRun.metrics.profitFactor.toFixed(2)"
          />
          <AppMetricCard :title="t('strategies.backtest.ulcer')" :value="selectedRun.metrics.ulcerIndex.toFixed(2)" />
        </div>
      </div>

      <!-- Spec 010 Rigor & Integrity Summary -->
      <BacktestValidationSummary
        :run="selectedRun"
        :benchmarks="selectedRunBenchmarks"
        :cost-sensitivity="selectedRunCostSensitivity"
      />

      <div v-if="selectedRun.equityCurve.length > 0">
        <p class="text-xs font-medium text-zinc-500 mb-2">{{ t('strategies.backtest.equity_curve') }}</p>
        <div ref="chartEl" class="w-full h-72" />
      </div>

      <!-- Spec 010 Benchmark & Monte Carlo Comparison -->
      <BacktestBenchmarkChart
        v-if="selectedRun.status === 'completed'"
        :strategy-equity-curve="selectedRun.equityCurve"
        :initial-balance="selectedRun.initialBalance"
        :benchmarks="selectedRunBenchmarks"
        :loading="loadingBenchmarks"
      />

      <!-- Spec 010 Cost Sensitivity Sweep -->
      <BacktestCostSensitivityPanel
        v-if="selectedRun.status === 'completed'"
        :cost-sensitivity="selectedRunCostSensitivity"
        :loading="loadingCostSensitivity"
      />

      <!-- Spec 010 Period Stability & Overfitting Audit -->
      <BacktestPeriodStabilityTable
        v-if="selectedRun.status === 'completed'"
        :period-stability="selectedRunBenchmarks?.periodStability ?? null"
        :loading="loadingBenchmarks"
      />

      <!-- Representative Picks Quick-Launch & Trades Table -->
      <div v-if="selectedRunTrades.length > 0 || loadingRunTrades" class="space-y-3">
        <div
          v-if="selectedRun.representativePicks"
          class="flex flex-wrap items-center gap-2"
          data-testid="trades-representative-picks"
        >
          <AppButton
            v-if="selectedRun.representativePicks.winningTp !== null"
            size="xs"
            variant="secondary"
            data-testid="quick-pick-winning-tp"
            @click="openTradeInspector(selectedRun.representativePicks.winningTp!)"
          >
            {{ t('strategies.inspector.pick_winning_tp') }} #{{ selectedRun.representativePicks.winningTp }}
          </AppButton>
          <AppButton
            v-if="selectedRun.representativePicks.losingSl !== null"
            size="xs"
            variant="secondary"
            data-testid="quick-pick-losing-sl"
            @click="openTradeInspector(selectedRun.representativePicks.losingSl!)"
          >
            {{ t('strategies.inspector.pick_losing_sl') }} #{{ selectedRun.representativePicks.losingSl }}
          </AppButton>
          <AppButton
            v-if="selectedRun.representativePicks.signalClose !== null"
            size="xs"
            variant="secondary"
            data-testid="quick-pick-signal-close"
            @click="openTradeInspector(selectedRun.representativePicks.signalClose!)"
          >
            {{ t('strategies.inspector.pick_signal_close') }} #{{ selectedRun.representativePicks.signalClose }}
          </AppButton>
        </div>

        <AppSkeleton v-if="loadingRunTrades" height="h-48" data-testid="trades-loading-skeleton" />
        <div v-else class="overflow-x-auto">
          <table class="min-w-full text-xs">
            <thead class="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th class="py-2 text-left">#</th>
                <th class="py-2 text-left">Side</th>
                <th class="py-2 text-right">Lots</th>
                <th class="py-2 text-right">Entry</th>
                <th class="py-2 text-right">Exit</th>
                <th class="py-2 text-left">Reason</th>
                <th class="py-2 text-right">{{ t('strategies.inspector.r_multiple') }}</th>
                <th class="py-2 text-right">{{ t('strategies.inspector.swap') }}</th>
                <th class="py-2 text-right">Net PnL</th>
                <th class="py-2 text-right" />
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              <tr
                v-for="tr in selectedRunTrades"
                :key="tr.tradeNumber"
                class="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 cursor-pointer transition-colors"
                :data-testid="`trade-row-${tr.tradeNumber}`"
                @click="openTradeInspector(tr.tradeNumber)"
              >
                <td class="py-2 font-mono">{{ tr.tradeNumber }}</td>
                <td class="py-2">{{ tr.side }}</td>
                <td class="py-2 text-right font-mono">{{ tr.volumeLots.toFixed(2) }}</td>
                <td class="py-2 text-right font-mono">{{ tr.entryPrice.toFixed(5) }}</td>
                <td class="py-2 text-right font-mono">{{ tr.exitPrice.toFixed(5) }}</td>
                <td class="py-2">
                  <AppBadge :variant="tr.intraBarAmbiguous ? 'warning' : 'neutral'" size="xs">
                    {{ tr.exitReason }}
                  </AppBadge>
                </td>
                <td class="py-2 text-right font-mono">{{ formatNullableMetric(tr.rMultiple, 2, 'R') }}</td>
                <td class="py-2 text-right font-mono">{{ tr.swapUsd.toFixed(2) }}</td>
                <td class="py-2 text-right font-mono">{{ tr.netPnl.toFixed(2) }}</td>
                <td class="py-2 text-right">
                  <AppButton
                    size="xs"
                    variant="subtle"
                    :data-testid="`inspect-trade-btn-${tr.tradeNumber}`"
                    @click.stop="openTradeInspector(tr.tradeNumber)"
                  >
                    {{ t('strategies.inspector.inspect_btn') }}
                  </AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AppPagination
          v-if="selectedRunTradesPagination && selectedRunTradesPagination.totalItems > 0"
          :current-page="selectedRunTradesPagination.page"
          :page-size="selectedRunTradesPagination.pageSize"
          :total-items="selectedRunTradesPagination.totalItems"
          data-testid="trades-pagination"
          @change="({ page, pageSize }) => selectedRun && $emit('load-trades-page', { runId: selectedRun.id, page, pageSize })"
        />
      </div>
    </div>

    <BacktestTradeInspectorDrawer
      :open="inspectorOpen"
      :trades="selectedRunTrades"
      :active-trade-number="activeInspectorTradeNumber"
      :representative-picks="selectedRun?.representativePicks ?? null"
      :context="activeTradeContext"
      :loading="loadingTradeContext"
      :error="tradeContextError"
      :expanded-context="expandedInspectorContext"
      @close="closeTradeInspector"
      @select-trade="openTradeInspector"
      @toggle-context="toggleInspectorContext"
      @retry="retryTradeInspector"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import {
  BACKTEST_DATE_PRESETS,
  computeBacktestDatePreset,
  createDefaultExecutionGuards,
  createDefaultRiskConfig,
  createDefaultValidationConfig,
  formatNullableMetric,
  formatRunExecutionTime,
  toDateOnly,
  type BacktestDatePreset,
} from '../composables/strategyView'
import type {
  BacktestBatchDetail,
  BacktestBatchSummary,
  BacktestRunDetail,
  BacktestRunSummary,
  BacktestTrade,
  CandleSymbolInfo,
  CreateBacktestBatchInput,
  CreateBacktestRunInput,
  Deployment,
  ExecutionGuards,
  PageMeta,
  RiskConfig,
  RunBenchmarks,
  RunCostSensitivity,
  StoreErrorInfo,
  StrategyParamSpec,
  StrategyTemplate,
  StrategyVersion,
  SymbolSpecOverride,
  TradeChartContext,
  UserStrategy,
  ValidationConfig,
} from '../types'
import type { BridgeSymbolSpec } from '~/features/mt5-connection'
import StrategyPresetSelector from './StrategyPresetSelector.vue'
import StrategyPipelineStepper from './StrategyPipelineStepper.vue'
import BacktestRiskConfigForm from './BacktestRiskConfigForm.vue'
import BacktestHistoryPanel from './BacktestHistoryPanel.vue'
import BacktestValidationSummary from './BacktestValidationSummary.vue'
import BacktestBenchmarkChart from './BacktestBenchmarkChart.vue'
import BacktestCostSensitivityPanel from './BacktestCostSensitivityPanel.vue'
import BacktestPeriodStabilityTable from './BacktestPeriodStabilityTable.vue'
import BacktestTradeInspectorDrawer from './BacktestTradeInspectorDrawer.vue'
import MultiMarketSymbolPicker from './MultiMarketSymbolPicker.vue'
import MultiMarketComparisonPanel from './MultiMarketComparisonPanel.vue'

const props = withDefaults(defineProps<{
  strategies: UserStrategy[]
  selectedStrategy?: UserStrategy | null
  selectedVersions?: StrategyVersion[]
  catalog?: StrategyTemplate[]
  runs: BacktestRunSummary[]
  selectedRun: BacktestRunDetail | null
  batches?: BacktestBatchSummary[]
  selectedBatch?: BacktestBatchDetail | null
  bridgeSpecs?: BridgeSymbolSpec[]
  selectedRunTrades: BacktestTrade[]
  selectedRunTradesPagination?: PageMeta | null
  loadingRunTrades?: boolean
  selectedRunBenchmarks?: RunBenchmarks | null
  selectedRunCostSensitivity?: RunCostSensitivity | null
  loadingBenchmarks?: boolean
  loadingCostSensitivity?: boolean
  activeTradeContext?: TradeChartContext | null
  loadingTradeContext?: boolean
  tradeContextError?: StoreErrorInfo | null
  candleSymbols: CandleSymbolInfo[]
  deployments?: Deployment[]
  runningAction: boolean
  syncingCandles?: boolean
  candleSyncMessage?: string | null
}>(), {
  selectedStrategy: null,
  selectedVersions: () => [],
  catalog: () => [],
  batches: () => [],
  selectedBatch: null,
  bridgeSpecs: () => [],
  deployments: () => [],
  selectedRunTradesPagination: null,
  loadingRunTrades: false,
  selectedRunBenchmarks: null,
  selectedRunCostSensitivity: null,
  loadingBenchmarks: false,
  loadingCostSensitivity: false,
  activeTradeContext: null,
  loadingTradeContext: false,
  tradeContextError: null,
  syncingCandles: false,
  candleSyncMessage: null,
})

const emit = defineEmits<{
  (e: 'run-backtest', payload: CreateBacktestRunInput): void
  (e: 'run-multi-market', payload: CreateBacktestBatchInput): void
  (e: 'inspect-batch', batchId: string): void
  (e: 'toggle-batch-favorite', payload: { batchId: string; isFavorite: boolean }): void
  (e: 'sync-missing-markets', payload: { symbols: string[]; timeframe: string; startDate: string; endDate: string }): void
  (e: 'deploy-demo-run', runId: string): void
  (e: 'inspect-run', runId: string): void
  (e: 'load-trades-page', payload: { runId: string; page: number; pageSize: number }): void
  (e: 'toggle-favorite', payload: { runId: string; isFavorite: boolean }): void
  (e: 'select-strategy', strategyId: string): void
  (e: 'add-version', payload: {
    strategyId: string
    params: Record<string, number>
    notes: string | null
    riskConfig: RiskConfig
    executionGuards: ExecutionGuards
  }): void
  (e: 'inspect-trade', payload: { runId: string; tradeNumber: number; barsBefore: number; barsAfter: number }): void
  (e: 'clear-trade-inspector'): void
  (e: 'import-csv', payload: { symbol: string; timeframe: string; csvContent: string }): void
  (e: 'sync-candles', payload: {
    symbol: string
    timeframe: string
    startDate: string
    endDate: string
  }): void
  (e: 'deploy-demo', run: BacktestRunSummary | BacktestRunDetail): void
}>()

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()
const selectedStrategyId = ref('')
const selectedVersionId = ref('')
const strategyParams = ref<Record<string, number>>({})
const formVersionNotes = ref('')
const runVersionNotes = ref('')
const savedVersionNumber = ref<number | null>(null)
const restoredNotice = ref<string | null>(null)
const suppressNextVersionApply = ref(false)
const pendingRestoreRunId = ref<string | null>(null)
const pendingVersionSave = ref<{
  strategyId: string
  source: 'form' | 'run'
  previousTopId: string | null
} | null>(null)

const backtestMode = ref<'single' | 'multi'>('single')
const multiSymbols = ref<string[]>(['EURUSD', 'XAUUSD'])
const symbol = ref('EURUSD')
const timeframe = ref('M15')
const initialBalance = ref('5000')
const startDate = ref('')
const endDate = ref('')
const csvContent = ref('')
const chartEl = ref<HTMLElement | null>(null)
const hasUserEdited = ref(false)
const hasAutoPrefilled = ref(false)
const activePreset = ref<BacktestDatePreset | null>(null)
const riskConfig = ref<RiskConfig>(createDefaultRiskConfig())
const executionGuards = ref<ExecutionGuards>(createDefaultExecutionGuards())
const validationConfig = ref<ValidationConfig>(createDefaultValidationConfig())
const symbolSpec = ref<SymbolSpecOverride | null>(null)
const activePresetKey = ref<string | null>(null)
const activePresetName = ref<string | null>(null)

const inspectorOpen = ref(false)
const activeInspectorTradeNumber = ref<number | null>(null)
const expandedInspectorContext = ref(false)

let plotly: any = null

const isRunActive = computed(() =>
  Boolean(props.selectedRun && ['pending', 'queued', 'running'].includes(props.selectedRun.status)),
)
const clampedProgress = computed(() => {
  const pct = props.selectedRun?.progressPct ?? 0
  return Math.max(0, Math.min(100, Math.round(pct)))
})

const sortedStrategies = computed<UserStrategy[]>(() =>
  props.strategies.slice().sort((a, b) => {
    const favDiff = Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))
    if (favDiff !== 0) return favDiff
    return Number(Boolean(b.isLocked)) - Number(Boolean(a.isLocked))
  }),
)

const currentStrategy = computed<UserStrategy | null>(() => {
  const fromList = props.strategies.find((s) => s.id === selectedStrategyId.value)
  if (fromList) return fromList
  if (props.selectedStrategy?.id === selectedStrategyId.value) return props.selectedStrategy
  return null
})

const selectedRunStrategy = computed<UserStrategy | null>(() => {
  if (!props.selectedRun?.strategyId) return null
  return props.strategies.find((s) => s.id === props.selectedRun?.strategyId) ?? null
})

const selectedRunStrategyName = computed(() =>
  selectedRunStrategy.value?.name
  || props.selectedRun?.templateKey
  || props.selectedRun?.strategyKind
  || 'custom_dsl',
)

const currentTemplate = computed<StrategyTemplate | null>(() => {
  const key = currentStrategy.value?.templateKey ?? activePresetKey.value
  if (!key) return null
  return props.catalog.find((c) => c.key === key) ?? null
})

const strategyVersions = computed<StrategyVersion[]>(() =>
  props.selectedVersions
    .filter((v) => v.strategyId === selectedStrategyId.value)
    .slice()
    .sort((a, b) => b.versionNumber - a.versionNumber),
)

const nextVersionNumber = computed(() => {
  const maxVer = Math.max(
    currentStrategy.value?.activeVersion ?? 0,
    ...strategyVersions.value.map((v) => v.versionNumber),
  )
  return maxVer + 1
})

const nextRunVersionNumber = computed(() => {
  if (!props.selectedRun) return nextVersionNumber.value
  if (props.selectedRun.strategyId === selectedStrategyId.value) return nextVersionNumber.value
  const strat = props.strategies.find((s) => s.id === props.selectedRun?.strategyId)
  return (strat?.activeVersion ?? 1) + 1
})

const paramEntries = computed<[string, StrategyParamSpec][]>(() =>
  Object.entries(currentTemplate.value?.paramSchema ?? {}),
)

const formatParamLabel = (key: string): string =>
  key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const getParamLabel = (key: string): string => {
  const i18nKey = `strategies.params.${key}.label`
  const translated = t(i18nKey)
  return translated !== i18nKey ? translated : formatParamLabel(key)
}

const getParamHint = (key: string, spec: StrategyParamSpec): string => {
  const i18nKey = `strategies.params.${key}.hint`
  const translated = t(i18nKey)
  const range = `${spec.min} – ${spec.max}`
  return translated !== i18nKey ? `${translated} (${range})` : range
}

const cleanNumericParams = (raw: Record<string, number | string>): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(raw)) {
    const n = Number(v)
    if (Number.isFinite(n)) out[k] = n
  }
  return out
}

const onParamInput = (key: string, val: string, spec: StrategyParamSpec) => {
  const parsed = spec.type === 'int' ? parseInt(val, 10) : parseFloat(val)
  if (Number.isFinite(parsed)) {
    strategyParams.value = { ...strategyParams.value, [key]: parsed }
  }
}

const applyVersionToForm = (version: StrategyVersion) => {
  const tpl = props.catalog.find((c) => c.key === version.templateKey) ?? currentTemplate.value
  strategyParams.value = {
    ...(tpl?.defaultParams ?? {}),
    ...version.params,
  }
  if (version.riskConfig) {
    riskConfig.value = createDefaultRiskConfig(version.riskConfig)
  }
  if (version.executionGuards) {
    executionGuards.value = { ...version.executionGuards }
  }
}

const onVersionSelectChange = () => {
  const chosen = strategyVersions.value.find((v) => v.id === selectedVersionId.value)
  if (chosen) {
    applyVersionToForm(chosen)
  }
}

const matchingDataset = computed<CandleSymbolInfo | null>(() => {
  const sym = symbol.value.trim().toUpperCase()
  const tf = timeframe.value.trim().toUpperCase()
  return (
    props.candleSymbols.find(
      (ds) => ds.symbol.toUpperCase() === sym && ds.timeframe.toUpperCase() === tf,
    ) ?? null
  )
})

const applyTemplatePreset = (tpl: StrategyTemplate) => {
  activePresetKey.value = tpl.key
  activePresetName.value = tpl.name
  if (tpl.recommendedRiskConfig) {
    riskConfig.value = createDefaultRiskConfig(tpl.recommendedRiskConfig)
  }
  strategyParams.value = { ...tpl.defaultParams }
  const matchingStrategy = props.strategies.find((s) => s.templateKey === tpl.key)
  if (matchingStrategy) {
    selectedStrategyId.value = matchingStrategy.id
  }
}

const restoreRunParams = (run: BacktestRunDetail) => {
  const strategyChanged = Boolean(run.strategyId && selectedStrategyId.value !== run.strategyId)
  if (strategyChanged) {
    suppressNextVersionApply.value = true
  }
  if (run.strategyId) {
    selectedStrategyId.value = run.strategyId
  }
  selectedVersionId.value = run.strategyVersionId || ''
  symbol.value = run.symbol
  timeframe.value = run.timeframe
  initialBalance.value = String(run.initialBalance)
  startDate.value = toDateOnly(run.startDate)
  endDate.value = toDateOnly(run.endDate)
  activePreset.value = null
  hasUserEdited.value = true

  const tpl = props.catalog.find((c) => c.key === run.templateKey)
  if (tpl) {
    activePresetKey.value = tpl.key
    activePresetName.value = tpl.name
  }
  strategyParams.value = {
    ...(tpl?.defaultParams ?? {}),
    ...(run.params ?? {}),
  }
  riskConfig.value = createDefaultRiskConfig(run.riskConfig)
  executionGuards.value = run.executionGuards
    ? { ...run.executionGuards }
    : createDefaultExecutionGuards()
  validationConfig.value = run.validationConfig
    ? {
        ...run.validationConfig,
        benchmarkConfig: { ...run.validationConfig.benchmarkConfig },
        costSweepMultipliers: [...run.validationConfig.costSweepMultipliers],
      }
    : createDefaultValidationConfig()
  symbolSpec.value = run.symbolSpec ? { ...run.symbolSpec } : null
  restoredNotice.value = `${run.symbol} · ${run.timeframe}`
}

const handleRestoreFromHistory = (runId: string) => {
  if (props.selectedRun?.id === runId) {
    restoreRunParams(props.selectedRun)
    return
  }
  pendingRestoreRunId.value = runId
  const summary = props.runs.find((r) => r.id === runId)
  if (summary) {
    if (summary.strategyId && selectedStrategyId.value !== summary.strategyId) {
      suppressNextVersionApply.value = true
      selectedStrategyId.value = summary.strategyId
    }
    selectedVersionId.value = summary.strategyVersionId || ''
    symbol.value = summary.symbol
    timeframe.value = summary.timeframe
    initialBalance.value = String(summary.initialBalance)
    startDate.value = toDateOnly(summary.startDate)
    endDate.value = toDateOnly(summary.endDate)
    hasUserEdited.value = true
  }
  emit('inspect-run', runId)
}

const saveAsVersion = (source: 'form' | 'run') => {
  const targetStrategyId = source === 'run' && props.selectedRun
    ? props.selectedRun.strategyId
    : selectedStrategyId.value
  if (!targetStrategyId) return

  let paramsToSave: Record<string, number>
  let rc: RiskConfig
  let eg: ExecutionGuards

  if (source === 'run' && props.selectedRun) {
    const runParams = cleanNumericParams(props.selectedRun.params ?? {})
    paramsToSave = Object.keys(runParams).length > 0
      ? runParams
      : cleanNumericParams(strategyParams.value)
    rc = props.selectedRun.riskConfig
      ? createDefaultRiskConfig(props.selectedRun.riskConfig)
      : riskConfig.value
    eg = props.selectedRun.executionGuards
      ? { ...props.selectedRun.executionGuards }
      : executionGuards.value
  } else {
    paramsToSave = cleanNumericParams(strategyParams.value)
    rc = riskConfig.value
    eg = executionGuards.value
  }

  const notesRaw = source === 'run' ? runVersionNotes.value.trim() : formVersionNotes.value.trim()
  const existingTopId =
    props.selectedVersions.find((v) => v.strategyId === targetStrategyId)?.id ?? null

  pendingVersionSave.value = {
    strategyId: targetStrategyId,
    source,
    previousTopId: existingTopId,
  }
  savedVersionNumber.value = null

  emit('add-version', {
    strategyId: targetStrategyId,
    params: paramsToSave,
    notes: notesRaw || null,
    riskConfig: rc,
    executionGuards: eg,
  })
}

watch(
  selectedStrategyId,
  (id) => {
    if (!id) return
    savedVersionNumber.value = null
    emit('select-strategy', id)

    const strat = props.strategies.find((s) => s.id === id)
    if (!strat) return
    const tpl = props.catalog.find((c) => c.key === strat.templateKey)
    if (tpl) {
      activePresetKey.value = tpl.key
      activePresetName.value = tpl.name
      if (!suppressNextVersionApply.value) {
        if (tpl.recommendedRiskConfig) {
          riskConfig.value = createDefaultRiskConfig(tpl.recommendedRiskConfig)
        }
        strategyParams.value = { ...tpl.defaultParams }
      }
    }

    if (!suppressNextVersionApply.value) {
      const loaded = props.selectedVersions
        .filter((v) => v.strategyId === id)
        .slice()
        .sort((a, b) => b.versionNumber - a.versionNumber)
      if (loaded.length > 0) {
        const chosen = loaded.find((v) => v.versionNumber === strat.activeVersion) ?? loaded[0]
        selectedVersionId.value = chosen.id
        applyVersionToForm(chosen)
      } else {
        selectedVersionId.value = ''
      }
    }
  },
)

watch(
  () => props.selectedVersions,
  (versions) => {
    const pending = pendingVersionSave.value
    if (pending) {
      const matching = versions
        .filter((v) => v.strategyId === pending.strategyId)
        .slice()
        .sort((a, b) => b.versionNumber - a.versionNumber)
      const newest = matching[0]
      if (newest && newest.id !== pending.previousTopId) {
        if (selectedStrategyId.value === pending.strategyId) {
          selectedVersionId.value = newest.id
        }
        savedVersionNumber.value = newest.versionNumber
        if (pending.source === 'form') formVersionNotes.value = ''
        else runVersionNotes.value = ''
        pendingVersionSave.value = null
        suppressNextVersionApply.value = false
        return
      }
    }

    const forSelected = versions
      .filter((v) => v.strategyId === selectedStrategyId.value)
      .slice()
      .sort((a, b) => b.versionNumber - a.versionNumber)

    if (suppressNextVersionApply.value) {
      if (forSelected.length > 0) {
        suppressNextVersionApply.value = false
      }
      return
    }

    if (forSelected.length === 0) return
    const strat = currentStrategy.value
    const chosen =
      forSelected.find((v) => v.id === selectedVersionId.value) ??
      forSelected.find((v) => v.versionNumber === strat?.activeVersion) ??
      forSelected[0]
    if (chosen) {
      selectedVersionId.value = chosen.id
      applyVersionToForm(chosen)
    }
  },
)

watch(
  () => props.runningAction,
  (running, prevRunning) => {
    if (prevRunning && !running && pendingVersionSave.value) {
      pendingVersionSave.value = null
    }
  },
)

watch(
  () => props.selectedRun,
  (run) => {
    if (run && pendingRestoreRunId.value === run.id) {
      pendingRestoreRunId.value = null
      restoreRunParams(run)
    }
  },
)

const formatDateRange = (ds: CandleSymbolInfo): string => {
  const first = toDateOnly(ds.firstTime)
  const last = toDateOnly(ds.lastTime)
  if (first && last) return `${first} → ${last}`
  return first || last || '—'
}

const onSymbolInput = (val: string) => {
  symbol.value = val
  hasUserEdited.value = true
}

const onTimeframeInput = (val: string) => {
  timeframe.value = val
  hasUserEdited.value = true
}

const onStartDateInput = (val: string) => {
  startDate.value = val
  activePreset.value = null
  hasUserEdited.value = true
}

const onEndDateInput = (val: string) => {
  endDate.value = val
  activePreset.value = null
  hasUserEdited.value = true
}

const applyDataset = (ds: CandleSymbolInfo, fromUser = true) => {
  symbol.value = ds.symbol
  timeframe.value = ds.timeframe
  startDate.value = toDateOnly(ds.firstTime)
  endDate.value = toDateOnly(ds.lastTime)
  activePreset.value = 'All'
  if (fromUser) hasUserEdited.value = true
}

const applyDatePreset = (preset: BacktestDatePreset) => {
  const range = computeBacktestDatePreset(preset, matchingDataset.value)
  startDate.value = range.startDate
  endDate.value = range.endDate
  activePreset.value = preset
  hasUserEdited.value = true
}

watch(
  () => props.candleSymbols,
  (list) => {
    if (list.length > 0 && !hasUserEdited.value && !hasAutoPrefilled.value) {
      applyDataset(list[0], false)
      hasAutoPrefilled.value = true
    }
  },
  { immediate: true },
)

watch(
  () => props.strategies,
  (list) => {
    if (list.length > 0 && !selectedStrategyId.value) {
      selectedStrategyId.value = sortedStrategies.value[0].id
    }
  },
  { immediate: true },
)

watch(
  () => props.selectedRun?.id,
  () => {
    inspectorOpen.value = false
    activeInspectorTradeNumber.value = null
    expandedInspectorContext.value = false
  },
)

const openTradeInspector = (tradeNumber: number) => {
  if (!props.selectedRun) return
  inspectorOpen.value = true
  activeInspectorTradeNumber.value = tradeNumber
  const barsBefore = expandedInspectorContext.value ? 120 : 60
  const barsAfter = expandedInspectorContext.value ? 80 : 30
  emit('inspect-trade', {
    runId: props.selectedRun.id,
    tradeNumber,
    barsBefore,
    barsAfter,
  })
}

const toggleInspectorContext = () => {
  expandedInspectorContext.value = !expandedInspectorContext.value
  if (activeInspectorTradeNumber.value !== null) {
    openTradeInspector(activeInspectorTradeNumber.value)
  }
}

const retryTradeInspector = () => {
  if (activeInspectorTradeNumber.value !== null) {
    openTradeInspector(activeInspectorTradeNumber.value)
  }
}

const closeTradeInspector = () => {
  inspectorOpen.value = false
  activeInspectorTradeNumber.value = null
  emit('clear-trade-inspector')
}

const drawCurve = async () => {
  await nextTick()
  if (!chartEl.value || !props.selectedRun?.equityCurve.length) return
  plotly = plotly ?? (await import('plotly.js-dist-min'))
  const pts = props.selectedRun.equityCurve
  plotly.react(
    chartEl.value,
    [{ x: pts.map((p) => p.time), y: pts.map((p) => p.equity), type: 'scatter', mode: 'lines', line: { color: '#10b981', width: 2 } }],
    { plot_bgcolor: 'transparent', paper_bgcolor: 'transparent', margin: { t: 12, r: 16, b: 36, l: 55 } },
    { responsive: true, displayModeBar: false },
  )
}

onMounted(drawCurve)
watch(() => props.selectedRun?.equityCurve, drawCurve)
onBeforeUnmount(() => {
  if (plotly && chartEl.value) plotly.purge(chartEl.value)
})

const canSyncCandles = computed(() =>
  Boolean(
    symbol.value.trim()
      && timeframe.value.trim()
      && startDate.value.trim()
      && endDate.value.trim(),
  ),
)

const submitSyncCandles = () => {
  if (!canSyncCandles.value) return
  emit('sync-candles', {
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    startDate: startDate.value.trim(),
    endDate: endDate.value.trim(),
  })
}

const submitSyncMissingMarkets = (symbols: string[]) => {
  if (!symbols.length || !timeframe.value.trim() || !startDate.value.trim() || !endDate.value.trim()) return
  emit('sync-missing-markets', {
    symbols,
    timeframe: timeframe.value.trim().toUpperCase(),
    startDate: startDate.value.trim(),
    endDate: endDate.value.trim(),
  })
}

const resolvePerSymbolSpecs = (symbols: string[]): Record<string, Partial<SymbolSpecOverride>> | undefined => {
  const out: Record<string, Partial<SymbolSpecOverride>> = {}
  for (const sym of symbols) {
    const upper = sym.toUpperCase()
    const match = props.bridgeSpecs.find((s) => {
      const clean = s.symbol.toUpperCase().replace(/[#M._]+$/g, '')
      return s.symbol.toUpperCase() === upper || clean === upper
    })
    if (match) {
      out[upper] = {
        tickSize: match.tickSize,
        lotStep: match.volumeStep,
        minLot: match.volumeMin,
        maxLot: match.volumeMax,
        contractSize: match.contractSize,
      }
    }
  }
  return Object.keys(out).length > 0 ? out : undefined
}

const submitBacktest = () => {
  if (!selectedStrategyId.value) return
  const cleanedParams = cleanNumericParams(strategyParams.value)
  if (backtestMode.value === 'multi') {
    if (multiSymbols.value.length === 0) return
    emit('run-multi-market', {
      strategyId: selectedStrategyId.value,
      strategyVersionId: selectedVersionId.value || null,
      symbols: multiSymbols.value.map((s) => s.trim().toUpperCase()),
      timeframe: timeframe.value.trim().toUpperCase(),
      initialBalance: Number(initialBalance.value) || 5000,
      startDate: startDate.value.trim() || null,
      endDate: endDate.value.trim() || null,
      paramsOverride: Object.keys(cleanedParams).length > 0 ? cleanedParams : undefined,
      riskConfig: riskConfig.value,
      executionGuards: executionGuards.value,
      validationConfig: validationConfig.value,
      perSymbolSpecs: resolvePerSymbolSpecs(multiSymbols.value),
    })
    return
  }
  emit('run-backtest', {
    strategyId: selectedStrategyId.value,
    strategyVersionId: selectedVersionId.value || null,
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    initialBalance: Number(initialBalance.value) || 5000,
    startDate: startDate.value.trim() || null,
    endDate: endDate.value.trim() || null,
    paramsOverride: Object.keys(cleanedParams).length > 0 ? cleanedParams : undefined,
    riskConfig: riskConfig.value,
    executionGuards: executionGuards.value,
    validationConfig: validationConfig.value,
    symbolSpec: symbolSpec.value,
  })
}

const submitCsv = () => {
  if (!csvContent.value.trim()) return
  emit('import-csv', {
    symbol: symbol.value.trim().toUpperCase(),
    timeframe: timeframe.value.trim().toUpperCase(),
    csvContent: csvContent.value,
  })
  csvContent.value = ''
}

defineExpose({
  restoreRunParams,
})
</script>
