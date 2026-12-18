<template>
  <div class="space-y-4" data-testid="backtest-validation-summary">
    <!-- Simulation & Guard Warnings Banner -->
    <div
      v-if="run.warnings && run.warnings.length > 0"
      role="status"
      data-testid="run-warnings-banner"
      class="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-100 space-y-1.5"
    >
      <div class="flex items-center gap-1.5 font-semibold">
        <AlertTriangle class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
        <span>{{ t('strategies.validation.warnings_title') }}</span>
      </div>
      <ul class="list-disc list-inside space-y-0.5 text-amber-800 dark:text-amber-200">
        <li v-for="(warning, idx) in run.warnings" :key="idx">{{ warning }}</li>
      </ul>
    </div>

    <!-- Integrity & Guard Audit Chips -->
    <div class="flex flex-wrap items-center gap-2">
      <AppBadge
        v-if="integrityPassed !== null"
        :variant="integrityPassed ? 'success' : 'danger'"
        size="xs"
        data-testid="ohlcv-integrity-badge"
      >
        {{ t('strategies.validation.ohlcv_integrity') }}:
        {{ integrityPassed ? t('strategies.validation.integrity_passed') : t('strategies.validation.integrity_failed') }}
        <template v-if="integrityReport">
          · {{ integrityReport.barsCount }} bars
          <template v-if="integrityReport.missingCalendarBarsCount > 0">
            ({{ integrityReport.missingCalendarBarsCount }} gaps, {{ integrityReport.missingFillPolicy }})
          </template>
        </template>
      </AppBadge>

      <AppBadge
        v-if="metrics"
        :variant="metrics.skippedRiskTooSmallCount > 0 ? 'warning' : 'neutral'"
        size="xs"
        data-testid="skipped-risk-chip"
      >
        {{ t('strategies.validation.skipped_risk_small') }}: {{ metrics.skippedRiskTooSmallCount }}
      </AppBadge>

      <AppBadge
        v-if="metrics"
        :variant="metrics.spreadBlockedCount > 0 ? 'warning' : 'neutral'"
        size="xs"
        data-testid="spread-blocked-chip"
      >
        {{ t('strategies.validation.spread_blocked') }}: {{ metrics.spreadBlockedCount }}
      </AppBadge>
    </div>

    <!-- Spec 010 Rigor Metric Cards -->
    <div v-if="metrics" class="space-y-2">
      <div class="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span class="inline-flex items-center gap-1">
          {{ t('strategies.validation.expectancy_r') }}
          <AppHelpTooltip v-bind="getTooltipProps('expectancy_r')" @learn-more="openGlossary" />
        </span>
        <span class="inline-flex items-center gap-1">
          {{ t('strategies.validation.sqn') }}
          <AppHelpTooltip v-bind="getTooltipProps('sqn')" @learn-more="openGlossary" />
        </span>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <AppMetricCard
          :title="t('strategies.validation.avg_r')"
          :value="formatNullableMetric(metrics.avgR, 2, 'R')"
          data-testid="metric-avg-r"
        />
        <AppMetricCard
          :title="t('strategies.validation.expectancy_r')"
          :value="formatNullableMetric(metrics.expectancyR, 2, 'R')"
          data-testid="metric-expectancy-r"
        />
        <AppMetricCard
          :title="t('strategies.validation.sqn')"
          :value="formatNullableMetric(metrics.sqn, 2)"
          data-testid="metric-sqn"
        />
        <AppMetricCard
          :title="t('strategies.validation.total_swap')"
          :value="metrics.totalSwapUsd.toFixed(2)"
          data-testid="metric-total-swap"
        />
        <AppMetricCard
          :title="t('strategies.validation.skill_percentile')"
          :value="formatNullableMetric(skillPercentile, 1, '%')"
          data-testid="metric-skill-percentile"
        />
        <AppMetricCard
          :title="t('strategies.validation.exposure_pct')"
          :value="`${exposurePct.toFixed(1)}%`"
          data-testid="metric-exposure-pct"
        />
        <AppMetricCard
          :title="t('strategies.validation.turnover_30d')"
          :value="turnoverPer30d.toFixed(2)"
          data-testid="metric-turnover-30d"
        />
        <AppMetricCard
          :title="t('strategies.validation.breakeven_friction')"
          :value="formatNullableMetric(breakevenFriction, 2, 'x')"
          data-testid="metric-breakeven-friction"
        />
      </div>
    </div>

    <!-- Side-by-side In-Sample vs Out-of-Sample Summary Cards -->
    <div
      v-if="run.isMetrics || run.oosMetrics"
      class="grid grid-cols-1 md:grid-cols-2 gap-3"
      data-testid="is-oos-comparison"
    >
      <div
        v-if="run.isMetrics"
        class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-4 space-y-2"
        data-testid="is-metrics-card"
      >
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            {{ t('strategies.validation.is_title') }}
          </h4>
          <AppBadge variant="neutral" size="xs">{{ run.isMetrics.totalTrades }} trades</AppBadge>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span class="text-zinc-500">{{ t('strategies.backtest.net_profit') }}</span>
            <p class="font-mono font-semibold">{{ run.isMetrics.netProfit.toFixed(2) }}</p>
          </div>
          <div>
            <span class="text-zinc-500">{{ t('strategies.backtest.sharpe') }}</span>
            <p class="font-mono font-semibold">{{ run.isMetrics.sharpeRatio.toFixed(2) }}</p>
          </div>
          <div>
            <span class="text-zinc-500">{{ t('strategies.validation.avg_r') }}</span>
            <p class="font-mono font-semibold">{{ formatNullableMetric(run.isMetrics.avgR, 2, 'R') }}</p>
          </div>
          <div>
            <span class="text-zinc-500">{{ t('strategies.validation.sqn') }}</span>
            <p class="font-mono font-semibold">{{ formatNullableMetric(run.isMetrics.sqn, 2) }}</p>
          </div>
        </div>
      </div>

      <div
        v-if="run.oosMetrics"
        class="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/30 dark:bg-emerald-950/20 p-4 space-y-2"
        data-testid="oos-metrics-card"
      >
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-semibold text-emerald-900 dark:text-emerald-100">
            {{ t('strategies.validation.oos_title') }}
          </h4>
          <AppBadge variant="success" size="xs">{{ run.oosMetrics.totalTrades }} trades</AppBadge>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span class="text-zinc-500">{{ t('strategies.backtest.net_profit') }}</span>
            <p class="font-mono font-semibold">{{ run.oosMetrics.netProfit.toFixed(2) }}</p>
          </div>
          <div>
            <span class="text-zinc-500">{{ t('strategies.backtest.sharpe') }}</span>
            <p class="font-mono font-semibold">{{ run.oosMetrics.sharpeRatio.toFixed(2) }}</p>
          </div>
          <div>
            <span class="text-zinc-500">{{ t('strategies.validation.avg_r') }}</span>
            <p class="font-mono font-semibold">{{ formatNullableMetric(run.oosMetrics.avgR, 2, 'R') }}</p>
          </div>
          <div>
            <span class="text-zinc-500">{{ t('strategies.validation.sqn') }}</span>
            <p class="font-mono font-semibold">{{ formatNullableMetric(run.oosMetrics.sqn, 2) }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { AlertTriangle } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useContextualHelp } from '~/features/help'
