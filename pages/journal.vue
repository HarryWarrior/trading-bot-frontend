<template>
  <div class="space-y-6 p-6 md:p-8 max-w-7xl mx-auto">
    <header class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200/70 dark:border-white/[0.08]">
      <div class="space-y-1">
        <h1 class="text-page-title text-zinc-950 dark:text-zinc-50">{{ t('analytics.title') }}</h1>
        <p class="text-caption text-zinc-500 dark:text-zinc-400">{{ t('analytics.subtitle') }}</p>
      </div>
      <NuxtLink to="/upload">
        <AppButton variant="secondary" size="sm">{{ t('nav.upload') }}</AppButton>
      </NuxtLink>
    </header>
    <HelpFirstVisitBanner route-key="analytics" />
    <AnalyticsDashboard />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'
import AppButton from '~/components/Common/AppButton.vue'
import { AnalyticsDashboard } from '~/features/analytics'

const { t } = useI18n()
useHead({ title: 'Dashboard' })
</script>
