export const STRATEGY_ERROR_CODES = [
  'PROMOTION_GATE_REJECTED',
  'ACCOUNT_MODE_MISMATCH',
  'KILL_SWITCH_ACTIVE',
  'STALE_DATA',
  'STALE_MARKET_DATA',
] as const

export const strategyErrorKey = (code: string | null | undefined): string => {
  if (code && (STRATEGY_ERROR_CODES as readonly string[]).includes(code)) {
    return `strategies.errors.${code}`
  }
  return 'strategies.errors.generic'
}

export const debounceSearch = <T extends (...args: never[]) => void>(fn: T, delayMs = 300) => {
  let timer: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delayMs)
  }
}

export const deploymentStatusVariant = (status: string): 'success' | 'warning' | 'danger' | 'neutral' => {
  if (status === 'live_running' || status === 'paper_running') return 'success'
  if (status === 'reconciling' || status === 'paused') return 'warning'
  if (status === 'halted') return 'danger'
  return 'neutral'
}
