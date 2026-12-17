import type { AuditActorRole, AuditFilters, AuditOutcome } from '../types/audit'

export const AUDIT_OUTCOMES: readonly AuditOutcome[] = ['success', 'failure', 'denied']

export const AUDIT_SERVICES: readonly string[] = [
  'auth',
  'journal',
  'analytics',
  'mt5-bridge',
  'mt5',
  'strategies',
  'backtester',
  'execution',
  'audit',
]

export const AUDIT_ERROR_CODES: readonly string[] = [
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'VALIDATION_ERROR',
  'NETWORK_ERROR',
  'INTERNAL_ERROR',
  'AUDIT_UNAVAILABLE',
]

const KNOWN_ACTION_KEYS: Record<string, string> = {
  'auth.sign_in': 'audit.actions.auth_sign_in',
  'auth.login': 'audit.actions.auth_sign_in',
  'auth.sign_out': 'audit.actions.auth_sign_out',
  'auth.logout': 'audit.actions.auth_sign_out',
  'auth.register': 'audit.actions.auth_register',
  'auth.sign_up': 'audit.actions.auth_register',
  'auth.email_verified': 'audit.actions.auth_email_verified',
  'auth.verify_email': 'audit.actions.auth_email_verified',
  'auth.password_forgot': 'audit.actions.auth_password_forgot',
  'auth.password_reset': 'audit.actions.auth_password_reset',
  'auth.token_refresh': 'audit.actions.auth_token_refresh',
  'mt5_bridge.token_created': 'audit.actions.bridge_token_created',
  'mt5-bridge.token_created': 'audit.actions.bridge_token_created',
  'mt5_bridge.token_revoked': 'audit.actions.bridge_token_revoked',
  'mt5-bridge.token_revoked': 'audit.actions.bridge_token_revoked',
  'mt5.link': 'audit.actions.mt5_link',
  'mt5.unlink': 'audit.actions.mt5_unlink',
  'mt5.sync': 'audit.actions.mt5_sync',
  'journal.import_created': 'audit.actions.journal_import',
  'journal.report_uploaded': 'audit.actions.journal_import',
  'strategies.created': 'audit.actions.strategy_created',
  'strategies.version_added': 'audit.actions.strategy_version_added',
  'execution.mandate_created': 'audit.actions.execution_mandate_created',
  'execution.live_promoted': 'audit.actions.execution_live_promoted',
  'execution.halt_all': 'audit.actions.execution_halt_all',
  'execution.resume_all': 'audit.actions.execution_resume_all',
  'execution.deployment_started': 'audit.actions.execution_deployment_started',
  'execution.deployment_paused': 'audit.actions.execution_deployment_paused',
}

export const outcomeBadgeVariant = (outcome: AuditOutcome): 'success' | 'danger' | 'warning' => {
  switch (outcome) {
    case 'success':
      return 'success'
    case 'failure':
      return 'danger'
    case 'denied':
      return 'warning'
  }
}

export const outcomeLabelKey = (outcome: AuditOutcome): string => `audit.outcome.${outcome}`

export const actorRoleLabelKey = (role: AuditActorRole): string => `audit.role.${role}`

export const auditErrorKey = (code: string | null): string => {
  if (code && AUDIT_ERROR_CODES.includes(code)) return `audit.errors.${code}`
  return 'audit.errors.generic'
}

export const auditActionKey = (action: string): string | null => {
  const normalized = action.trim().toLowerCase()
  return KNOWN_ACTION_KEYS[normalized] ?? null
}

export const humanizeAuditAction = (action: string): string => {
  const clean = action.trim()
  if (!clean) return '—'
  return clean
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
    .join(' ')
}

export const formatAuditAction = (action: string, t: (key: string) => string): string => {
  const key = auditActionKey(action)
  if (key) {
    const translated = t(key)
    if (translated !== key) return translated
  }
  return humanizeAuditAction(action)
}

export const formatAuditService = (service: string, t: (key: string) => string): string => {
  const normalized = service.trim().toLowerCase()
  if (!normalized) return '—'
  const key = `audit.service.${normalized}`
  const translated = t(key)
  return translated === key ? normalized : translated
}

export const summarizeUserAgent = (ua: string | null): string => {
  const raw = typeof ua === 'string' ? ua.trim() : ''
  if (!raw) return '—'

  if (/MetaTrader|MT5/i.test(raw)) return 'MT5 Terminal'
  if (/curl|httpie|python-requests|httpx/i.test(raw)) return 'API Client'

  let browser = ''
  if (/Edg\//i.test(raw)) browser = 'Edge'
  else if (/Chrome\//i.test(raw) && !/Chromium\//i.test(raw)) browser = 'Chrome'
  else if (/Firefox\//i.test(raw)) browser = 'Firefox'
  else if (/Safari\//i.test(raw) && !/Chrome\//i.test(raw)) browser = 'Safari'

  let os = ''
  if (/Windows NT/i.test(raw)) os = 'Windows'
  else if (/Mac OS X|Macintosh/i.test(raw)) os = 'macOS'
  else if (/Android/i.test(raw)) os = 'Android'
  else if (/iPhone|iPad|iOS/i.test(raw)) os = 'iOS'
  else if (/Linux/i.test(raw)) os = 'Linux'

  if (browser && os) return `${browser} · ${os}`
  if (browser) return browser
  if (os) return os

  return raw.length > 36 ? `${raw.slice(0, 33)}...` : raw
}

export const formatClientIp = (ip: string | null): string => {
  const clean = typeof ip === 'string' ? ip.trim() : ''
  return clean || '—'
}

export const formatAuditTime = (iso: string | null): string => {
  if (!iso) return '—'
  const parsed = Date.parse(iso)
  if (Number.isNaN(parsed)) return iso.replace('T', ' ').slice(0, 19)
  return new Date(parsed).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
}

export const isInvalidAuditDateRange = (from?: string, to?: string): boolean => !!from && !!to && from > to

const present = (value: unknown): boolean =>
  value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '')

export const buildAuditQuery = (filters: AuditFilters = {}): Record<string, string | number> => {
  const pairs: Array<[string, unknown]> = [
    ['page', filters.page ?? 1],
    ['page_size', filters.pageSize ?? 20],
    ['sort_by', filters.sortBy || 'created_at'],
    ['sort_dir', filters.sortDir || 'desc'],
    ['q', filters.q],
    ['action', filters.action],
    ['service', filters.service],
    ['outcome', filters.outcome],
    ['from', filters.from],
    ['to', filters.to],
  ]

  const query: Record<string, string | number> = {}
  for (const [key, value] of pairs) {
    if (present(value)) {
      query[key] = typeof value === 'string' ? value.trim() : (value as number)
    }
  }
  return query
}
