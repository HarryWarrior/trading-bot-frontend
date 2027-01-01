<template>
  <div
    :class="[
      'relative overflow-hidden rounded-xl border border-zinc-200/80 dark:border-white/[0.08] bg-zinc-950/90 dark:bg-[#07090f]/95 shrink-0 select-none',
      variant === 'compact' ? 'w-24 h-12' : 'w-full h-20'
    ]"
    :data-chart-archetype="archetype"
    :data-chart-outcome="outcome"
    aria-hidden="true"
  >
    <!-- Ambient glow behind mini trading chart -->
    <div
      :class="[
        'absolute -top-6 -right-4 w-24 h-16 rounded-full blur-2xl opacity-35 pointer-events-none',
        glowClass
      ]"
    />

    <svg
      viewBox="0 0 180 72"
      class="relative z-10 w-full h-full block"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient :id="areaGradId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="accentHex" stop-opacity="0.28" />
          <stop offset="100%" :stop-color="accentHex" stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- Subtle horizontal price gridlines -->
      <line x1="0" y1="18" x2="180" y2="18" stroke="rgba(148,163,184,0.12)" stroke-width="0.75" />
      <line x1="0" y1="36" x2="180" y2="36" stroke="rgba(148,163,184,0.12)" stroke-width="0.75" />
      <line x1="0" y1="54" x2="180" y2="54" stroke="rgba(148,163,184,0.12)" stroke-width="0.75" />

      <!-- Breakout session range box -->
      <g v-if="archetype === 'breakout'">
        <rect
          x="10"
          y="30"
          width="88"
          height="22"
          rx="2"
          fill="rgba(99,102,241,0.14)"
          stroke="rgba(129,140,248,0.45)"
          stroke-width="0.9"
          stroke-dasharray="3 2"
        />
        <line
          x1="98"
          y1="14"
          x2="172"
          y2="14"
          stroke="rgba(52,211,153,0.5)"
          stroke-width="0.9"
          stroke-dasharray="3 3"
        />
      </g>

      <!-- Mean-reversion volatility envelope -->
      <g v-else-if="archetype === 'mean_reversion'">
        <path
          d="M 6 16 Q 48 12, 90 18 T 174 16"
          fill="none"
          stroke="rgba(56,189,248,0.4)"
          stroke-width="1"
          stroke-dasharray="3 2"
        />
        <path
          d="M 6 56 Q 48 52, 90 58 T 174 54"
          fill="none"
          stroke="rgba(56,189,248,0.4)"
          stroke-width="1"
          stroke-dasharray="3 2"
        />
      </g>

      <!-- Custom DSL Fair Value Gap / Structure Zone -->
      <g v-else-if="archetype === 'custom_dsl'">
        <rect
          x="64"
          y="28"
          width="74"
          height="14"
          rx="2"
          fill="rgba(16,185,129,0.14)"
          stroke="rgba(52,211,153,0.35)"
          stroke-width="0.8"
        />
      </g>

      <!-- Area luminance under primary curve -->
      <path :d="areaPath" :fill="`url(#${areaGradId})`" />

      <!-- Deterministic OHLC Candlesticks -->
      <g v-for="(c, idx) in candles" :key="idx">
        <line
          :x1="c.x"
          :y1="c.high"
          :x2="c.x"
          :y2="c.low"
          :stroke="c.bull ? 'rgba(52,211,153,0.75)' : 'rgba(244,63,94,0.65)'"
          stroke-width="1.1"
        />
        <rect
          :x="c.x - 3"
          :y="Math.min(c.open, c.close)"
          width="6"
          :height="Math.max(Math.abs(c.close - c.open), 2.5)"
          rx="1"
          :fill="c.bull ? '#10b981' : '#f43f5e'"
          :fill-opacity="c.bull ? 0.85 : 0.72"
        />
      </g>

      <!-- Secondary & primary indicator curves -->
      <path
        v-if="secondaryCurve"
        :d="secondaryCurve"
        fill="none"
        stroke="rgba(129,140,248,0.65)"
        stroke-width="1.25"
      />
      <path
        :d="primaryCurve"
        fill="none"
        :stroke="accentHex"
        stroke-width="1.65"
        stroke-linecap="round"
      />

      <!-- Signal pivot node -->
      <circle
        :cx="signalPoint.x"
        :cy="signalPoint.y"
        r="5.5"
        :fill="accentHex"
        fill-opacity="0.22"
      />
      <circle
        :cx="signalPoint.x"
        :cy="signalPoint.y"
        r="2.4"
        :fill="accentHex"
      />
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export type ChartArchetype = 'trend' | 'mean_reversion' | 'breakout' | 'custom_dsl'
export type ChartOutcome = 'positive' | 'negative' | 'neutral'

