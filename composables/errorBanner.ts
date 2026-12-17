/**
 * Pure presentation helpers for `AppErrorBanner.vue`.
 * Keeps trace visibility rules and message sanitization decoupled from UI rendering and testable in Vitest.
 */

export type TraceVisibility = 'none' | 'prominent' | 'details'

export const resolveTraceVisibility = (params: {
  status?: number | null
  code?: string | null
  requestId?: string | null
}): TraceVisibility => {
  const traceId = typeof params.requestId === 'string' ? params.requestId.trim() : ''
  if (!traceId) return 'none'

  const { status, code } = params
  if (
    (typeof status === 'number' && (status >= 500 || status === 0)) ||
    code === 'INTERNAL_ERROR'
  ) {
    return 'prominent'
  }
  return 'details'
}

const STACKTRACE_LINE_RE = /\n\s*at\s+.+/g
const STACKTRACE_INLINE_RE = /\s+at\s+\S+\s+\([^)]+\)/g
const INTERNAL_URL_RE = /https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?[^\s]*/gi

/**
 * Ensures error banners never expose raw stacktraces or internal localhost/service URLs
 * even if an unexpected string reaches `message`.
 */
export const sanitizeBannerMessage = (message: string, fallback = ''): string => {
  if (typeof message !== 'string') return fallback
  const firstLine = message.split(/\r?\n/)[0] ?? ''
  const cleaned = firstLine
    .replace(STACKTRACE_LINE_RE, '')
    .replace(STACKTRACE_INLINE_RE, '')
    .replace(INTERNAL_URL_RE, '[internal]')
    .trim()
  if (!cleaned || /^Traceback\b/i.test(cleaned)) return fallback
  return cleaned
}

export const copyTraceId = async (requestId: string): Promise<boolean> => {
  const normalized = requestId.trim()
  if (!normalized) return false
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(normalized)
      return true
    }
  } catch {
    return false
  }
  return false
}
