<template>
  <div class="glass-surface flex flex-col items-center justify-center p-8 sm:p-12 text-center border-dashed">
    <!-- Icon Container -->
    <div class="w-12 h-12 rounded-xl bg-zinc-100/90 dark:bg-white/[0.06] border border-zinc-200/80 dark:border-white/[0.1] flex items-center justify-center text-zinc-500 dark:text-zinc-400 mb-4 shadow-subtle">
      <slot name="icon">
        <Inbox class="w-6 h-6" aria-hidden="true" />
      </slot>
    </div>

    <!-- Title & Description -->
    <h3 class="text-section-title text-zinc-900 dark:text-zinc-100 mb-2">
      {{ title }}
    </h3>
    <p class="text-body text-zinc-500 dark:text-zinc-400 max-w-sm mb-6">
      {{ description }}
    </p>

    <!-- Action Button Slot -->
    <div v-if="$slots.action || actionLabel">
      <slot name="action">
        <AppButton
          v-if="actionLabel"
          variant="primary"
          size="sm"
          @click="$emit('action')"
        >
          <template #startIcon>
            <Plus class="w-3.5 h-3.5" aria-hidden="true" />
          </template>
          {{ actionLabel }}
        </AppButton>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Inbox, Plus } from 'lucide-vue-next'
import AppButton from './AppButton.vue'

withDefaults(defineProps<{
  title: string
  description: string
  actionLabel?: string
}>(), {
  actionLabel: ''
})

defineEmits<{
  (e: 'action'): void
}>()
</script>
