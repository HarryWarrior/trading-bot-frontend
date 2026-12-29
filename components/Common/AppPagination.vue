<template>
  <div class="glass-surface flex flex-wrap items-center justify-between gap-4 py-3 px-4 mt-4">
    <div class="text-caption text-zinc-500 dark:text-zinc-400">
      {{ t('pagination.showing') }}
      <span class="tabular-nums-mono font-semibold text-zinc-900 dark:text-zinc-100">{{ startIndex }}</span>
      –
      <span class="tabular-nums-mono font-semibold text-zinc-900 dark:text-zinc-100">{{ endIndex }}</span>
      {{ t('pagination.of') }}
      <span class="tabular-nums-mono font-semibold text-zinc-900 dark:text-zinc-100">{{ totalItems }}</span>
    </div>

    <div class="flex items-center gap-4 flex-wrap">
      <!-- Page Size Selector -->
      <div class="flex items-center gap-2">
        <label class="text-caption text-zinc-500 dark:text-zinc-400">{{ t('pagination.rows_per_page') }}:</label>
        <select
          :value="pageSize"
          class="h-8 rounded-lg border border-zinc-200/90 dark:border-white/[0.1] bg-white/80 dark:bg-zinc-950/70 px-2 text-caption tabular-nums-mono text-zinc-800 dark:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer"
          @change="onPageSizeChange"
        >
          <option v-for="size in [10, 20, 50, 100]" :key="size" :value="size">
            {{ size }}
          </option>
        </select>
      </div>

      <!-- Arrow Controls -->
      <div class="flex items-center gap-1">
        <button
          type="button"
          :disabled="currentPage <= 1"
          class="t-press t-press--icon inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200/90 dark:border-white/[0.1] bg-white/80 dark:bg-zinc-900/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-700 dark:text-zinc-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
          :title="t('pagination.previous')"
          :aria-label="t('pagination.previous')"
          @click="goToPage(currentPage - 1)"
        >
          <ChevronLeft class="w-4 h-4" aria-hidden="true" />
        </button>

        <span class="text-caption tabular-nums-mono text-zinc-600 dark:text-zinc-300 px-2">
          {{ currentPage }} / {{ totalPages || 1 }}
        </span>

        <button
          type="button"
          :disabled="currentPage >= totalPages"
          class="t-press t-press--icon inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200/90 dark:border-white/[0.1] bg-white/80 dark:bg-zinc-900/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed text-zinc-700 dark:text-zinc-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
          :title="t('pagination.next')"
          :aria-label="t('pagination.next')"
          @click="goToPage(currentPage + 1)"
        >
          <ChevronRight class="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'

const { t } = useI18n()

const props = withDefaults(defineProps<{
  currentPage?: number
  pageSize?: number
  totalItems?: number
}>(), {
  currentPage: 1,
  pageSize: 20,
  totalItems: 0
})

const emit = defineEmits<{
  (e: 'update:currentPage', page: number): void
  (e: 'update:pageSize', size: number): void
  (e: 'change', payload: { page: number; pageSize: number }): void
}>()

const totalPages = computed(() => Math.ceil(props.totalItems / props.pageSize) || 1)

const startIndex = computed(() => {
  if (props.totalItems === 0) return 0
  return (props.currentPage - 1) * props.pageSize + 1
})

const endIndex = computed(() => {
  return Math.min(props.currentPage * props.pageSize, props.totalItems)
})

const goToPage = (page: number) => {
  if (page < 1 || page > totalPages.value) return
  emit('update:currentPage', page)
  emit('change', { page, pageSize: props.pageSize })
}

const onPageSizeChange = (event: Event) => {
  const target = event.target as HTMLSelectElement
  const newSize = Number(target.value)
  emit('update:pageSize', newSize)
  emit('update:currentPage', 1)
  emit('change', { page: 1, pageSize: newSize })
}
</script>
