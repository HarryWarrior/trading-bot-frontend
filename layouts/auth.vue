<template>
  <div class="relative min-h-screen flex flex-col items-center justify-center p-6 sm:p-8 overflow-hidden">
    <AppAmbientBackground variant="auth" />

    <div class="relative z-10 w-full flex flex-col items-center justify-center flex-1">
      <div class="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
        <AppThemeToggle />
        <button
          type="button"
          class="t-press h-8 px-2.5 text-caption font-semibold rounded-lg border border-zinc-200/90 dark:border-white/[0.1] bg-white/75 dark:bg-zinc-900/70 backdrop-blur-md text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-zinc-800/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
          @click="setLocale(locale === 'en' ? 'es' : 'en')"
        >
          {{ locale.toUpperCase() }}
        </button>
      </div>
      <div class="w-full max-w-md">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'

const { locale, setLocale } = useI18n()
</script>
