import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  AUDIT_ERROR_CODES,
  AUDIT_OUTCOMES,
  AUDIT_SERVICES,
  auditErrorKey,
  auditMessages,
  buildAuditQuery,
  formatAuditAction,
  formatAuditTime,
  formatClientIp,
  humanizeAuditAction,
  outcomeBadgeVariant,
  summarizeUserAgent,
} from '~/features/audit'

const root = join(__dirname, '..', '..', '..')
const read = (...p: string[]) => readFileSync(join(root, ...p), 'utf-8')

describe('audit i18n & view helpers', () => {
  it('has full en and es parity for all auditMessages keys', () => {
    const enKeys = Object.keys(auditMessages.en).sort()
    const esKeys = Object.keys(auditMessages.es).sort()
    expect(enKeys).toEqual(esKeys)

    for (const key of enKeys) {
      expect(auditMessages.en[key as keyof typeof auditMessages.en], `en:${key}`).toBeTruthy()
      expect(auditMessages.es[key as keyof typeof auditMessages.es], `es:${key}`).toBeTruthy()
    }

    for (const code of [...AUDIT_ERROR_CODES, 'OTHER', null]) {
      const k = auditErrorKey(code)
      expect(auditMessages.en[k as keyof typeof auditMessages.en]).toBeTruthy()
      expect(auditMessages.es[k as keyof typeof auditMessages.es]).toBeTruthy()
    }
  })

  it('maps outcomes to AppBadge variants', () => {
    expect(AUDIT_OUTCOMES).toEqual(['success', 'failure', 'denied'])
    expect(outcomeBadgeVariant('success')).toBe('success')
    expect(outcomeBadgeVariant('failure')).toBe('danger')
    expect(outcomeBadgeVariant('denied')).toBe('warning')
  })

  it('formats known audit actions via i18n and humanizes unknown actions', () => {
    const t = (key: string) => auditMessages.en[key as keyof typeof auditMessages.en] ?? key
    expect(formatAuditAction('auth.sign_in', t)).toBe('Signed in')
    expect(formatAuditAction('mt5_bridge.token_created', t)).toBe('MT5 ingest token created')
    expect(formatAuditAction('custom.new_event', t)).toBe('Custom New Event')
    expect(humanizeAuditAction('')).toBe('—')
  })

  it('summarizes User-Agent strings, client IP, and timestamps safely', () => {
    expect(summarizeUserAgent('Mozilla/5.0 (Windows NT 10.0) Chrome/125.0.0.0')).toBe('Chrome · Windows')
    expect(summarizeUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X) Firefox/126.0')).toBe('Firefox · macOS')
    expect(summarizeUserAgent('MetaTrader 5 Terminal/5.0')).toBe('MT5 Terminal')
    expect(summarizeUserAgent('curl/8.4.0')).toBe('API Client')
    expect(summarizeUserAgent(null)).toBe('—')
    expect(formatClientIp('203.0.113.5')).toBe('203.0.113.5')
    expect(formatClientIp(null)).toBe('—')
    expect(formatAuditTime('2026-12-17T14:30:00Z')).toBe('2026-12-17 14:30:00 UTC')
    expect(formatAuditTime(null)).toBe('—')
  })

  it('builds clean query params omitting empty filters', () => {
    expect(AUDIT_SERVICES).toContain('audit')
    expect(
      buildAuditQuery({ page: 2, pageSize: 50, q: '  ', outcome: 'denied', from: '2026-12-01', to: '' }),
    ).toEqual({
      page: 2,
      page_size: 50,
      sort_by: 'created_at',
      sort_dir: 'desc',
      outcome: 'denied',
      from: '2026-12-01',
    })
  })
})

describe('audit UI wiring, navigation, proxy, and hexagonal rules', () => {
  it('AuditEventTable enforces 300ms debounce, manual refresh without polling, and App* primitives', () => {
    const table = read('features', 'audit', 'components', 'AuditEventTable.vue')
    expect(table).toContain('<AppSkeleton')
    expect(table).toContain('<AppEmptyState')
    expect(table).toContain('<AppErrorBanner')
    expect(table).toContain('<AppPagination')
    expect(table).toContain('<AppBadge')
    expect(table).toContain('300')
    expect(table).toContain('copyRequestId')
    expect(table).not.toContain('setInterval')
    expect(table).not.toContain('$fetch')
  })

  it('only auditApi imports useApiClient inside features/audit', () => {
    const store = read('features', 'audit', 'stores', 'audit.ts')
    const composable = read('features', 'audit', 'composables', 'useAuditEvents.ts')
    const api = read('features', 'audit', 'api', 'auditApi.ts')
    expect(api).toMatch(/\buseApiClient\s*\(/)
    expect(store).not.toMatch(/\buseApiClient\s*\(/)
    expect(store).not.toMatch(/import\s*\{[^}]*\buseApiClient\b/)
    expect(store).not.toContain('$fetch')
    expect(composable).not.toMatch(/\buseApiClient\b/)
    expect(composable).not.toContain('$fetch')
  })

  it('mounts /activity page, navigation links in AppHeader & AppSidebar, devProxy, and i18n', () => {
    const page = read('pages', 'activity.vue')
    expect(page).toContain('<AuditEventTable')

    const header = read('components', 'Common', 'AppHeader.vue')
    expect(header).toContain('to="/activity"')
    expect(header).toContain("t('nav.activity')")
    expect(header).not.toContain('~/features')

    const sidebar = read('components', 'Common', 'AppSidebar.vue')
    expect(sidebar).toContain('to="/activity"')
    expect(sidebar).toContain("t('nav.activity')")
    expect(sidebar).not.toContain('~/features')

    const config = read('nuxt.config.ts')
    expect(config).toContain("'/api/v1/audit'")
    expect(config).toContain('NUXT_AUDIT_URL')
    expect(config).toContain('localhost:8010')

    const i18n = read('stores', 'i18n.ts')
    expect(i18n).toContain('...auditMessages.en')
    expect(i18n).toContain('...auditMessages.es')
  })
})
