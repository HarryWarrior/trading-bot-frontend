import { beforeEach, describe, expect, it, vi } from 'vitest'
import { auditApi, toAuditEvent, toAuditPagination } from '~/features/audit/api/auditApi'

const getMock = vi.fn()

vi.mock('~/composables/useApiClient', () => ({
  useApiClient: () => ({ get: getMock }),
}))

beforeEach(() => {
  getMock.mockReset()
})

describe('auditApi', () => {
  it('maps snake_case AuditEventOut and Pagination DTOs to camelCase', () => {
    const event = toAuditEvent({
      event_id: 'evt-1',
      user_id: 'usr-1',
      actor_role: 'trader',
      service: 'auth',
      action: 'auth.sign_in',
      resource_type: 'session',
      resource_id: 'sess-9',
      outcome: 'success',
      request_id: 'req-123',
      client_ip: '203.0.113.10',
      user_agent: 'Mozilla/5.0 Chrome/124.0 Windows NT 10.0',
      metadata: { mfa: false },
      created_at: '2026-12-17T10:00:00Z',
    })

    expect(event).toEqual({
      eventId: 'evt-1',
      userId: 'usr-1',
      actorRole: 'trader',
      service: 'auth',
      action: 'auth.sign_in',
      resourceType: 'session',
      resourceId: 'sess-9',
      outcome: 'success',
      requestId: 'req-123',
      clientIp: '203.0.113.10',
      userAgent: 'Mozilla/5.0 Chrome/124.0 Windows NT 10.0',
      metadata: { mfa: false },
      createdAt: '2026-12-17T10:00:00Z',
    })

    expect(
      toAuditPagination({
        page: 2,
        page_size: 50,
        total_items: 120,
        total_pages: 3,
        has_next: true,
        has_prev: true,
      }),
    ).toEqual({
      page: 2,
      pageSize: 50,
      totalItems: 120,
      totalPages: 3,
      hasNext: true,
      hasPrev: true,
    })
  })

  it('calls GET /audit/events via useApiClient with clean snake_case query params', async () => {
    getMock.mockResolvedValue({
      items: [
        {
          event_id: 'evt-2',
          user_id: 'usr-1',
          actor_role: 'user',
          service: 'mt5-bridge',
          action: 'mt5_bridge.token_created',
          resource_type: 'ingest_token',
          resource_id: 'tok-1',
          outcome: 'success',
          request_id: 'req-456',
          client_ip: null,
          user_agent: null,
          metadata: null,
          created_at: '2026-12-17T11:00:00Z',
        },
      ],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_prev: false,
      },
    })

    const res = await auditApi.listAuditEvents({
      page: 1,
      pageSize: 20,
      sortBy: 'created_at',
      sortDir: 'desc',
      q: '  token  ',
      action: '',
      service: 'mt5-bridge',
      outcome: 'success',
      from: '2026-12-01',
      to: '2026-12-17',
    })

    expect(getMock).toHaveBeenCalledWith('/audit/events', {
      page: 1,
      page_size: 20,
      sort_by: 'created_at',
      sort_dir: 'desc',
      q: 'token',
      service: 'mt5-bridge',
      outcome: 'success',
      from: '2026-12-01',
      to: '2026-12-17',
    })
    expect(res.items[0]).toMatchObject({
      eventId: 'evt-2',
      actorRole: 'user',
      service: 'mt5-bridge',
      requestId: 'req-456',
      metadata: {},
    })
    expect(res.pagination.totalItems).toBe(1)
  })
})
