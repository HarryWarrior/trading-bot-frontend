import { getAuthHooks, type RefreshResult } from './apiAuth'

/**
 * Base HTTP client for every feature `api/` module (the frontend's outbound adapter).
 * Components and stores never call `$fetch` directly — see .agents/rules/api-client.md.
 */

export interface ApiErrorBody {
  code: string
  message: string
  details?: unknown
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
    public readonly requestId: string | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface SuccessEnvelope<T> {
  success: true
  data: T
  message: string
  meta: { timestamp: string; version: string }
}

const normalizeRequestId = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

const extractHeaderRequestId = (headers: unknown): string | null => {
  if (!headers || typeof headers !== 'object') return null
  const headerLike = headers as { get?: (name: string) => string | null }
  if (typeof headerLike.get === 'function') {
    return normalizeRequestId(headerLike.get('x-request-id') ?? headerLike.get('X-Request-ID'))
  }
  const record = headers as Record<string, unknown>
  for (const [key, value] of Object.entries(record)) {
    if (key.toLowerCase() === 'x-request-id') {
      const candidate = Array.isArray(value) ? value[0] : value
      return normalizeRequestId(candidate)
    }
  }
  return null
}

const extractRequestId = (fetchError: {
  data?: { request_id?: unknown }
  response?: { headers?: unknown }
}): string | null => {
  return (
    extractHeaderRequestId(fetchError?.response?.headers) ??
    normalizeRequestId(fetchError?.data?.request_id)
  )
}

const toApiError = (error: unknown, fallbackRequestId: string | null = null): ApiError => {
  const fetchError = error as {
    status?: number
    statusCode?: number
    data?: { error?: ApiErrorBody; request_id?: unknown }
    response?: { headers?: unknown }
  }
  const status = fetchError?.status ?? fetchError?.statusCode ?? 0
  const requestId = extractRequestId(fetchError) ?? fallbackRequestId
  const body = fetchError?.data?.error
  if (body?.code) {
    return new ApiError(body.code, body.message, status, body.details, requestId)
  }
  if (status === 0) {
    return new ApiError('NETWORK_ERROR', 'The server could not be reached.', status, undefined, requestId)
  }
  return new ApiError(`HTTP_${status}`, `Request failed with status ${status}.`, status, undefined, requestId)
}

/** Binary responses (`responseType: 'blob'`) deliver their JSON error envelope as a Blob too: read it back. */
const readBlobError = async (error: unknown): Promise<unknown> => {
  const fetchError = error as { status?: number; statusCode?: number; data?: unknown; response?: unknown }
  if (!(fetchError?.data instanceof Blob)) return error
  // ofetch exposes status as non-enumerable getters: copy them explicitly instead of spreading, preserving response headers.
  const base = { status: fetchError.status, statusCode: fetchError.statusCode, response: fetchError.response }
  try {
    return { ...base, data: JSON.parse(await fetchError.data.text()) }
  } catch {
    return base
  }
}

type FetchOptions = NonNullable<Parameters<typeof $fetch>[1]>

/** Shared by every client instance: concurrent 401s must trigger a single refresh (tokens rotate). */
let inflightRefresh: Promise<RefreshResult> | null = null

const singleFlightRefresh = (refresh: () => Promise<RefreshResult>): Promise<RefreshResult> => {
  if (!inflightRefresh) {
    inflightRefresh = refresh()
      .catch((): RefreshResult => 'unavailable')
      .finally(() => {
        inflightRefresh = null
      })
  }
  return inflightRefresh
}

interface CallOptions {
  /** Never refresh-and-retry on 401 (refresh and sign-out calls). */
  skipAuthRefresh?: boolean
  /** Set only by the refresh call itself: any 401 means the session is over (`onSessionExpired`). */
  sessionEndsOn401?: boolean
}

export const useApiClient = () => {
  const config = useRuntimeConfig()
  const baseURL = `${config.public.apiBaseUrl}/api/${config.public.apiVersion}`

  const send = async <T>(path: string, options: FetchOptions, raw = false): Promise<T> => {
    const token = getAuthHooks()?.getAccessToken() ?? null
    const headers = { ...(options.headers as Record<string, string> | undefined) }
    if (token) headers.Authorization = `Bearer ${token}`
    let hookRequestId: string | null = null
    const origOnResponseError = options.onResponseError
    try {
      const response = await $fetch<SuccessEnvelope<T> | T>(path, {
        baseURL,
        ...options,
        headers,
        onResponseError(ctx: { response?: { headers?: unknown } }) {
          hookRequestId = extractHeaderRequestId(ctx.response?.headers)
          if (typeof origOnResponseError === 'function') {
            return (origOnResponseError as (c: unknown) => unknown)(ctx)
          }
        },
      } as never)
      return raw ? (response as T) : (response as SuccessEnvelope<T>).data
    } catch (err) {
      if (hookRequestId && err && typeof err === 'object' && !('response' in err)) {
        ;(err as { response?: { headers?: Record<string, string> } }).response = {
          headers: { 'x-request-id': hookRequestId },
        }
      }
      throw err
    }
  }

  const request = async <T>(path: string, options: FetchOptions = {}, call: CallOptions = {}, raw = false): Promise<T> => {
    const hooks = getAuthHooks()
    const sentToken = hooks?.getAccessToken() ?? null
    try {
      return await send<T>(path, options, raw)
    } catch (first) {
      const error = toApiError(await readBlobError(first))
      if (call.skipAuthRefresh) {
        if (call.sessionEndsOn401 && error.status === 401) hooks?.onSessionExpired()
        throw error
      }
      if (error.code !== 'UNAUTHENTICATED' || !hooks) throw error
      // Another request may already have refreshed while this one was in flight: just retry.
      const alreadyRefreshed = hooks.getAccessToken() !== sentToken
      if (!alreadyRefreshed) {
        const outcome = await singleFlightRefresh(hooks.refresh)
        if (outcome === 'unavailable') {
          // Connectivity problem, not a verdict on the session: keep it and report the network error.
          throw new ApiError('NETWORK_ERROR', 'The server could not be reached.', 0)
        }
        if (outcome === 'expired') {
          hooks.onSessionExpired()
          throw error
        }
      }
      try {
        return await send<T>(path, options, raw)
      } catch (second) {
        const retryError = toApiError(await readBlobError(second), error.requestId)
        if (retryError.code === 'UNAUTHENTICATED') hooks.onSessionExpired()
        throw retryError
      }
    }
  }

  type Extra = Pick<FetchOptions, 'headers'> & CallOptions
  type Body = Record<string, unknown> | FormData

  return {
    get: <T>(path: string, query?: Record<string, unknown>, extra: Extra = {}) =>
      request<T>(path, { headers: extra.headers, method: 'GET', query }, extra),
    post: <T>(path: string, body?: Body, extra: Extra = {}) => request<T>(path, { headers: extra.headers, method: 'POST', body }, extra),
    put: <T>(path: string, body?: Body, extra: Extra = {}) => request<T>(path, { headers: extra.headers, method: 'PUT', body }, extra),
    patch: <T>(path: string, body?: Body, extra: Extra = {}) => request<T>(path, { headers: extra.headers, method: 'PATCH', body }, extra),
    delete: <T>(path: string, query?: Record<string, unknown>, extra: Extra = {}) =>
      request<T>(path, { headers: extra.headers, method: 'DELETE', query }, extra),
    /** Authenticated binary download (no envelope); errors still become `ApiError`. */
    getBlob: (path: string, query?: Record<string, unknown>, extra: Extra = {}) =>
      request<Blob>(path, { headers: extra.headers, method: 'GET', query, responseType: 'blob' }, extra, true),
  }
}
