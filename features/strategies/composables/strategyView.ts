import type {
  ExecutionGuards,
  MarketRegime,
  RiskConfig,
  StrategyConfigExport,
  ValidationConfig,
} from '../types'

export const STRATEGY_ERROR_CODES = [
  'PROMOTION_GATE_REJECTED',
  'ACCOUNT_MODE_MISMATCH',
  'KILL_SWITCH_ACTIVE',
  'STALE_DATA',
  'STALE_MARKET_DATA',
  'VERSION_SAVE_REQUIRED',
  'SANDBOX_EXECUTION_FORBIDDEN',
  'PREFLIGHT_FAILED',
  'DEMO_MODE_REQUIRED',
  'RISK_DISCLAIMER_REQUIRED',
  'DISCLAIMER_VERSION_MISMATCH',
  'LIVE_PREFLIGHT_FAILED',
  'MANUAL_RESUME_REQUIRED',
  'STRATEGY_LOCKED',
  'INVALID_IMPORT_JSON',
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
  if (status === 'live_running' || status === 'demo_running' || status === 'paper_running') return 'success'
  if (status === 'reconciling' || status === 'paused') return 'warning'
  if (status === 'halted') return 'danger'
  return 'neutral'
}

export const resolveMarketRegimeVariant = (
  regime: MarketRegime | string | null | undefined,
): 'info' | 'warning' | 'primary' | 'neutral' => {
  if (regime === 'trend') return 'info'
  if (regime === 'range') return 'warning'
  if (regime === 'session_breakout') return 'primary'
  return 'neutral'
}

export const createDefaultRiskConfig = (override?: Partial<RiskConfig> | null): RiskConfig => ({
  slMode: override?.slMode ?? 'atr_multiple',
  slAtrMult: override?.slAtrMult ?? (override?.slMode === 'pips' ? null : 1.5),
  slPips: override?.slPips ?? (override?.slMode === 'pips' ? 20 : null),
  tpMode: override?.tpMode ?? 'rr_multiple',
  targetRr: override?.targetRr ?? (override?.tpMode && override.tpMode !== 'rr_multiple' ? null : 2.0),
  tpAtrMult: override?.tpAtrMult ?? null,
  tpPips: override?.tpPips ?? null,
  sizingMode: override?.sizingMode ?? 'fixed_lots',
  fixedLots: override?.fixedLots ?? (override?.sizingMode && override.sizingMode !== 'fixed_lots' ? null : 0.1),
  riskPct: override?.riskPct ?? null,
  riskUsd: override?.riskUsd ?? null,
  beTriggerR: override?.beTriggerR ?? null,
  beOffsetPips: override?.beOffsetPips ?? 0,
  trailMode: override?.trailMode ?? 'none',
  trailAtrMult: override?.trailAtrMult ?? null,
  trailRMult: override?.trailRMult ?? null,
})

export const createDefaultExecutionGuards = (): ExecutionGuards => ({
  sessionStartUtc: null,
  sessionEndUtc: null,
  maxSpreadPips: null,
  maxSpreadToSlRatio: 0.15,
})

export const createDefaultValidationConfig = (): ValidationConfig => ({
  validationMode: 'single',
  oosRatio: 0.3,
  valRatio: 0.15,
  walkForwardFolds: 4,
  embargoBars: 24,
  missingFillPolicy: 'none',
  benchmarkConfig: {
    includeBuyAndHold: true,
    randomTrials: 200,
    randomSeedBase: 1000,
  },
  costSweepMultipliers: [0, 1.0, 1.5, 2.0, 3.0],
  bootstrapBlocks: null,
  effectiveTrialsCount: null,
})

export const buildTradeContextCacheKey = (
  runId: string,
  tradeNumber: number,
  barsBefore = 60,
  barsAfter = 30,
): string => `${runId}:${tradeNumber}:${barsBefore}:${barsAfter}`

export const formatNullableMetric = (
  val: number | null | undefined,
  digits = 2,
  suffix = '',
): string => {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—'
  return `${val.toFixed(digits)}${suffix}`
}

export const formatSignedUsd = (val: number | null | undefined): string => {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—'
  const sign = val > 0 ? '+' : val < 0 ? '−' : ''
  return `${sign}$${Math.abs(val).toFixed(2)}`
}

const TF_SECONDS: Record<string, number> = {
  M1: 60,
  M5: 300,
  M15: 900,
  M30: 1800,
  H1: 3600,
  H4: 14400,
  D1: 86400,
}

export const formatBarCloseCountdown = (timeframe: string, nowMs: number = Date.now()): string => {
  const periodSec = TF_SECONDS[timeframe.toUpperCase()] ?? 900
  const nowSec = Math.floor(nowMs / 1000)
  const remaining = periodSec - (nowSec % periodSec)
  const hours = Math.floor(remaining / 3600)
  const mins = Math.floor((remaining % 3600) / 60)
  const secs = remaining % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${pad(hours)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`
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

export const formatRunExecutionTime = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const trimmed = iso.trim()
  if (!trimmed) return '—'
  const normalized = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed
  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) return '—'
  return `${parsed.toISOString().slice(0, 16).replace('T', ' ')} UTC`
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

export const buildStrategyExportFilename = (exp: StrategyConfigExport): string => {
  const slug = exp.strategy.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'strategy'
  return `${slug}_v${exp.version.versionNumber || 1}.strategy.json`
}

export const downloadJsonFile = (filename: string, jsonContent: string): void => {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
