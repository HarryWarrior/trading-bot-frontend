/** Public surface of the audit feature. Other features and pages import only from here. */
export { auditApi } from './api/auditApi'
export {
  AUDIT_ERROR_CODES,
  AUDIT_OUTCOMES,
  AUDIT_SERVICES,
  actorRoleLabelKey,
  auditActionKey,
  auditErrorKey,
  buildAuditQuery,
  formatAuditAction,
  formatAuditService,
  formatAuditTime,
  formatClientIp,
  humanizeAuditAction,
  isInvalidAuditDateRange,
  outcomeBadgeVariant,
  outcomeLabelKey,
  summarizeUserAgent,
} from './composables/auditView'
export { auditMessages } from './composables/messages'
export { useAuditEvents } from './composables/useAuditEvents'
export { useAuditStore } from './stores/audit'
export type {
  AuditActorRole,
  AuditEvent,
  AuditEventPage,
  AuditFilters,
  AuditOutcome,
  AuditSortDir,
  Pagination,
} from './types/audit'