interface SchematicCandle {
  x: number
  open: number
  high: number
  low: number
  close: number
  bull: boolean
}

const props = withDefaults(defineProps<{
  archetype?: ChartArchetype
  variant?: 'card' | 'compact'
  outcome?: ChartOutcome
}>(), {
  archetype: 'trend',
  variant: 'card',
  outcome: 'neutral',
})

// Deterministic SVG gradient ID (pure props-derived, zero randomness)
const areaGradId = computed(() => `strat-chart-grad-${props.archetype}-${props.outcome}-${props.variant}`)

const accentHex = computed(() => {
  if (props.outcome === 'negative') return '#fb7185'
  if (props.outcome === 'positive') return '#34d399'
  switch (props.archetype) {
    case 'mean_reversion': return '#38bdf8'
    case 'breakout': return '#f59e0b'
    case 'custom_dsl': return '#a78bfa'
    case 'trend':
    default: return '#34d399'
  }
})

const glowClass = computed(() => {
  if (props.outcome === 'negative') return 'bg-rose-500'
  if (props.outcome === 'positive') return 'bg-emerald-500'
  switch (props.archetype) {
    case 'mean_reversion': return 'bg-sky-500'
    case 'breakout': return 'bg-amber-500'
    case 'custom_dsl': return 'bg-violet-500'
    case 'trend':
    default: return 'bg-emerald-500'
  }
})

