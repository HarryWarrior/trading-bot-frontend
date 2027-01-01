<template>
  <div class="max-w-6xl mx-auto p-6 md:p-8 space-y-6">
    <header class="border-b border-zinc-200/70 dark:border-white/[0.08] pb-6 space-y-1">
      <h1 class="text-page-title text-zinc-950 dark:text-zinc-50">
        {{ t('audit.title') }}
      </h1>
      <p class="text-caption text-zinc-500 dark:text-zinc-400">
        {{ t('audit.subtitle') }}
      </p>
    </header>

    <AuditEventTable />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '~/composables/useI18n'

const { t } = useI18n()
useHead({ title: 'Activity & Audit' })
</script>
