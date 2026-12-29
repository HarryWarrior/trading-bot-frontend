<template>
  <header class="glass-canvas sticky top-0 z-40 w-full h-16 border-b px-4 sm:px-6 flex items-center justify-between gap-4">
    <!-- Left: Workspace Selector -->
    <div class="flex items-center gap-4">
      <div class="relative">
        <button
          type="button"
          class="t-press flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-zinc-100/80 dark:hover:bg-white/[0.06] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
          :aria-expanded="isWorkspaceMenuOpen"
          @click="isWorkspaceMenuOpen = !isWorkspaceMenuOpen"
        >
          <div class="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center text-caption font-semibold shadow-button-primary">
            {{ workspaceName.charAt(0) }}
          </div>
          <span class="text-body font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-[144px]">
            {{ workspaceName }}
          </span>
          <span class="text-micro uppercase px-1.5 py-0.5 rounded bg-zinc-100/90 dark:bg-white/[0.08] text-zinc-600 dark:text-zinc-300 border border-zinc-200/80 dark:border-white/[0.1]">
            {{ planBadge }}
          </span>
          <ChevronDown
            :class="[
              'w-3.5 h-3.5 text-zinc-400 transition-transform duration-150',
              isWorkspaceMenuOpen ? 'rotate-180' : ''
            ]"
            aria-hidden="true"
          />
        </button>

        <!-- Origin-Aware Dropdown Menu (transitions.dev: t-dropdown) -->
        <Transition name="t-dropdown">
          <div
            v-if="isWorkspaceMenuOpen"
            data-origin="top-left"
            class="t-dropdown glass-elevated absolute left-0 mt-2 w-60 p-1.5 z-50"
          >
            <div class="px-2.5 py-1.5 text-micro uppercase text-zinc-400">Workspaces</div>
            <button
              type="button"
              class="t-press w-full flex items-center justify-between px-3 py-2 text-caption font-medium rounded-xl text-zinc-900 dark:text-zinc-100 bg-zinc-100/80 dark:bg-white/[0.08] text-left"
              @click="isWorkspaceMenuOpen = false"
            >
              <span>{{ workspaceName }}</span>
              <Check class="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            </button>
          </div>
        </Transition>
      </div>
    </div>

    <!-- Center: Search Trigger (Command Palette) -->
    <div class="hidden md:flex items-center">
      <button
        type="button"
        class="t-press flex items-center gap-3 w-64 lg:w-80 h-10 px-3 text-caption text-zinc-500 dark:text-zinc-400 bg-white/60 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-white/[0.09] hover:border-zinc-300 dark:hover:border-white/[0.16] rounded-xl shadow-subtle cursor-pointer backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        @click="$emit('open-search')"
      >
        <Search class="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
        <span class="flex-1 text-left truncate">Search trades, metrics, models...</span>
        <kbd class="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-white/90 dark:bg-zinc-800/90 text-zinc-500 dark:text-zinc-400 border border-zinc-200/80 dark:border-white/[0.1] rounded">
          ⌘K
        </kbd>
      </button>
    </div>

    <!-- Right: Feature Actions, Theme, Language & User Avatar -->
    <div class="flex items-center gap-2">
      <slot name="actions" />

      <!-- Theme Toggle Button -->
      <AppThemeToggle />

      <!-- Language Toggle -->
      <button
        type="button"
        class="t-press h-8 px-2.5 text-caption font-semibold rounded-lg border border-zinc-200/90 dark:border-white/[0.1] bg-white/75 dark:bg-zinc-900/70 backdrop-blur-md text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-zinc-800/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        @click="toggleLanguage"
      >
        {{ currentLocale.toUpperCase() }}
      </button>

      <!-- User Menu -->
      <div class="relative">
        <button
          type="button"
          class="t-press t-press--icon w-8 h-8 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center text-caption font-semibold ring-1 ring-zinc-200 dark:ring-white/20 cursor-pointer shadow-button-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
          :aria-label="userEmail || userName || 'User menu'"
          :aria-expanded="isUserMenuOpen"
          @click="isUserMenuOpen = !isUserMenuOpen"
        >
          {{ userInitials }}
        </button>

        <Transition name="t-dropdown">
          <div
            v-if="isUserMenuOpen"
            data-origin="top-right"
            class="t-dropdown glass-elevated absolute right-0 mt-2 w-64 p-1.5 z-50"
          >
            <div class="px-3 py-2 space-y-1 border-b border-zinc-200/70 dark:border-white/[0.08] mb-1">
              <p class="text-body font-semibold text-zinc-900 dark:text-zinc-50 truncate">{{ userName }}</p>
              <p v-if="userEmail" class="text-caption text-zinc-500 dark:text-zinc-400 truncate">{{ userEmail }}</p>
              <span
                v-if="userRole"
                class="inline-block text-micro uppercase px-1.5 py-0.5 rounded bg-zinc-100/90 dark:bg-white/[0.08] text-zinc-600 dark:text-zinc-300 border border-zinc-200/80 dark:border-white/[0.1]"
              >
                {{ userRole }}
              </span>
            </div>
            <NuxtLink
              to="/activity"
              class="t-press flex items-center gap-2 w-full text-left px-3 py-2 text-caption font-medium rounded-xl text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-white/[0.06]"
              @click="isUserMenuOpen = false"
            >
              <Activity class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>{{ t('nav.activity') }}</span>
            </NuxtLink>
            <button
              type="button"
              class="t-press flex items-center gap-2 w-full text-left px-3 py-2 text-caption font-medium rounded-xl text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-white/[0.06]"
              @click="isUserMenuOpen = false; $emit('sign-out')"
            >
              <LogOut class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>{{ t('auth.sign_out') }}</span>
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Activity, Check, ChevronDown, LogOut, Search } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import AppThemeToggle from './AppThemeToggle.vue'

withDefaults(defineProps<{
  workspaceName?: string
  planBadge?: string
  userInitials?: string
  userName?: string
  userEmail?: string
  userRole?: string
}>(), {
  workspaceName: 'Trading Bot HQ',
  planBadge: 'PRO',
  userInitials: '?',
  userName: '',
  userEmail: '',
  userRole: ''
})

defineEmits<{
  (e: 'open-search'): void
  (e: 'sign-out'): void
}>()

const { locale: currentLocale, setLocale, t } = useI18n()
const isWorkspaceMenuOpen = ref(false)
const isUserMenuOpen = ref(false)

const toggleLanguage = () => {
  const next = currentLocale.value === 'en' ? 'es' : 'en'
  setLocale(next)
}
</script>