const CANDLE_SERIES: Record<ChartArchetype, SchematicCandle[]> = {
  trend: [
    { x: 14, open: 58, high: 50, low: 63, close: 52, bull: true },
    { x: 28, open: 52, high: 46, low: 56, close: 48, bull: true },
    { x: 42, open: 48, high: 45, low: 55, close: 52, bull: false },
    { x: 56, open: 52, high: 42, low: 54, close: 44, bull: true },
    { x: 70, open: 44, high: 36, low: 47, close: 38, bull: true },
    { x: 84, open: 38, high: 35, low: 46, close: 43, bull: false },
    { x: 98, open: 43, high: 32, low: 45, close: 34, bull: true },
    { x: 112, open: 34, high: 25, low: 37, close: 28, bull: true },
    { x: 126, open: 28, high: 24, low: 34, close: 31, bull: false },
    { x: 140, open: 31, high: 19, low: 33, close: 22, bull: true },
    { x: 154, open: 22, high: 13, low: 25, close: 16, bull: true },
    { x: 168, open: 16, high: 9, low: 20, close: 12, bull: true },
  ],
  mean_reversion: [
    { x: 14, open: 34, high: 22, low: 37, close: 25, bull: true },
    { x: 28, open: 25, high: 15, low: 28, close: 19, bull: true },
    { x: 42, open: 19, high: 16, low: 36, close: 33, bull: false },
    { x: 56, open: 33, high: 30, low: 50, close: 46, bull: false },
    { x: 70, open: 46, high: 42, low: 57, close: 52, bull: false },
    { x: 84, open: 52, high: 37, low: 55, close: 40, bull: true },
    { x: 98, open: 40, high: 24, low: 43, close: 27, bull: true },
    { x: 112, open: 27, high: 16, low: 30, close: 20, bull: true },
    { x: 126, open: 20, high: 18, low: 38, close: 35, bull: false },
    { x: 140, open: 35, high: 32, low: 52, close: 48, bull: false },
    { x: 154, open: 48, high: 34, low: 52, close: 37, bull: true },
    { x: 168, open: 37, high: 24, low: 40, close: 28, bull: true },
  ],
  breakout: [
    { x: 14, open: 44, high: 35, low: 49, close: 38, bull: true },
    { x: 28, open: 38, high: 34, low: 48, close: 45, bull: false },
    { x: 42, open: 45, high: 34, low: 48, close: 37, bull: true },
    { x: 56, open: 37, high: 33, low: 47, close: 44, bull: false },
    { x: 70, open: 44, high: 35, low: 48, close: 39, bull: true },
    { x: 84, open: 39, high: 33, low: 45, close: 36, bull: true },
    { x: 98, open: 36, high: 22, low: 39, close: 25, bull: true },
    { x: 112, open: 25, high: 17, low: 29, close: 20, bull: true },
    { x: 126, open: 20, high: 18, low: 28, close: 25, bull: false },
    { x: 140, open: 25, high: 13, low: 27, close: 16, bull: true },
    { x: 154, open: 16, high: 10, low: 20, close: 13, bull: true },
    { x: 168, open: 13, high: 8, low: 17, close: 11, bull: true },
  ],
  custom_dsl: [
    { x: 14, open: 54, high: 46, low: 59, close: 48, bull: true },
    { x: 28, open: 48, high: 42, low: 54, close: 51, bull: false },
    { x: 42, open: 51, high: 40, low: 54, close: 43, bull: true },
    { x: 56, open: 43, high: 31, low: 46, close: 34, bull: true },
    { x: 70, open: 34, high: 29, low: 42, close: 39, bull: false },
    { x: 84, open: 39, high: 35, low: 45, close: 37, bull: true },
    { x: 98, open: 37, high: 24, low: 40, close: 27, bull: true },
    { x: 112, open: 27, high: 22, low: 34, close: 31, bull: false },
    { x: 126, open: 31, high: 20, low: 33, close: 22, bull: true },
    { x: 140, open: 22, high: 15, low: 26, close: 18, bull: true },
    { x: 154, open: 18, high: 12, low: 22, close: 15, bull: true },
    { x: 168, open: 15, high: 9, low: 18, close: 11, bull: true },
  ],
}

const PRIMARY_CURVES: Record<ChartArchetype, string> = {
  trend: 'M 8 58 C 44 50, 74 40, 104 32 C 132 24, 152 17, 174 12',
  mean_reversion: 'M 8 34 C 24 20, 38 22, 54 44 C 70 56, 86 40, 106 24 C 122 18, 138 46, 154 40 C 162 36, 168 30, 174 28',
  breakout: 'M 8 42 C 36 40, 66 40, 88 38 C 102 32, 118 22, 140 17 C 154 14, 164 12, 174 11',
  custom_dsl: 'M 8 54 C 32 48, 52 38, 76 37 C 98 34, 120 24, 144 18 C 156 15, 166 13, 174 11',
}

const SECONDARY_CURVES: Record<ChartArchetype, string | null> = {
  trend: 'M 8 63 C 48 56, 84 48, 118 39 C 142 33, 158 27, 174 23',
  mean_reversion: null,
  breakout: 'M 8 46 C 46 44, 78 44, 102 36 C 126 29, 152 24, 174 21',
  custom_dsl: 'M 8 59 C 42 54, 76 46, 110 38 C 136 32, 156 26, 174 22',
}

const SIGNAL_POINTS: Record<ChartArchetype, { x: number; y: number }> = {
  trend: { x: 140, y: 22 },
  mean_reversion: { x: 84, y: 46 },
  breakout: { x: 98, y: 27 },
  custom_dsl: { x: 98, y: 29 },
}

const candles = computed(() => CANDLE_SERIES[props.archetype])
const primaryCurve = computed(() => PRIMARY_CURVES[props.archetype])
const secondaryCurve = computed(() => SECONDARY_CURVES[props.archetype])
const signalPoint = computed(() => SIGNAL_POINTS[props.archetype])
const areaPath = computed(() => `${primaryCurve.value} L 174 72 L 8 72 Z`)
</script>
