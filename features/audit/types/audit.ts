/** Mirrors backend Spec 009 audit contracts in camelCase. */

export type AuditOutcome = 'success' | 'failure' | 'denied'

export type AuditActorRole = 'user' | 'trader' | 'admin' | 'ea_token' | 'system'

export type AuditSortDir = 'asc' | 'desc'

export interface Pagination {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface AuditEvent {
  eventId: string
  userId: string | null
  actorRole: AuditActorRole
  service: string
  action: string
  resourceType: string | null
  resourceId: string | null
  outcome: AuditOutcome
  requestId: string | null
  clientIp: string | null
  userAgent: string | null
  metadata: Record<string, unknown>
  createdAt: string
}

export interface AuditEventPage {
  items: AuditEvent[]
  pagination: Pagination
}

export interface AuditFilters {
  page?: number
  pageSize?: number
  sortBy?: string
  sortDir?: AuditSortDir
  q?: string
  action?: string
  service?: string
  outcome?: AuditOutcome | ''
  from?: string
  to?: string
}
