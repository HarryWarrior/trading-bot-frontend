<template>
  <div class="w-full space-y-6">
    <div class="text-center space-y-2">
      <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-button-primary mb-2">
        <Sparkles class="w-5 h-5" aria-hidden="true" />
      </div>
      <h1 class="text-page-title text-zinc-950 dark:text-zinc-50">{{ title }}</h1>
      <p v-if="subtitle" class="text-body text-zinc-600 dark:text-zinc-400">{{ subtitle }}</p>
    </div>
    <div class="glass-elevated p-6 sm:p-8 space-y-6">
      <slot />
    </div>
    <div class="text-center text-caption text-zinc-500 dark:text-zinc-400">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Sparkles } from 'lucide-vue-next'

defineProps<{ title: string; subtitle?: string }>()
</script>
