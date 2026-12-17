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

export const BACKTEST_DATE_PRESETS = ['1D', '1W', '1M', '3M', '1Y', 'All'] as const
export type BacktestDatePreset = (typeof BACKTEST_DATE_PRESETS)[number]

export const toDateOnly = (iso: string | null | undefined): string => {
  if (!iso) return ''
  const trimmed = iso.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10)
  }
  return /^\d{4}-\d{2}-\d{2}/.test(trimmed) ? trimmed.slice(0, 10) : ''
}

const subtractMonthsUtc = (date: Date, months: number): Date => {
  const targetYear = date.getUTCFullYear()
  const targetMonth = date.getUTCMonth() - months
  const day = date.getUTCDate()
  const firstOfTarget = new Date(Date.UTC(targetYear, targetMonth, 1))
  const lastDayOfTarget = new Date(
    Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth() + 1, 0),
  ).getUTCDate()
  return new Date(
    Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth(), Math.min(day, lastDayOfTarget)),
  )
}

export const computeBacktestDatePreset = (
  preset: BacktestDatePreset,
  dataset: { firstTime: string | null; lastTime: string | null } | null | undefined,
  now: Date = new Date(),
): { startDate: string; endDate: string } => {
  if (preset === 'All') {
    if (!dataset) return { startDate: '', endDate: '' }
    return {
      startDate: toDateOnly(dataset.firstTime),
      endDate: toDateOnly(dataset.lastTime),
    }
  }

  const anchorYmd = toDateOnly(dataset?.lastTime) || now.toISOString().slice(0, 10)
  const end = new Date(`${anchorYmd}T00:00:00.000Z`)
  let start = new Date(end.getTime())

  switch (preset) {
    case '1D':
      start.setUTCDate(start.getUTCDate() - 1)
      break
    case '1W':
      start.setUTCDate(start.getUTCDate() - 7)
      break
    case '1M':
      start = subtractMonthsUtc(end, 1)
      break
    case '3M':
      start = subtractMonthsUtc(end, 3)
      break
    case '1Y':
      start = subtractMonthsUtc(end, 12)
      break
  }

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  }
}