import { formatNullableMetric } from '../composables/strategyView'
import type { BacktestRunDetail, RunBenchmarks, RunCostSensitivity } from '../types'

const props = withDefaults(defineProps<{
  run: BacktestRunDetail
  benchmarks?: RunBenchmarks | null
  costSensitivity?: RunCostSensitivity | null
}>(), {
  benchmarks: null,
  costSensitivity: null,
})

const { t } = useI18n()
const { getTooltipProps, openGlossary } = useContextualHelp()

const metrics = computed(() => props.run.metrics)
const integrityReport = computed(() => props.benchmarks?.dataIntegrity ?? props.run.dataIntegrity)
const integrityPassed = computed<boolean | null>(() => {
  if (integrityReport.value) return integrityReport.value.passed
  return props.run.dataIntegrityPassed
})

const skillPercentile = computed(() =>
  props.benchmarks?.benchmarkSuite?.randomMonteCarlo.strategySkillPercentile ?? null,
)
const exposurePct = computed(() =>
  props.benchmarks?.benchmarkSuite?.strategyExposurePct ?? metrics.value?.exposurePct ?? 0,
)
const turnoverPer30d = computed(() =>
  props.benchmarks?.benchmarkSuite?.turnoverPer30d ?? metrics.value?.turnoverPer30d ?? 0,
)
const breakevenFriction = computed(() =>
  props.costSensitivity?.costSensitivity?.breakevenFrictionMultiplier ?? null,
)
</script>
