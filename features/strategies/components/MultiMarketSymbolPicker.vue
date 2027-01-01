<template>
  <div class="glass-surface p-4 space-y-4" data-testid="multi-market-symbol-picker">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-card-title text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
          <Globe class="w-4 h-4 text-emerald-500" aria-hidden="true" />
          <span>{{ t('strategies.multimarket.picker_title') }}</span>
          <AppBadge variant="neutral" size="xs">
            <span class="tabular-nums-mono">{{ modelValue.length }} / 20</span>
          </AppBadge>
        </h3>
        <p class="text-caption text-zinc-500 dark:text-zinc-400">
          {{ t('strategies.multimarket.picker_hint') }}
        </p>
      </div>
      <AppButton
        v-if="missingSymbols.length > 0"
        type="button"
        variant="secondary"
        size="xs"
        data-testid="sync-missing-markets-btn"
        :loading="syncingCandles"
        :disabled="!canSyncCandles"
        @click="$emit('sync-missing', missingSymbols)"
      >
        <template #startIcon>
          <RefreshCw class="w-3.5 h-3.5" aria-hidden="true" />
        </template>
        {{ t('strategies.multimarket.sync_missing_btn') }} ({{ missingSymbols.length }})
      </AppButton>
    </div>

    <!-- Custom Symbol Input + Quick Market Groups -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="flex items-center gap-2 flex-1 min-w-[220px]">
        <input
          v-model="customSymbol"
          type="text"
          data-testid="multi-market-symbol-input"
          :placeholder="t('strategies.multimarket.add_placeholder')"
          class="flex-1 h-9 rounded-xl border border-zinc-200/90 dark:border-white/[0.1] bg-white/75 dark:bg-zinc-950/60 px-3 text-body text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          @keydown.enter.prevent="addCustomSymbol"
        />
        <AppButton
          type="button"
          variant="secondary"
          size="sm"
          data-testid="multi-market-add-btn"
          :disabled="!customSymbol.trim() || modelValue.length >= 20"
          @click="addCustomSymbol"
        >
          <template #startIcon><Plus class="w-3.5 h-3.5" aria-hidden="true" /></template>
          {{ t('strategies.multimarket.add_btn') }}
        </AppButton>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-micro uppercase text-zinc-400 mr-1">
          {{ t('strategies.multimarket.quick_groups') }}:
        </span>
        <button
          v-for="group in MARKET_GROUPS"
          :key="group.key"
          type="button"
          :data-testid="`market-group-${group.key}`"
          class="t-press rounded-lg border border-zinc-200/90 dark:border-white/[0.1] bg-white/70 dark:bg-zinc-900/60 hover:border-emerald-500 px-2.5 py-1 text-caption font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer"
          @click="addGroup(group.symbols)"
        >
          + {{ t(`strategies.multimarket.group_${group.key}`) }}
        </button>
      </div>
    </div>

    <!-- Stored candle datasets for selected timeframe -->
    <div v-if="storedForTimeframe.length > 0" class="flex flex-wrap items-center gap-1.5">
      <span class="text-caption text-zinc-500 dark:text-zinc-400 mr-1">
        {{ t('strategies.multimarket.stored_label') }} {{ timeframe }}:
      </span>
      <button
        v-for="ds in storedForTimeframe"
        :key="`${ds.symbol}-${ds.timeframe}`"
        type="button"
        :data-testid="`stored-market-chip-${ds.symbol}`"
        :class="[
          't-press rounded-full border px-2.5 py-0.5 text-caption font-medium cursor-pointer',
          modelValue.includes(ds.symbol.toUpperCase())
            ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
            : 'border-zinc-200/90 dark:border-white/[0.1] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500',
        ]"
        @click="toggleSymbol(ds.symbol)"
      >
        {{ ds.symbol }} · <span class="tabular-nums-mono">{{ ds.count }}</span>
      </button>
    </div>

    <!-- Selected Symbols Chips with Readiness & Spec Source Badges -->
    <div v-if="modelValue.length > 0" class="flex flex-wrap gap-2 pt-2 border-t border-zinc-200/60 dark:border-white/[0.08]">
      <div
        v-for="sym in modelValue"
        :key="sym"
        :data-testid="`selected-market-pill-${sym}`"
        class="inline-flex items-center gap-2 rounded-xl border border-zinc-200/90 dark:border-white/[0.1] bg-white/80 dark:bg-zinc-950/70 px-3 py-1.5 text-caption"
      >
        <span class="font-semibold tabular-nums-mono text-zinc-900 dark:text-zinc-100">{{ sym }}</span>
        <AppBadge
          :variant="readyCountFor(sym) > 0 ? 'success' : 'warning'"
          size="xs"
          :data-testid="`readiness-badge-${sym}`"
        >
          {{
            readyCountFor(sym) > 0
              ? `${t('strategies.multimarket.status_ready')} (${readyCountFor(sym)})`
              : t('strategies.multimarket.status_missing')
          }}
        </AppBadge>
        <AppBadge
          :variant="hasBridgeSpec(sym) ? 'info' : 'neutral'"
          size="xs"
          :data-testid="`spec-source-badge-${sym}`"
        >
          {{
            hasBridgeSpec(sym)
              ? t('strategies.multimarket.spec_override')
              : t('strategies.multimarket.spec_default')
          }}
        </AppBadge>
        <button
          type="button"
          :aria-label="`Remove ${sym}`"
          :data-testid="`remove-market-${sym}`"
          class="t-press t-press--icon text-zinc-400 hover:text-red-500 p-0.5 rounded"
          @click="removeSymbol(sym)"
        >
          <X class="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
    <p v-else class="text-caption text-zinc-500 dark:text-zinc-400 pt-1">
      {{ t('strategies.multimarket.empty_symbols') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Globe, Plus, RefreshCw, X } from 'lucide-vue-next'
import { useI18n } from '~/composables/useI18n'
import type { BridgeSymbolSpec } from '~/features/mt5-connection'
import type { CandleSymbolInfo } from '../types'

const MARKET_GROUPS = [
  { key: 'fx', symbols: ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF'] },
  { key: 'metals', symbols: ['XAUUSD', 'XAGUSD'] },
  { key: 'indices', symbols: ['NAS100', 'US30', 'SPX500'] },
  { key: 'crypto', symbols: ['BTCUSD', 'ETHUSD'] },
] as const

const props = withDefaults(defineProps<{
  modelValue: string[]
  timeframe: string
  candleSymbols: CandleSymbolInfo[]
  bridgeSpecs?: BridgeSymbolSpec[]
  syncingCandles?: boolean
  canSyncCandles?: boolean
}>(), {
  bridgeSpecs: () => [],
  syncingCandles: false,
  canSyncCandles: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', symbols: string[]): void
  (e: 'sync-missing', symbols: string[]): void
}>()

const { t } = useI18n()
const customSymbol = ref('')

const normalizedTf = computed(() => props.timeframe.trim().toUpperCase())

const storedForTimeframe = computed(() =>
  props.candleSymbols.filter((c) => c.timeframe.toUpperCase() === normalizedTf.value),
)

const readyCountFor = (sym: string): number => {
  const upper = sym.toUpperCase()
  const match = storedForTimeframe.value.find((c) => c.symbol.toUpperCase() === upper)
  return match?.count ?? 0
}

const hasBridgeSpec = (sym: string): boolean => {
  const upper = sym.toUpperCase()
  return props.bridgeSpecs.some((s) => {
    const clean = s.symbol.toUpperCase().replace(/[#M._]+$/g, '')
    return s.symbol.toUpperCase() === upper || clean === upper
  })
}

const missingSymbols = computed(() =>
  props.modelValue.filter((sym) => readyCountFor(sym) === 0),
)

const emitUnique = (next: string[]) => {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of next) {
    const clean = raw.trim().toUpperCase()
    if (clean && !seen.has(clean) && out.length < 20) {
      seen.add(clean)
      out.push(clean)
    }
  }
  emit('update:modelValue', out)
}

const addCustomSymbol = () => {
  const parts = customSymbol.value
    .split(/[\s,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
  if (parts.length === 0) return
  emitUnique([...props.modelValue, ...parts])
  customSymbol.value = ''
}

const addGroup = (symbols: readonly string[]) => {
  emitUnique([...props.modelValue, ...symbols])
}

const toggleSymbol = (sym: string) => {
  const upper = sym.trim().toUpperCase()
  if (props.modelValue.includes(upper)) {
    emit('update:modelValue', props.modelValue.filter((s) => s !== upper))
  } else {
    emitUnique([...props.modelValue, upper])
  }
}

const removeSymbol = (sym: string) => {
  emit('update:modelValue', props.modelValue.filter((s) => s !== sym))
}
</script>
