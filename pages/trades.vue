<template>
  <div class="max-w-6xl mx-auto p-6 md:p-8 space-y-6">
    <header class="border-b border-zinc-200/70 dark:border-white/[0.08] pb-6 flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <h1 class="text-page-title text-zinc-950 dark:text-zinc-50">{{ t('journal.trades.title') }}</h1>
        <p class="text-caption text-zinc-500 dark:text-zinc-400">{{ t('journal.trades.subtitle') }}</p>
      </div>
      <NuxtLink to="/upload">
        <AppButton size="sm">{{ t('actions.upload') }}</AppButton>
      </NuxtLink>
    </header>
    <HelpFirstVisitBanner route-key="journal" />
    <TradesPanel />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'
import AppButton from '~/components/Common/AppButton.vue'
import { TradesPanel } from '~/features/journal'

const { t } = useI18n()
useHead({ title: 'Trades' })
</script>
