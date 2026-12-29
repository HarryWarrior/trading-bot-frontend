<template>
  <div class="relative min-h-screen flex flex-col justify-between p-6 sm:p-8 overflow-hidden">
    <!-- Full-Screen Institutional Trading Charts Image & Ambient Lighting -->
    <AppAmbientBackground variant="landing" />

    <!-- Top Navigation (Layered Glass Bar, 8-pt Grid) -->
    <header class="relative z-10 glass-elevated max-w-6xl w-full mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center shadow-button-primary">
          <Sparkles class="w-4 h-4" aria-hidden="true" />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-card-title text-zinc-950 dark:text-zinc-50">
            TradingBot
          </span>
          <AppBadge variant="success" size="xs" dot>LIVE</AppBadge>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <!-- Theme Toggle -->
        <AppThemeToggle />

        <!-- Language Switcher -->
        <div class="flex items-center p-0.5 bg-zinc-100/85 dark:bg-white/[0.06] rounded-lg border border-zinc-200/80 dark:border-white/[0.1]">
          <button
            type="button"
            :class="[
              't-press px-2.5 py-1 text-caption font-semibold rounded-md cursor-pointer',
              locale === 'en'
                ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-subtle'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            ]"
            @click="setLocale('en')"
          >
            EN
          </button>
          <button
            type="button"
            :class="[
              't-press px-2.5 py-1 text-caption font-semibold rounded-md cursor-pointer',
              locale === 'es'
                ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-subtle'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            ]"
            @click="setLocale('es')"
          >
            ES
          </button>
        </div>

        <NuxtLink :to="ctaTo">
          <AppButton variant="secondary" size="sm">
            {{ auth.isAuthenticated ? t('nav.journal') : t('landing.login') }}
          </AppButton>
        </NuxtLink>
      </div>
    </header>

    <!-- Hero Section (Visual Hierarchy Tier 1) -->
    <main class="relative z-10 max-w-4xl mx-auto text-center my-16 sm:my-24 space-y-6">
      <div class="glass-surface inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-caption font-medium text-zinc-700 dark:text-zinc-200">
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
        <span>Institutional Algorithmic Intelligence</span>
      </div>

      <h1 class="text-4xl sm:text-display text-zinc-950 dark:text-white max-w-3xl mx-auto">
        Precision Analytics for Quantitative Traders
      </h1>

      <p class="text-body sm:text-lg text-zinc-600 dark:text-zinc-300 max-w-2xl mx-auto leading-relaxed">
        Import your MT5 reports, review risk metrics, follow your equity curve, and compare your trades from your own trade history.
      </p>

      <!-- CTA Buttons -->
      <div class="flex items-center justify-center gap-4 pt-4 flex-wrap">
        <NuxtLink :to="ctaTo">
          <AppButton variant="primary" size="lg">
            {{ auth.isAuthenticated ? t('nav.journal') : t('landing.login') }}
            <template #endIcon>
              <ArrowRight class="w-4 h-4" aria-hidden="true" />
            </template>
          </AppButton>
        </NuxtLink>
      </div>
    </main>

    <!-- Feature Grid (Visual Hierarchy Tier 2 — Layered Glass Cards, 8-pt Grid) -->
    <section class="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div class="glass-surface p-6 space-y-3 hover:border-zinc-300 dark:hover:border-white/[0.16]">
        <div class="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
          <TrendingUp class="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 class="text-card-title text-zinc-950 dark:text-zinc-50">
          {{ t('kpi.profit_factor') }} & Risk KPIs
        </h3>
        <p class="text-caption text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {{ t('tooltip.profit_factor') }}
        </p>
      </div>

      <div class="glass-surface p-6 space-y-3 hover:border-zinc-300 dark:hover:border-white/[0.16]">
        <div class="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
          <LineChart class="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 class="text-card-title text-zinc-950 dark:text-zinc-50">
          {{ t('chart.equity_curve') }}
        </h3>
        <p class="text-caption text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Interactive balance time-series with peak-to-valley drawdown tracing and high-water marks.
        </p>
      </div>

      <div class="glass-surface p-6 space-y-3 hover:border-zinc-300 dark:hover:border-white/[0.16]">
        <div class="w-10 h-10 rounded-xl bg-sky-500/10 dark:bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-400">
          <CalendarDays class="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 class="text-card-title text-zinc-950 dark:text-zinc-50">
          {{ t('chart.heatmap') }}
        </h3>
        <p class="text-caption text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Calendar performance mapping with 1-click day filtering and win/loss day intensity badges.
        </p>
      </div>

      <div class="glass-surface p-6 space-y-3 hover:border-zinc-300 dark:hover:border-white/[0.16]">
        <div class="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400">
          <CandlestickChart class="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 class="text-card-title text-zinc-950 dark:text-zinc-50">
          {{ t('chart.candlestick') }}
        </h3>
        <p class="text-caption text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Lightweight charts candlestick modal with entry, exit, SL, and TP price target overlays.
        </p>
      </div>
    </section>

    <!-- Footer -->
    <footer class="relative z-10 max-w-6xl w-full mx-auto pt-6 border-t border-zinc-200/70 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-caption text-zinc-500 dark:text-zinc-400">
      <div class="flex items-center gap-2">
        <span>Trading Bot Analytics Platform</span>
        <span>·</span>
        <span>Algorithmic Trading Suite</span>
      </div>
      <div>
        Institutional Execution &amp; Rigor Engine
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowRight,
  CalendarDays,
  CandlestickChart,
  LineChart,
  Sparkles,
  TrendingUp,
} from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { useAuthStore } from '~/features/auth/stores/auth'

definePageMeta({ layout: false })

const { locale, setLocale, t } = useI18n()
const auth = useAuthStore()
const ctaTo = computed(() => (auth.isAuthenticated ? '/journal' : '/login'))

useHead({ title: 'Precision Analytics for Quantitative Traders' })
</script>
