<template>
  <div class="max-w-4xl mx-auto p-6 md:p-8 space-y-8">
    <section class="space-y-6">
      <header class="border-b border-zinc-200/70 dark:border-white/[0.08] pb-6 space-y-1">
        <h1 class="text-page-title text-zinc-950 dark:text-zinc-50">{{ t('mt5b.title') }}</h1>
        <p class="text-caption text-zinc-500 dark:text-zinc-400">{{ t('mt5b.subtitle') }}</p>
      </header>
      <HelpFirstVisitBanner route-key="mt5" />
      <Mt5BridgePanel />
    </section>

    <section class="space-y-6 pt-6 border-t border-dashed border-zinc-200/80 dark:border-white/[0.1]">
      <div class="space-y-1">
        <h2 class="text-section-title text-zinc-950 dark:text-zinc-50">{{ t('mt5b.legacy.title') }}</h2>
        <p class="text-caption text-zinc-500 dark:text-zinc-400">{{ t('mt5b.legacy.subtitle') }}</p>
      </div>
      <Mt5ConnectionPanel />
    </section>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'
import { Mt5BridgePanel, Mt5ConnectionPanel } from '~/features/mt5-connection'

const { t } = useI18n()
useHead({ title: 'MetaTrader 5' })
</script>
