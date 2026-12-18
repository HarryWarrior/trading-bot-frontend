import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyTraceId, resolveTraceVisibility, sanitizeBannerMessage } from '~/composables/errorBanner'

const root = join(__dirname, '..', '..')
const read = (...p: string[]) => readFileSync(join(root, ...p), 'utf-8')

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('errorBanner helpers', () => {
  it('shows prominent Trace ID chip for 5xx, INTERNAL_ERROR, and status 0 when requestId is present', () => {
    expect(resolveTraceVisibility({ status: 500, code: 'HTTP_500', requestId: 'req-1' })).toBe('prominent')
    expect(resolveTraceVisibility({ status: 503, code: 'SERVICE_UNAVAILABLE', requestId: 'req-2' })).toBe('prominent')
    expect(resolveTraceVisibility({ status: 0, code: 'NETWORK_ERROR', requestId: 'req-3' })).toBe('prominent')
    expect(resolveTraceVisibility({ status: 400, code: 'INTERNAL_ERROR', requestId: 'req-4' })).toBe('prominent')
    expect(resolveTraceVisibility({ status: null, code: 'INTERNAL_ERROR', requestId: 'req-5' })).toBe('prominent')
  })

  it('uses collapsible details toggle for 4xx errors when requestId is present', () => {
    expect(resolveTraceVisibility({ status: 400, code: 'VALIDATION_ERROR', requestId: 'req-400' })).toBe('details')
    expect(resolveTraceVisibility({ status: 404, code: 'NOT_FOUND', requestId: 'req-404' })).toBe('details')
    expect(resolveTraceVisibility({ status: 422, code: 'UNPROCESSABLE', requestId: 'req-422' })).toBe('details')
  })

  it('hides trace section when requestId is null, empty, or whitespace', () => {
    expect(resolveTraceVisibility({ status: 500, code: 'INTERNAL_ERROR', requestId: null })).toBe('none')
    expect(resolveTraceVisibility({ status: 500, code: 'INTERNAL_ERROR', requestId: '   ' })).toBe('none')
    expect(resolveTraceVisibility({ status: 404, code: 'NOT_FOUND', requestId: undefined })).toBe('none')
  })

  it('sanitizes raw stacktraces and internal localhost URLs from messages', () => {
    expect(sanitizeBannerMessage('Something went wrong. Please try again.')).toBe(
      'Something went wrong. Please try again.',
    )
    expect(
      sanitizeBannerMessage(
        'Error: boom\n    at Object.handler (/app/service.ts:12:5)\n    at processTicks',
        'Fallback',
      ),
    ).toBe('Error: boom')
    expect(
      sanitizeBannerMessage('Traceback (most recent call last):\n  File "main.py", line 10', 'Fallback'),
    ).toBe('Fallback')
    expect(
      sanitizeBannerMessage('Upstream http://localhost:8010/api/v1/audit failed', 'Fallback'),
    ).toBe('Upstream [internal] failed')
  })

  it('copies trace ID via navigator.clipboard.writeText', async () => {
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyTraceId('req-abc-123')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('req-abc-123')

    vi.stubGlobal('navigator', {})
    expect(await copyTraceId('req-abc-123')).toBe(false)
  })
})

describe('AppErrorBanner component & feature wiring', () => {
  it('AppErrorBanner never imports from features/ and supports prominent 5xx chip + 4xx details toggle', () => {
    const sfc = read('components', 'Common', 'AppErrorBanner.vue')
    expect(sfc).not.toMatch(/features\//)
    expect(sfc).toContain('resolveTraceVisibility')
    expect(sfc).toContain('sanitizeBannerMessage')
    expect(sfc).toContain('copyTraceId')
    expect(sfc).toContain("traceVisibility === 'prominent'")
    expect(sfc).toContain("traceVisibility === 'details'")
    expect(sfc).toContain("t('errorBanner.traceId')")
    expect(sfc).toContain("t('errorBanner.copied')")
    expect(sfc).toContain("t('errorBanner.details')")
    expect(sfc).toContain("emit('retry')")
    expect(sfc).toContain("emit('dismiss')")
  })

  it('wires AppErrorBanner into journal, analytics, mt5-connection, auth, strategies, and audit', () => {
    const wiredFiles = [
      ['features', 'journal', 'components', 'TradesPanel.vue'],
      ['features', 'journal', 'components', 'UploadPanel.vue'],
      ['features', 'analytics', 'components', 'AnalyticsDashboard.vue'],
      ['features', 'mt5-connection', 'components', 'Mt5BridgeAccountList.vue'],
      ['features', 'mt5-connection', 'components', 'Mt5BridgeTokenPanel.vue'],
      ['features', 'mt5-connection', 'components', 'Mt5BridgeEaDownload.vue'],
      ['features', 'mt5-connection', 'components', 'Mt5ConnectionPanel.vue'],
      ['features', 'auth', 'components', 'LoginForm.vue'],
      ['features', 'auth', 'components', 'RegisterForm.vue'],
      ['features', 'auth', 'components', 'ForgotPasswordForm.vue'],
      ['features', 'auth', 'components', 'ResetPasswordForm.vue'],
      ['features', 'auth', 'components', 'VerifyEmailForm.vue'],
      ['pages', 'strategies', 'index.vue'],
      ['pages', 'strategies', 'builder.vue'],
      ['features', 'audit', 'components', 'AuditEventTable.vue'],
    ]
    for (const segments of wiredFiles) {
      const content = read(...segments)
      expect(content, segments.join('/')).toContain('<AppErrorBanner')
      expect(content, segments.join('/')).toContain(':request-id=')
      expect(content, segments.join('/')).toContain(':status=')
    }
  })
})
