import { computed, onBeforeUnmount, ref } from 'vue'
import { getAuthHooks } from '~/composables/apiAuth'
import type { DataQualityStatus, LiveQuoteTick } from '../types'

export const evaluateQuoteStaleness = (lastTickIso: string | null, nowMs = Date.now(), maxStaleSec = 180): DataQualityStatus => {
  if (!lastTickIso) {
    return { isStale: false, ageSeconds: 0, reason: 'No quote stream active' }
  }
  const tickMs = Date.parse(lastTickIso)
  if (Number.isNaN(tickMs)) {
    return { isStale: true, ageSeconds: maxStaleSec + 1, reason: 'Invalid quote timestamp' }
  }
  const ageSeconds = Math.max(0, Math.floor((nowMs - tickMs) / 1000))
  return {
    isStale: ageSeconds > maxStaleSec,
    ageSeconds,
    reason: ageSeconds > maxStaleSec ? `Stale quote (${ageSeconds}s > ${maxStaleSec}s)` : 'fresh',
  }
}

export const resolveQuoteWsUrl = (
  token: string,
  executionWsUrl?: string | null,
  location?: { protocol: string; host: string },
): string => {
  const encodedToken = encodeURIComponent(token)
  const trimmed = (executionWsUrl ?? '').trim().replace(/\/+$/, '')
  if (trimmed) {
    const base = trimmed
      .replace(/^https:\/\//i, 'wss://')
      .replace(/^http:\/\//i, 'ws://')
    return `${base}/api/v1/execution/ws/quotes?token=${encodedToken}`
  }
  const loc = location ?? (typeof window !== 'undefined' ? window.location : { protocol: 'http:', host: '' })
  const proto = loc.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${loc.host}/api/v1/execution/ws/quotes?token=${encodedToken}`
}

export const useQuoteStream = () => {
  const quotesBySymbol = ref<Record<string, LiveQuoteTick>>({})
  const connected = ref(false)
  const lastTickTime = ref<string | null>(null)
  let socket: WebSocket | null = null

  const dataQuality = computed<DataQualityStatus>(() => evaluateQuoteStaleness(lastTickTime.value))

  const disconnect = () => {
    if (socket) {
      socket.close()
      socket = null
    }
    connected.value = false
  }

  const connect = () => {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return
    const token = getAuthHooks()?.getAccessToken()
    if (!token) return
    disconnect()
    let executionWsUrl = ''
    try {
      executionWsUrl = (useRuntimeConfig()?.public as { executionWsUrl?: string } | undefined)?.executionWsUrl ?? ''
    } catch {
      executionWsUrl = ''
    }
    const wsUrl = resolveQuoteWsUrl(token, executionWsUrl, window.location)
    socket = new WebSocket(wsUrl)
    socket.onopen = () => {
      connected.value = true
    }
    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type?: string
          account_ref?: string
          symbol?: string
          bid?: number
          ask?: number
          spread_points?: number
          tick_time?: string
        }
        if ((msg.type === 'quote' || msg.type === 'quote_delta') && msg.symbol) {
          const prev = quotesBySymbol.value[msg.symbol] ?? { accountRef: msg.account_ref ?? '', symbol: msg.symbol }
          quotesBySymbol.value[msg.symbol] = {
            ...prev,
            accountRef: msg.account_ref ?? prev.accountRef,
            bid: msg.bid ?? prev.bid,
            ask: msg.ask ?? prev.ask,
            spreadPoints: msg.spread_points ?? prev.spreadPoints,
            tickTime: msg.tick_time ?? prev.tickTime,
          }
          if (msg.tick_time) lastTickTime.value = msg.tick_time
        }
      } catch {
        // Ignore malformed non-JSON frame
      }
    }
    socket.onclose = () => {
      connected.value = false
    }
  }

  onBeforeUnmount(disconnect)

  return {
    quotesBySymbol,
    connected,
    dataQuality,
    connect,
    disconnect,
  }
}
