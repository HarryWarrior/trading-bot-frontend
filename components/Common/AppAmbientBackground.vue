<template>
  <div
    class="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    aria-hidden="true"
    :data-ambient-variant="variant"
    :data-ambient-tone="tone"
  >
    <!-- Layer 1: Full-screen institutional trading charts atmospheric image -->
    <img
      src="/images/trading-charts-ambient.svg"
      alt=""
      decoding="async"
      :class="[
        'absolute inset-0 w-full h-full object-cover object-center scale-[1.02] transform-gpu transition-opacity duration-500',
        imageOpacityClass,
      ]"
    />

    <!-- Layer 2: Calibrated contrast scrim & edge vignette (light & dark mode safe) -->
    <div :class="['absolute inset-0', scrimClass]" />

    <!-- Layer 3: Multi-source GPU-composited Ambient Light (Luz ambiental) -->
    <div
      :class="[
        'absolute -top-40 left-1/2 -translate-x-1/2 w-[56rem] h-[28rem] rounded-full blur-[120px] transform-gpu',
        topOrbClass,
      ]"
    />
    <div
      :class="[
        'absolute -bottom-32 -left-24 w-[36rem] h-[28rem] rounded-full blur-[110px] transform-gpu',
        bottomLeftOrbClass,
      ]"
    />
    <div
      :class="[
        'absolute top-1/3 -right-24 w-[32rem] h-[26rem] rounded-full blur-[110px] transform-gpu',
        rightOrbClass,
      ]"
    />

    <!-- Layer 4: Subtle 8-point (32px major) architectural coordinate grid -->
    <div
      class="absolute inset-0 opacity-[0.035] dark:opacity-[0.045]"
      style="
        background-image:
          linear-gradient(to right, currentColor 1px, transparent 1px),
          linear-gradient(to bottom, currentColor 1px, transparent 1px);
        background-size: 32px 32px;
        mask-image: radial-gradient(ellipse 85% 75% at 50% 35%, black 30%, transparent 100%);
        -webkit-mask-image: radial-gradient(ellipse 85% 75% at 50% 35%, black 30%, transparent 100%);
      "
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  variant?: 'landing' | 'auth' | 'workspace'
  tone?: 'neutral' | 'emerald' | 'danger'
}>(), {
  variant: 'workspace',
  tone: 'neutral',
})

const imageOpacityClass = computed(() => {
  switch (props.variant) {
    case 'landing':
      return 'opacity-[0.16] dark:opacity-[0.55]'
    case 'auth':
      return 'opacity-[0.14] dark:opacity-[0.45]'
    case 'workspace':
    default:
      return 'opacity-[0.06] dark:opacity-[0.18]'
  }
})

const scrimClass = computed(() => {
  switch (props.variant) {
    case 'landing':
      return 'bg-gradient-to-b from-slate-50/90 via-slate-50/75 to-slate-50/95 dark:from-[#07080c]/75 dark:via-[#07080c]/60 dark:to-[#07080c]/90'
    case 'auth':
      return 'bg-gradient-to-b from-slate-50/90 via-slate-50/80 to-slate-50/95 dark:from-[#07080c]/80 dark:via-[#07080c]/70 dark:to-[#07080c]/95'
    case 'workspace':
    default:
      return 'bg-gradient-to-b from-slate-50/95 via-slate-50/90 to-slate-50/95 dark:from-[#07080c]/90 dark:via-[#07080c]/85 dark:to-[#07080c]/95'
  }
})

const topOrbClass = computed(() => {
  if (props.tone === 'danger') {
    return 'bg-rose-500/15 dark:bg-rose-500/20'
  }
  if (props.variant === 'workspace') {
    return 'bg-indigo-500/[0.08] dark:bg-indigo-500/10'
  }
  return 'bg-indigo-500/15 dark:bg-indigo-500/20'
})

const bottomLeftOrbClass = computed(() => {
  if (props.tone === 'danger') {
    return 'bg-red-500/15 dark:bg-red-500/15'
  }
  if (props.variant === 'workspace') {
    return 'bg-emerald-500/[0.07] dark:bg-emerald-500/10'
  }
  return 'bg-emerald-500/15 dark:bg-emerald-500/15'
})

const rightOrbClass = computed(() => {
  if (props.tone === 'danger') {
    return 'bg-amber-500/10 dark:bg-amber-500/10'
  }
  if (props.variant === 'workspace') {
    return 'bg-sky-500/[0.06] dark:bg-sky-500/[0.08]'
  }
  return 'bg-sky-500/10 dark:bg-sky-500/15'
})
</script>
