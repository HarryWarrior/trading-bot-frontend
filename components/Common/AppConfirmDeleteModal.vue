<template>
  <AppModal
    :is-open="isOpen"
    max-width="md"
    @close="handleCancel"
  >
    <template #header>
      <div class="flex items-center gap-3 text-red-600 dark:text-red-400">
        <div class="w-8 h-8 rounded-lg bg-red-100/90 dark:bg-red-950/60 border border-red-200/70 dark:border-red-800/40 flex items-center justify-center shrink-0">
          <AlertTriangle class="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <h3 class="text-section-title text-zinc-900 dark:text-zinc-50">
            {{ title }}
          </h3>
        </div>
      </div>
    </template>

    <div class="space-y-4">
      <p class="text-body text-zinc-600 dark:text-zinc-400">
        {{ message || 'This action cannot be undone. This will permanently remove the selected item and all associated data.' }}
      </p>

      <div v-if="confirmText" class="space-y-2 p-4 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/50 border border-zinc-200/80 dark:border-white/[0.08]">
        <label class="text-caption font-medium text-zinc-700 dark:text-zinc-300 block">
          To confirm, type <span class="tabular-nums-mono font-semibold text-zinc-900 dark:text-zinc-100">{{ confirmText }}</span>:
        </label>
        <AppInput
          v-model="inputConfirmation"
          :placeholder="confirmText"
          size="sm"
        />
      </div>
    </div>

    <template #footer>
      <AppButton
        variant="secondary"
        size="sm"
        @click="handleCancel"
      >
        Cancel
      </AppButton>
      <AppButton
        variant="danger"
        size="sm"
        :disabled="isConfirmDisabled"
        :loading="loading"
        @click="handleConfirm"
      >
        <template #startIcon>
          <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
        </template>
        Confirm Delete
      </AppButton>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { AlertTriangle, Trash2 } from 'lucide-vue-next'
import AppModal from './AppModal.vue'
import AppButton from './AppButton.vue'
import AppInput from './AppInput.vue'

const props = withDefaults(defineProps<{
  isOpen: boolean
  title?: string
  message?: string
  confirmText?: string
  loading?: boolean
}>(), {
  title: 'Delete Confirmation',
  message: '',
  confirmText: '',
  loading: false
})

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

const inputConfirmation = ref('')

watch(() => props.isOpen, (open) => {
  if (open) {
    inputConfirmation.value = ''
  }
})

const isConfirmDisabled = computed(() => {
  if (!props.confirmText) return false
  return inputConfirmation.value.trim() !== props.confirmText.trim()
})

const handleConfirm = () => {
  if (!isConfirmDisabled.value) {
    emit('confirm')
  }
}

const handleCancel = () => {
  emit('cancel')
}
</script>
