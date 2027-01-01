<template>
  <aside class="glass-canvas w-64 h-[calc(100vh-4rem)] sticky top-16 border-r p-4 flex flex-col justify-between shrink-0 select-none">
    <div class="space-y-6">
      <!-- Section: Navigation -->
      <nav aria-label="Primary" class="space-y-1">
        <p class="px-3 text-micro uppercase text-zinc-400 dark:text-zinc-500 mb-2">
          {{ t('nav.workstation') }}
        </p>

        <NuxtLink
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          :class="[
            't-press group flex items-center justify-between px-3 py-2 rounded-xl text-body font-medium border',
            isActive(item.path)
              ? 'bg-zinc-900/[0.06] dark:bg-white/[0.08] border-zinc-200/90 dark:border-white/[0.12] text-zinc-950 dark:text-white font-semibold shadow-subtle'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-white/[0.04] hover:text-zinc-900 dark:hover:text-zinc-100'
          ]"
        >
          <div class="flex items-center gap-3 min-w-0">
            <component
              :is="item.icon"
              :class="[
                'w-4 h-4 shrink-0 transition-colors duration-150',
                isActive(item.path)
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300'
              ]"
              aria-hidden="true"
            />
            <span class="truncate">{{ t(item.labelKey) }}</span>
          </div>
          <span
            v-if="isActive(item.path)"
            class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
            aria-hidden="true"
          />
        </NuxtLink>
      </nav>
    </div>

    <!-- Bottom: Activity & Support -->
    <div class="pt-4 border-t border-zinc-200/70 dark:border-white/[0.08] space-y-1">
      <NuxtLink
        to="/activity"
        :class="[
          't-press flex items-center gap-3 px-3 py-2 rounded-xl text-caption font-medium border',
          isActive('/activity')
            ? 'bg-zinc-900/[0.06] dark:bg-white/[0.08] border-zinc-200/90 dark:border-white/[0.12] text-zinc-950 dark:text-white font-semibold'
            : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/70 dark:hover:bg-white/[0.04]'
        ]"
      >
        <ShieldCheck class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{{ t('nav.activity') }}</span>
      </NuxtLink>
      <a
        href="https://github.com"
        target="_blank"
        rel="noopener noreferrer"
        class="t-press flex items-center gap-3 px-3 py-2 rounded-xl text-caption text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/70 dark:hover:bg-white/[0.04]"
      >
        <FileText class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Documentation & API</span>
      </a>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useRoute } from '#app'
import {
  BookOpen,
  Bot,
  FileText,
  LayoutDashboard,
  Plug,
  ShieldCheck,
  Upload,
} from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'

const route = useRoute()
const { t } = useI18n()

const navItems = [
  { labelKey: 'nav.dashboard', path: '/journal', icon: LayoutDashboard },
  { labelKey: 'nav.trades', path: '/trades', icon: BookOpen },
  { labelKey: 'nav.upload', path: '/upload', icon: Upload },
  { labelKey: 'nav.mt5', path: '/mt5', icon: Plug },
  { labelKey: 'nav.strategies', path: '/strategies', icon: Bot },
]

const isActive = (path: string) => {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>
