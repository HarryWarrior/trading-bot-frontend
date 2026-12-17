<template>
  <div
    v-if="visible && resolvedRouteKey"
    data-testid="help-first-visit-banner"
    class="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    role="region"
    :aria-label="t('help.banner.title')"
  >
    <div class="flex items-start sm:items-center gap-3 min-w-0">
      <div class="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
        <Compass class="w-4 h-4" aria-hidden="true" />
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <AppBadge variant="success" size="xs">{{ t('help.banner.badge') }}</AppBadge>
          <p class="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {{ bannerTitle }}
          </p>
        </div>
        <p class="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
          {{ bannerSubtitle }}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <AppButton size="xs" variant="primary" @click="startTour(resolvedRouteKey)">
        <template #startIcon><PlayCircle class="w-3.5 h-3.5" aria-hidden="true" /></template>
        {{ t('help.banner.start_guide') }}
      </AppButton>
      <AppButton size="xs" variant="secondary" @click="openGlossary()">
        <template #startIcon><BookOpen class="w-3.5 h-3.5" aria-hidden="true" /></template>
        {{ t('help.banner.open_glossary') }}
      </AppButton>
      <button
        type="button"
        class="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
        :aria-label="t('help.banner.dismiss')"
        @click="dismissBanner(resolvedRouteKey)"
      >
        <X class="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from '#app'
import { BookOpen, Compass, PlayCircle, X } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import { HELP_TOURS } from '../data/tours'
import { useContextualHelp } from '../composables/useContextualHelp'
import type { TourRouteKey } from '../types/help'

const props = defineProps<{
  routeKey?: TourRouteKey | null
}>()

const route = useRoute()
const { t } = useI18n()
const {
  locale,
  isBannerVisible,
  startTour,
  dismissBanner,
  openGlossary,
  resolveTourRouteKey,
} = useContextualHelp()

const resolvedRouteKey = computed<TourRouteKey | null>(
  () => props.routeKey ?? resolveTourRouteKey(route.path),
)

const visible = computed(() => isBannerVisible(resolvedRouteKey.value))

const bannerTitle = computed(() => {
  if (!resolvedRouteKey.value) return t('help.banner.title')
  return HELP_TOURS[resolvedRouteKey.value].title[locale.value]
})

const bannerSubtitle = computed(() => {
  if (!resolvedRouteKey.value) return t('help.banner.subtitle')
  return HELP_TOURS[resolvedRouteKey.value].description[locale.value]
})
</script>
