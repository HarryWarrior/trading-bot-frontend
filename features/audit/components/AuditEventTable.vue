<template>
  <section class="space-y-4">
    <!-- Filters & Manual Refresh -->
    <div class="dub-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 flex-1 min-w-0 items-end">
          <div class="lg:col-span-2">
            <AppInput
              v-model="searchQuery"
              :label="t('audit.filters.search_label')"
              :placeholder="t('audit.filters.search_placeholder')"
            />
          </div>

          <label class="block">
            <span class="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{{ t('audit.filters.outcome_label') }}</span>
            <select v-model="outcome" :class="controlClass" @change="applyImmediate">
              <option value="">{{ t('audit.filters.outcome_all') }}</option>
              <option v-for="item in AUDIT_OUTCOMES" :key="item" :value="item">
                {{ t(outcomeLabelKey(item)) }}
              </option>
            </select>
          </label>

          <label class="block">
            <span class="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{{ t('audit.filters.service_label') }}</span>
            <select v-model="service" :class="controlClass" @change="applyImmediate">
              <option value="">{{ t('audit.filters.service_all') }}</option>
              <option v-for="svc in AUDIT_SERVICES" :key="svc" :value="svc">
                {{ formatAuditService(svc, t) }}
              </option>
            </select>
          </label>

          <AppInput
            v-model="actionFilter"
            :label="t('audit.filters.action_label')"
            :placeholder="t('audit.filters.action_placeholder')"
          />

          <div class="grid grid-cols-2 gap-2">
            <label class="block">
              <span class="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{{ t('audit.filters.from_label') }}</span>
              <input v-model="fromDate" type="date" :class="controlClass" @change="applyImmediate" />
            </label>
            <label class="block">
              <span class="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{{ t('audit.filters.to_label') }}</span>
              <input v-model="toDate" type="date" :class="controlClass" @change="applyImmediate" />
            </label>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0 self-end">
          <AppButton
            v-if="hasFilters"
            variant="subtle"
            size="sm"
            @click="clearAll"
          >
            {{ t('audit.filters.clear') }}
          </AppButton>
          <AppButton
            variant="secondary"
            size="sm"
            :loading="isLoading"
            @click="loadEvents()"
          >
            <template #startIcon><RefreshCw class="w-3.5 h-3.5" /></template>
            {{ t('audit.refresh') }}
          </AppButton>
        </div>
      </div>

      <p v-if="rangeError" class="text-xs text-rose-600 dark:text-rose-400 font-medium" role="alert">
        {{ t('audit.filters.range_error') }}
      </p>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="isLoading && !loaded" class="space-y-2" aria-busy="true">
      <AppSkeleton v-for="row in 6" :key="row" height="h-12" />
    </div>

    <!-- Error Banner with Trace ID -->
    <AppErrorBanner
      v-else-if="error"
      :message="t(auditErrorKey(error))"
      :code="error"
      :status="errorStatus"
      :request-id="errorRequestId"
      retryable
      @retry="loadEvents()"
    />

    <!-- Empty State -->
    <AppEmptyState
      v-else-if="!events.length"
      :title="hasFilters ? t('audit.empty_filtered.title') : t('audit.empty.title')"
      :description="hasFilters ? t('audit.empty_filtered.description') : t('audit.empty.description')"
      :action-label="hasFilters ? t('audit.empty_filtered.action') : ''"
      @action="clearAll"
    >
      <template #icon><ShieldCheck class="w-6 h-6" /></template>
    </AppEmptyState>

    <!-- Audit Events Table -->
    <template v-else>
      <div
        class="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
        :class="{ 'opacity-60': isLoading }"
      >
        <table class="w-full text-sm">
          <thead class="bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-500 text-left">
            <tr>
              <th class="px-3.5 py-2.5 whitespace-nowrap font-semibold">{{ t('audit.table.timestamp') }}</th>
              <th class="px-3.5 py-2.5 whitespace-nowrap font-semibold">{{ t('audit.table.action') }}</th>
              <th class="px-3.5 py-2.5 whitespace-nowrap font-semibold">{{ t('audit.table.service') }}</th>
              <th class="px-3.5 py-2.5 whitespace-nowrap font-semibold">{{ t('audit.table.outcome') }}</th>
              <th class="px-3.5 py-2.5 whitespace-nowrap font-semibold">{{ t('audit.table.device_ip') }}</th>
              <th class="px-3.5 py-2.5 whitespace-nowrap font-semibold">{{ t('audit.table.trace_id') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="event in events"
              :key="event.eventId"
              class="border-t border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors"
            >
              <td class="px-3.5 py-3 whitespace-nowrap text-xs font-mono text-zinc-500 dark:text-zinc-400">
                {{ formatAuditTime(event.createdAt) }}
              </td>
              <td class="px-3.5 py-3">
                <div class="font-medium text-zinc-900 dark:text-zinc-100">
                  {{ formatAuditAction(event.action, t) }}
                </div>
                <div class="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                  <span>{{ event.action }}</span>
                  <span v-if="event.resourceType || event.resourceId">·</span>
                  <span v-if="event.resourceType || event.resourceId">
                    {{ [event.resourceType, event.resourceId].filter(Boolean).join(':') }}
                  </span>
                </div>
              </td>
              <td class="px-3.5 py-3 whitespace-nowrap">
                <div class="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  {{ formatAuditService(event.service, t) }}
                </div>
                <div class="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {{ t(actorRoleLabelKey(event.actorRole)) }}
                </div>
              </td>
              <td class="px-3.5 py-3 whitespace-nowrap">
                <AppBadge :variant="outcomeBadgeVariant(event.outcome)" dot>
                  {{ t(outcomeLabelKey(event.outcome)) }}
                </AppBadge>
              </td>
              <td class="px-3.5 py-3 whitespace-nowrap">
                <div class="text-xs text-zinc-700 dark:text-zinc-300">
                  {{ summarizeUserAgent(event.userAgent) }}
                </div>
                <div class="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {{ formatClientIp(event.clientIp) }}
                </div>
              </td>
              <td class="px-3.5 py-3 whitespace-nowrap">
                <div v-if="event.requestId" class="inline-flex items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                    {{ event.requestId }}
                  </span>
                  <button
                    type="button"
                    class="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
                    :title="copiedEventId === event.eventId ? t('errorBanner.copied') : t('errorBanner.copy')"
                    :aria-label="copiedEventId === event.eventId ? t('errorBanner.copied') : t('errorBanner.copy')"
                    @click="copyRequestId(event.eventId, event.requestId)"
                  >
                    <Check v-if="copiedEventId === event.eventId" class="w-3.5 h-3.5 text-emerald-500" />
                    <Copy v-else class="w-3.5 h-3.5" />
                  </button>
                </div>
                <span v-else class="text-xs text-zinc-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <AppPagination
        v-if="pagination"
        :current-page="pagination.page"
        :page-size="pagination.pageSize"
        :total-items="total"
        @change="onPageChange"
      />
    </template>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Check, Copy, RefreshCw, ShieldCheck } from 'lucide-vue-next'
import AppBadge from '~/components/Common/AppBadge.vue'
import AppButton from '~/components/Common/AppButton.vue'
import AppEmptyState from '~/components/Common/AppEmptyState.vue'
import AppErrorBanner from '~/components/Common/AppErrorBanner.vue'
import AppInput from '~/components/Common/AppInput.vue'
import AppPagination from '~/components/Common/AppPagination.vue'
import AppSkeleton from '~/components/Common/AppSkeleton.vue'
import { copyTraceId } from '~/composables/errorBanner'
import { useI18n } from '~/composables/useI18n'
import {
  AUDIT_OUTCOMES,
  AUDIT_SERVICES,
  actorRoleLabelKey,
  auditErrorKey,
  formatAuditAction,
  formatAuditService,
  formatAuditTime,
  formatClientIp,
  outcomeBadgeVariant,
  outcomeLabelKey,
  summarizeUserAgent,
} from '../composables/auditView'
import { useAuditEvents } from '../composables/useAuditEvents'
import type { AuditOutcome } from '../types/audit'

const { t } = useI18n()
const {
  events,
  pagination,
  total,
  filters,
  isLoading,
  loaded,
  error,
  errorStatus,
  errorRequestId,
  rangeError,
  hasFilters,
  loadEvents,
  setFilter,
  resetFilters,
} = useAuditEvents()

const controlClass =
  'w-full h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20'

const searchQuery = ref(filters.value.q ?? '')
const actionFilter = ref(filters.value.action ?? '')
const service = ref(filters.value.service ?? '')
const outcome = ref<AuditOutcome | ''>(filters.value.outcome ?? '')
const fromDate = ref(filters.value.from ?? '')
const toDate = ref(filters.value.to ?? '')
const copiedEventId = ref<string | null>(null)

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let copyTimer: ReturnType<typeof setTimeout> | null = null

const applyImmediate = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  void setFilter({
    q: searchQuery.value,
    action: actionFilter.value,
    service: service.value,
    outcome: outcome.value,
    from: fromDate.value,
    to: toDate.value,
  })
}

watch([searchQuery, actionFilter], () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(applyImmediate, 300)
})

const clearAll = async () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  searchQuery.value = ''
  actionFilter.value = ''
  service.value = ''
  outcome.value = ''
  fromDate.value = ''
  toDate.value = ''
  await resetFilters()
}

const onPageChange = async ({ page, pageSize }: { page: number; pageSize: number }) => {
  if (pageSize !== (filters.value.pageSize ?? 20)) {
    await setFilter({ page: 1, pageSize })
  } else {
    await setFilter({ page })
  }
}

const copyRequestId = async (eventId: string, requestId: string) => {
  const ok = await copyTraceId(requestId)
  if (!ok) return
  copiedEventId.value = eventId
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copiedEventId.value = null
  }, 2000)
}

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  if (copyTimer) clearTimeout(copyTimer)
})

onMounted(() => {
  void loadEvents()
})
</script>
