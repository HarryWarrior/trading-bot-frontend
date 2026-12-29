<template>
  <div class="relative inline-flex items-center group cursor-help">
    <slot />

    <!-- Tooltip Floating Bubble (transitions.dev: t-tooltip + Tier 2 Layered Glass) -->
    <div
      role="tooltip"
      class="t-tooltip absolute bottom-full left-1/2 mb-2 flex flex-col items-center z-50"
    >
      <div class="glass-elevated text-zinc-800 dark:text-zinc-100 text-caption rounded-xl py-2 px-3 max-w-xs text-center whitespace-normal leading-relaxed">
        <span v-if="title" class="font-semibold text-zinc-950 dark:text-white block mb-0.5">{{ title }}</span>
        <span class="text-zinc-600 dark:text-zinc-300">{{ text }}</span>
      </div>
      <!-- Pointer -->
      <div class="w-2 h-2 bg-white/90 dark:bg-zinc-900/90 border-r border-b border-zinc-200/90 dark:border-white/[0.12] transform rotate-45 -mt-1" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  text: string
  title?: string
}>()
</script>
