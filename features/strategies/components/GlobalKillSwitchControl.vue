<template>
  <div class="flex items-center gap-2">
    <AppBadge v-if="active" variant="danger" size="xs" dot>
      {{ t('strategies.halt.active_badge') }}
    </AppBadge>
    <AppButton
      v-if="!active"
      variant="danger"
      size="sm"
      @click="confirmOpen = true"
    >
      {{ t('strategies.halt.button') }}
    </AppButton>
    <AppButton
      v-else
      variant="secondary"
      size="sm"
      :loading="busy"
      @click="handleResume"
    >
      {{ t('strategies.halt.resume') }}
    </AppButton>

    <AppModal
      :is-open="confirmOpen"
      :title="t('strategies.halt.modal_title')"
      :description="t('strategies.halt.modal_desc')"
      :close-on-backdrop="false"
      max-width="md"
      @close="confirmOpen = false"
    >
      <AppInput
        v-model="haltReason"
        :label="t('strategies.halt.reason_label')"
        placeholder="Manual emergency HALT"
      />
      <template #footer>
        <AppButton variant="subtle" @click="confirmOpen = false">
          {{ t('actions.cancel') }}
        </AppButton>
        <AppButton variant="danger" :loading="busy" @click="handleHalt">
          {{ t('strategies.halt.confirm') }}
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import { useKillSwitch } from '../composables/useKillSwitch'

const { t } = useI18n()
const { active, busy, loadStatus, haltAll, resumeAll } = useKillSwitch()
const confirmOpen = ref(false)
const haltReason = ref('Emergency global HALT')

onMounted(() => {
  void loadStatus()
})

const handleHalt = async () => {
  const ok = await haltAll(haltReason.value.trim() || 'Emergency global HALT')
  if (ok) confirmOpen.value = false
}

const handleResume = async () => {
  await resumeAll()
}
</script>
