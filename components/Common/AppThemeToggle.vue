<template>
  <button
    type="button"
    :class="[
      't-press t-press--icon inline-flex items-center justify-center w-8 h-8 rounded-lg',
      'border border-zinc-200/90 dark:border-white/[0.1] bg-white/75 dark:bg-zinc-900/70 backdrop-blur-md',
      'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
      'hover:bg-white dark:hover:bg-zinc-800/80 shadow-subtle cursor-pointer',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100',
      customClass
    ]"
    :aria-label="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
    :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
    @click="toggleTheme"
  >
    <span class="t-icon-swap w-4 h-4" :data-state="isDark ? 'b' : 'a'">
      <span class="t-icon" data-icon="a">
        <Sun class="w-4 h-4 text-amber-500" aria-hidden="true" />
      </span>
      <span class="t-icon" data-icon="b">
        <Moon class="w-4 h-4 text-zinc-200" aria-hidden="true" />
      </span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '~/composables/useTheme'

defineProps<{
  customClass?: string
}>()

const { isDark, toggleTheme } = useTheme()
</script>
