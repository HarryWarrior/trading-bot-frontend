<template>
  <Teleport to="body">
    <Transition name="t-modal">
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        @keydown.esc="handleClose"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-zinc-950/60 backdrop-blur-md"
          aria-hidden="true"
          @click="closeOnBackdrop ? handleClose() : null"
        />

        <!-- Modal Dialog Box (Tier 3 Layered Glass + transitions.dev t-modal-panel) -->
        <div
          :class="[
            't-modal-panel glass-overlay relative w-full z-10 overflow-hidden',
            maxWidthClass,
            customClass
          ]"
        >
          <!-- Header -->
          <div v-if="title || $slots.header" class="flex items-center justify-between gap-4 px-6 py-4 border-b border-zinc-200/70 dark:border-white/[0.08]">
            <slot name="header">
              <div class="space-y-1">
                <h3 class="text-section-title text-zinc-900 dark:text-zinc-50">
                  {{ title }}
                </h3>
                <p v-if="description" class="text-caption text-zinc-500 dark:text-zinc-400">
                  {{ description }}
                </p>
              </div>
            </slot>

            <button
              v-if="showCloseButton"
              type="button"
              aria-label="Close dialog"
              class="t-press t-press--icon p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100/80 dark:hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
              @click="handleClose"
            >
              <X class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <!-- Body -->
          <div class="p-6">
            <slot />
          </div>

          <!-- Footer -->
          <div
            v-if="$slots.footer"
            class="flex items-center justify-end gap-2 px-6 py-4 bg-zinc-50/70 dark:bg-zinc-950/50 border-t border-zinc-200/70 dark:border-white/[0.08]"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { X } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  isOpen: boolean
  title?: string
  description?: string
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  showCloseButton?: boolean
  closeOnBackdrop?: boolean
  customClass?: string
}>(), {
  title: '',
  description: '',
  maxWidth: 'md',
  showCloseButton: true,
  closeOnBackdrop: true,
  customClass: ''
})

const emit = defineEmits<{
  (e: 'close'): void
}>()

const handleClose = () => {
  emit('close')
}

const maxWidthClass = computed(() => {
  switch (props.maxWidth) {
    case 'sm': return 'max-w-sm'
    case 'lg': return 'max-w-lg'
    case 'xl': return 'max-w-xl'
    case '2xl': return 'max-w-2xl'
    case 'md':
    default: return 'max-w-md'
  }
})

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.isOpen) {
    handleClose()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyDown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeyDown)
  }
})
</script>
