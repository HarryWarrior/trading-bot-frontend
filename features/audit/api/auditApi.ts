import { useApiClient } from '~/composables/useApiClient'
import { buildAuditQuery } from '../composables/auditView'
import type { AuditActorRole, AuditEvent, AuditEventPage, AuditFilters, AuditOutcome, Pagination } from '../types/audit'

/** Backend DTOs (snake_case). Mapping to camelCase view types happens only in this file. */
interface AuditEventDto {
  event_id: string
  user_id: string | null
  actor_role: AuditActorRole
  service: string
  action: string
  resource_type: string | null
  resource_id: string | null
  outcome: AuditOutcome
  request_id: string | null
  client_ip: string | null
  user_agent: string | null
  metadata?: Record<string, unknown> | null
  created_at: string
}

interface PaginationDto {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export const toAuditEvent = (dto: AuditEventDto): AuditEvent => ({
  eventId: dto.event_id,
  userId: dto.user_id ?? null,
  actorRole: dto.actor_role,
  service: dto.service,
  action: dto.action,
  resourceType: dto.resource_type ?? null,
  resourceId: dto.resource_id ?? null,
  outcome: dto.outcome,
  requestId: dto.request_id ?? null,
  clientIp: dto.client_ip ?? null,
  userAgent: dto.user_agent ?? null,
  metadata: dto.metadata ?? {},
  createdAt: dto.created_at,
})

export const toAuditPagination = (dto: PaginationDto): Pagination => ({
  page: dto.page,
  pageSize: dto.page_size,
  totalItems: dto.total_items,
  totalPages: dto.total_pages,
  hasNext: dto.has_next,
  hasPrev: dto.has_prev,
})

export const auditApi = {
  async listAuditEvents(filters: AuditFilters = {}): Promise<AuditEventPage> {
    const data = await useApiClient().get<{ items: AuditEventDto[]; pagination: PaginationDto }>(
      '/audit/events',
      buildAuditQuery(filters),
    )
    return {
      items: (data.items ?? []).map(toAuditEvent),
      pagination: toAuditPagination(data.pagination),
    }
  },
}
