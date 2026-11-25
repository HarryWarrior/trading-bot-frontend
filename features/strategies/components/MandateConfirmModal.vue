<template>
  <AppModal
    :is-open="isOpen"
    :title="t('strategies.mandate.title')"
    :description="t('strategies.mandate.desc')"
    :close-on-backdrop="false"
    max-width="lg"
    @close="$emit('close')"
  >
    <div class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
            {{ t('strategies.mandate.trade_mode') }}
          </label>
          <select
            v-model="expectedTradeMode"
            class="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          >
            <option value="demo">demo (FTMO / Demo MT5)</option>
            <option value="contest">contest</option>
            <option value="real">real (LIVE MONEY)</option>
          </select>
        </div>

        <AppInput
          v-model="maxDailyLossUsd"
          type="number"
          :label="t('strategies.mandate.max_loss')"
        />

        <AppInput
          v-model="maxPositionLots"
          type="number"
          :label="t('strategies.mandate.max_lots')"
        />

        <AppInput
          v-model="maxOpenPositions"
          type="number"
          :label="t('strategies.mandate.max_positions')"
        />
      </div>

      <AppInput
        v-model="allowedSymbolsText"
        :label="t('strategies.mandate.allowed_symbols')"
      />

      <AppInput
        v-model="consentPhrase"
        :label="t('strategies.mandate.consent_label')"
        placeholder="promote-live"
      />
    </div>

    <template #footer>
      <AppButton variant="subtle" @click="$emit('close')">
        {{ t('actions.cancel') }}
      </AppButton>
      <AppButton
        variant="danger"
        :disabled="!canAuthorize"
        :loading="submitting"
        @click="submit"
      >
        {{ t('strategies.mandate.confirm_btn') }}
      </AppButton>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import type { PromoteLiveInput } from '../types'

const props = defineProps<{
  isOpen: boolean
  defaultSymbol: string
  submitting: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', mandate: PromoteLiveInput): void
}>()

const { t } = useI18n()

const expectedTradeMode = ref<'demo' | 'contest' | 'real'>('demo')
const maxDailyLossUsd = ref('200')
const maxPositionLots = ref('0.20')
const maxOpenPositions = ref('2')
const allowedSymbolsText = ref(props.defaultSymbol || 'EURUSD')
const consentPhrase = ref('')

const canAuthorize = computed(
  () =>
    consentPhrase.value.trim() === 'promote-live' &&
    Number(maxDailyLossUsd.value) > 0 &&
    Number(maxPositionLots.value) > 0 &&
    Number(maxOpenPositions.value) >= 1,
)

const submit = () => {
  if (!canAuthorize.value) return
  const symbols = allowedSymbolsText.value
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  emit('confirm', {
    expectedTradeMode: expectedTradeMode.value,
    maxDailyLossUsd: Number(maxDailyLossUsd.value),
    maxPositionLots: Number(maxPositionLots.value),
    maxOpenPositions: Number(maxOpenPositions.value),
    allowedSymbols: symbols.length > 0 ? symbols : [props.defaultSymbol || 'EURUSD'],
    expiresAt,
    consentPhrase: consentPhrase.value.trim(),
  })
}
</script>
