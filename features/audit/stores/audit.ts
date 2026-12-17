import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { auditApi } from '../api/auditApi'
import { isInvalidAuditDateRange } from '../composables/auditView'
import type { AuditEvent, AuditFilters, Pagination } from '../types/audit'

const defaultFilters = (): AuditFilters => ({
  page: 1,
  pageSize: 20,
  sortBy: 'created_at',
  sortDir: 'desc',
  q: '',
  action: '',
  service: '',
  outcome: '',
  from: '',
  to: '',
})

export const useAuditStore = defineStore('audit', () => {
  const events = ref<AuditEvent[]>([])
  const pagination = ref<Pagination | null>(null)
  const filters = ref<AuditFilters>(defaultFilters())
  const isLoading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  const errorStatus = ref<number | null>(null)
  const errorRequestId = ref<string | null>(null)

  let seq = 0

  const total = computed(() => pagination.value?.totalItems ?? 0)
  const rangeError = computed(() => isInvalidAuditDateRange(filters.value.from, filters.value.to))
  const hasFilters = computed(() => {
    const f = filters.value
    return !!(f.q || f.action || f.service || f.outcome || f.from || f.to)
  })

  const clearError = () => {
    error.value = null
    errorStatus.value = null
    errorRequestId.value = null
  }

  const loadEvents = async () => {
    if (rangeError.value) return
    const mine = ++seq
    isLoading.value = true
    clearError()
    try {
      const data = await auditApi.listAuditEvents(filters.value)
      if (mine !== seq) return
      events.value = data.items
      pagination.value = data.pagination
      loaded.value = true
    } catch (err) {
      if (mine !== seq) return
      events.value = []
      pagination.value = null
      if (err instanceof ApiError) {
        error.value = err.code
        errorStatus.value = err.status
        errorRequestId.value = err.requestId
      } else {
        error.value = 'UNKNOWN'
        errorStatus.value = null
        errorRequestId.value = null
      }
    } finally {
      if (mine === seq) isLoading.value = false
    }
  }

  const setFilter = async (patch: Partial<AuditFilters>) => {
    const resetsPage =
      patch.page === undefined &&
      (patch.q !== undefined ||
        patch.action !== undefined ||
        patch.service !== undefined ||
        patch.outcome !== undefined ||
        patch.from !== undefined ||
        patch.to !== undefined ||
        patch.pageSize !== undefined ||
        patch.sortBy !== undefined ||
        patch.sortDir !== undefined)

    filters.value = {
      ...filters.value,
      ...patch,
      page: patch.page ?? (resetsPage ? 1 : filters.value.page ?? 1),
    }
    await loadEvents()
  }

  const resetFilters = async () => {
    filters.value = defaultFilters()
    clearError()
    await loadEvents()
  }

  const reset = () => {
    seq += 1
    events.value = []
    pagination.value = null
    filters.value = defaultFilters()
    isLoading.value = false
    loaded.value = false
    clearError()
  }

  return {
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
    reset,
  }
})
