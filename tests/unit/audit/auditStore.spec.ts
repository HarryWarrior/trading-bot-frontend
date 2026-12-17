import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '~/composables/useApiClient'
import { resetUserStatePlugin, resetUserStores } from '~/composables/resetUserState'

vi.mock('~/features/audit/api/auditApi', () => ({
  auditApi: { listAuditEvents: vi.fn() },
}))

import { auditApi } from '~/features/audit/api/auditApi'
import { useAuditStore } from '~/features/audit/stores/audit'

const api = auditApi as unknown as { listAuditEvents: ReturnType<typeof vi.fn> }

const makePage = (items: Array<Record<string, unknown>>, totalItems = items.length) => ({
  items,
  pagination: {
    page: 1,
    pageSize: 20,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / 20)),
    hasNext: totalItems > 20,
    hasPrev: false,
  },
})

beforeEach(() => {
  const pinia = createPinia()
  createApp({}).use(pinia)
  pinia.use(resetUserStatePlugin)
  setActivePinia(pinia)
  api.listAuditEvents.mockReset()
})

describe('useAuditStore', () => {
  it('loads audit events, updates pagination/total, and clears errors', async () => {
    api.listAuditEvents.mockResolvedValue(
      makePage([{ eventId: 'e1', action: 'auth.sign_in', outcome: 'success', service: 'auth' }], 42),
    )
    const store = useAuditStore()
    await store.loadEvents()

    expect(store.events).toHaveLength(1)
    expect(store.total).toBe(42)
    expect(store.loaded).toBe(true)
    expect(store.isLoading).toBe(false)
    expect(store.error).toBeNull()
  })

  it('setFilter resets page to 1 when filter changes and keeps filters when paginating', async () => {
    api.listAuditEvents.mockResolvedValue(makePage([]))
    const store = useAuditStore()
    await store.setFilter({ page: 3 })
    expect(api.listAuditEvents.mock.calls.at(-1)![0]).toMatchObject({ page: 3 })

    await store.setFilter({ outcome: 'denied', service: 'execution' })
    expect(api.listAuditEvents.mock.calls.at(-1)![0]).toMatchObject({
      page: 1,
      outcome: 'denied',
      service: 'execution',
    })
    expect(store.hasFilters).toBe(true)

    await store.resetFilters()
    expect(store.hasFilters).toBe(false)
    expect(api.listAuditEvents.mock.calls.at(-1)![0]).toMatchObject({
      page: 1,
      outcome: '',
      service: '',
      q: '',
    })
  })

  it('rejects invalid date range (from > to) without calling API', async () => {
    api.listAuditEvents.mockResolvedValue(makePage([]))
    const store = useAuditStore()
    await store.setFilter({ from: '2026-12-20', to: '2026-12-10' })
    expect(store.rangeError).toBe(true)
    expect(api.listAuditEvents).not.toHaveBeenCalled()

    await store.setFilter({ to: '2026-12-25' })
    expect(store.rangeError).toBe(false)
    expect(api.listAuditEvents).toHaveBeenCalledTimes(1)
  })

  it('clears stale events and records code, status, and requestId on failure', async () => {
    api.listAuditEvents.mockResolvedValueOnce(makePage([{ eventId: 'e1' }]))
    const store = useAuditStore()
    await store.loadEvents()
    expect(store.events).toHaveLength(1)

    api.listAuditEvents.mockRejectedValueOnce(
      new ApiError('INTERNAL_ERROR', 'boom', 500, undefined, 'trace-audit-500'),
    )
    await store.loadEvents()
    expect(store.events).toEqual([])
    expect(store.pagination).toBeNull()
    expect(store.error).toBe('INTERNAL_ERROR')
    expect(store.errorStatus).toBe(500)
    expect(store.errorRequestId).toBe('trace-audit-500')

    api.listAuditEvents.mockRejectedValueOnce(new Error('unexpected'))
    await store.loadEvents()
    expect(store.error).toBe('UNKNOWN')
    expect(store.errorStatus).toBeNull()
    expect(store.errorRequestId).toBeNull()
  })

  it('ignores stale out-of-order responses', async () => {
    let releaseFirst!: (v: unknown) => void
    api.listAuditEvents.mockImplementationOnce(() => new Promise((resolve) => { releaseFirst = resolve }))
    const store = useAuditStore()
    const first = store.loadEvents()

    api.listAuditEvents.mockResolvedValueOnce(makePage([{ eventId: 'latest' }]))
    await store.setFilter({ outcome: 'failure' })
    releaseFirst(makePage([{ eventId: 'stale' }]))
    await first

    expect(store.events.map((e) => e.eventId)).toEqual(['latest'])
  })

  it('resets state cleanly on resetUserStores()', async () => {
    api.listAuditEvents.mockResolvedValue(makePage([{ eventId: 'e1' }]))
    const store = useAuditStore()
    await store.setFilter({ q: 'login' })
    expect(store.events).toHaveLength(1)

    resetUserStores()
    expect(store.events).toEqual([])
    expect(store.pagination).toBeNull()
    expect(store.filters.q).toBe('')
    expect(store.loaded).toBe(false)
    expect(store.error).toBeNull()
  })
})
