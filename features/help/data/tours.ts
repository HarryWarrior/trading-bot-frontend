import type { HelpTourDefinition, TourRouteKey } from '../types/help'

export const TOUR_ROUTE_KEYS: readonly TourRouteKey[] = [
  'strategies',
  'mt5',
  'analytics',
  'journal',
]

export const HELP_TOURS: Record<TourRouteKey, HelpTourDefinition> = {
  strategies: {
    routeKey: 'strategies',
    title: {
      en: 'Strategies, Backtesting & Bots Guide',
      es: 'Guía de Estrategias, Backtesting y Bots',
    },
    description: {
      en: 'Learn the causal workflow from strategy templates to pessimistic backtests and guarded live Mandates.',
      es: 'Aprende el flujo causal desde plantillas de estrategia hasta backtests pesimistas y Mandatos en vivo protegidos.',
    },
    steps: [
      {
        id: 'strategies-step-tabs',
        targetSelector: '[data-help-id="strategies-tabs"]',
        title: {
          en: '1. Three-Stage Pipeline',
          es: '1. Flujo en Tres Etapas',
        },
        body: {
          en: 'Move left-to-right: define versioned rules in Strategy Catalog, stress-test on historical bars in Causal Backtester, then validate in Paper & Live Bots.',
          es: 'Avanza de izquierda a derecha: define reglas versionadas en Catálogo, valida con barras históricas en Backtester Causal y luego pasa a Paper y Live.',
        },
        topicId: 'quantifiability_score',
      },
      {
        id: 'strategies-step-catalog',
        targetSelector: '[data-help-id="strategies-catalog"]',
        title: {
          en: '2. Causal Templates (Zero Lookahead)',
          es: '2. Plantillas Causales (Cero Lookahead)',
        },
        body: {
          en: 'Every template computes signals strictly at bar close T and executes on bar T+1 with explicit SL mode, Target R:R, and spread guardrails.',
          es: 'Cada plantilla calcula señales estrictamente al cierre T y ejecuta en T+1 con modo SL, Target R:R y filtros de spread explícitos.',
        },
        topicId: 'sl_mode',
      },
      {
        id: 'strategies-step-backtest',
        targetSelector: '[data-help-id="strategies-backtest"]',
        title: {
          en: '3. Pessimistic Backtester & Metrics',
          es: '3. Backtester Pesimista y Métricas',
        },
        body: {
          en: 'Sync MT5 candles or import CSVs. Ambiguous intra-bar SL/TP collisions resolve SL-first, and Sharpe, Sortino, Profit Factor, and Max Drawdown guard against in-sample bias.',
          es: 'Sincroniza velas desde MT5 o importa CSV. Las colisiones SL/TP intra-barra se resuelven SL-primero, y Sharpe, Sortino, Factor de Beneficio y Max DD previenen el sesgo in-sample.',
        },
        topicId: 'in_sample_bias',
      },
      {
        id: 'strategies-step-execution',
        targetSelector: '[data-help-id="strategies-execution"]',
        title: {
          en: '4. Paper Gate, Live Mandate & Global HALT',
          es: '4. Puerta Paper, Mandato Live y HALT Global',
        },
        body: {
          en: 'Bots must pass minimum paper trades without BookMismatch before unlocking Live Mandate signing. Use the header HALT button anytime to flatten and disarm execution.',
          es: 'Los bots deben completar operaciones paper mínimas sin BookMismatch antes de desbloquear el Mandato Live. Usa HALT en la cabecera en cualquier momento para detener y cerrar posiciones.',
        },
        topicId: 'hedging_ticket',
      },
    ],
  },
  mt5: {
    routeKey: 'mt5',
    title: {
      en: 'MT5 EA Bridge Setup Guide',
      es: 'Guía de Conexión del Bridge MT5',
    },
    description: {
      en: 'Connect your MetaTrader 5 terminal securely to stream heartbeats, deals, and live quotes.',
      es: 'Conecta tu terminal MetaTrader 5 de forma segura para enviar heartbeats, operaciones y cotizaciones.',
    },
    steps: [
      {
        id: 'mt5-step-token',
        targetSelector: '[data-help-id="mt5-ingest-token"]',
        title: {
          en: '1. Create a Copy-Once Ingest Token',
          es: '1. Crea un Token de Ingesta de Copia Única',
        },
        body: {
          en: 'Generate a dedicated token for your terminal and copy it immediately—only its SHA-256 hash is saved and it will never be shown again.',
          es: 'Genera un token dedicado para tu terminal y cópialo de inmediato: solo guardamos su hash SHA-256 y no volverá a mostrarse.',
        },
        topicId: 'ingest_token',
      },
      {
        id: 'mt5-step-ea',
        targetSelector: '[data-help-id="mt5-ea-download"]',
        title: {
          en: '2. Download & Attach the Bridge EA',
          es: '2. Descarga y Adjunta el EA del Bridge',
        },
        body: {
          en: 'Download the compiled Expert Advisor, place it in MQL5/Experts, and attach it to any chart with Algo Trading enabled.',
          es: 'Descarga el Expert Advisor compilado, colócalo en MQL5/Experts y adjúntalo a un gráfico con Algo Trading habilitado.',
        },
      },
      {
        id: 'mt5-step-webrequest',
        targetSelector: '[data-help-id="mt5-webrequest-guide"]',
        title: {
          en: '3. Whitelist Bridge URL (Allow WebRequest)',
          es: '3. Lista Blanca en Allow WebRequest',
        },
        body: {
          en: 'In MT5 Tools > Options > Expert Advisors, enable Allow WebRequest and add the exact bridge URL shown here so MT5 does not block requests.',
          es: 'En MT5 Herramientas > Opciones > Asesores Expertos, activa Allow WebRequest y añade la URL exacta del bridge para evitar bloqueos.',
        },
        topicId: 'allow_webrequest',
      },
      {
        id: 'mt5-step-accounts',
        targetSelector: '[data-help-id="mt5-accounts-status"]',
        title: {
          en: '4. Verify Live Heartbeat & Hedging Status',
          es: '4. Verifica el Heartbeat y Estado en Vivo',
        },
        body: {
          en: 'Once attached, your account appears with balance, equity, last heartbeat timestamp, and last synced deal.',
          es: 'Una vez adjunto, tu cuenta aparecerá con balance, equidad, último heartbeat y último deal sincronizado.',
        },
        topicId: 'ea_heartbeat',
      },
    ],
  },
  analytics: {
    routeKey: 'analytics',
    title: {
      en: 'Analytics Dashboard Guide',
      es: 'Guía del Panel de Analíticas',
    },
    description: {
      en: 'Understand your portfolio KPIs, equity curve, and session edge.',
      es: 'Comprende los KPIs de tu portafolio, la curva de equidad y tu ventaja por horario.',
    },
    steps: [
      {
        id: 'analytics-step-account',
        targetSelector: '[data-help-id="analytics-account-filter"]',
        title: {
          en: '1. Scope by Account',
          es: '1. Filtra por Cuenta',
        },
        body: {
          en: 'Switch between all accounts, an MT5-linked account, or uploaded reports to isolate each system’s true metrics.',
          es: 'Alterna entre todas las cuentas, una cuenta MT5 o reportes subidos para aislar las métricas reales de cada sistema.',
        },
      },
      {
        id: 'analytics-step-kpis',
        targetSelector: '[data-help-id="analytics-kpis"]',
        title: {
          en: '2. Core Performance KPIs',
          es: '2. KPIs Principales de Rendimiento',
        },
        body: {
          en: 'Evaluate Net Profit alongside Profit Factor, Payoff Ratio, and Max Drawdown—high win rate alone can hide asymmetric tail losses.',
          es: 'Evalúa el beneficio neto junto a Profit Factor, Payoff Ratio y Max Drawdown; un win rate alto por sí solo puede ocultar pérdidas asimétricas.',
        },
        topicId: 'profit_factor',
      },
      {
        id: 'analytics-step-equity',
        targetSelector: '[data-help-id="analytics-equity"]',
        title: {
          en: '3. Equity Curve & Balance Integrity',
          es: '3. Curva de Capital e Integridad del Balance',
        },
        body: {
          en: 'Inspect cumulative growth, peak-to-trough dips, and best/worst days calculated directly from verified closed trades.',
          es: 'Inspecciona el crecimiento acumulado, caídas pico-a-valle y mejor/peor día calculados directamente desde operaciones reales cerradas.',
        },
        topicId: 'max_drawdown',
      },
      {
        id: 'analytics-step-hourly',
        targetSelector: '[data-help-id="analytics-hourly"]',
        title: {
          en: '4. Hourly Edge Discovery',
          es: '4. Descubrimiento de Ventaja Horaria',
        },
        body: {
          en: 'Spot which hours generate net edge versus low-liquidity hours that drag down expectancy.',
          es: 'Detecta qué horas generan ventaja neta frente a franjas de baja liquidez que reducen tu esperanza matemática.',
        },
        topicId: 'hourly_edge',
      },
    ],
  },
  journal: {
    routeKey: 'journal',
    title: {
      en: 'Trading Journal & Trades Log Guide',
      es: 'Guía del Diario y Registro de Operaciones',
    },
    description: {
      en: 'Filter round-trip executions, inspect net P&L after fees, and track behavioral discipline.',
      es: 'Filtra operaciones round-trip, inspecciona el PnL neto tras comisiones y controla la disciplina conductual.',
    },
    steps: [
      {
        id: 'journal-step-filters',
        targetSelector: '[data-help-id="journal-filters"]',
        title: {
          en: '1. Search & Filter Executions',
          es: '1. Busca y Filtra Operaciones',
        },
        body: {
          en: 'Filter by symbol, win/loss/breakeven outcome, date range, or account to audit specific setups or behavioral leaks.',
          es: 'Filtra por símbolo, resultado (ganada/perdida/break even), rango de fechas o cuenta para auditar setups o fugas conductuales.',
        },
        topicId: 'behavioral_leaks',
      },
      {
        id: 'journal-step-table',
        targetSelector: '[data-help-id="journal-table"]',
        title: {
          en: '2. Round-Trip Executions & Net PnL',
          es: '2. Ejecuciones Round-Trip y PnL Neto',
        },
        body: {
          en: 'Each row pairs entry and exit deals into a round-trip trade, comparing gross profit against net P&L after commission and swap.',
          es: 'Cada fila empareja entrada y salida en una operación round-trip, comparando ganancia bruta frente al PnL neto tras comisión y swap.',
        },
        topicId: 'round_trip',
      },
      {
        id: 'journal-step-pagination',
        targetSelector: '[data-help-id="journal-pagination"]',
        title: {
          en: '3. Full History & Evidence Grounding',
          es: '3. Historial Completo y Respaldo en Evidencia',
        },
        body: {
          en: 'Page through your complete verified history—every metric and R-multiple review stays grounded in these immutable trade records.',
          es: 'Recorre tu historial completo verificado: cada métrica y revisión en múltiplos R se apoya directamente en estos registros reales.',
        },
        topicId: 'evidence_grounding',
      },
    ],
  },
}

const normalizePath = (path: string): string => {
  const clean = path.split('?')[0].split('#')[0].replace(/\/+$/, '')
  return clean || '/'
}

/**
 * Resolves the active route path to its contextual TourRouteKey.
 * Note: `/journal` renders `AnalyticsDashboard` -> `'analytics'` tour,
 * `/analytics` also maps to `'analytics'`, and `/trades` renders `TradesPanel` -> `'journal'`.
 */
export const resolveTourRouteKey = (path: string | null | undefined): TourRouteKey | null => {
  if (!path) return null
  const normalized = normalizePath(path)
  if (normalized === '/strategies' || normalized.startsWith('/strategies/')) return 'strategies'
  if (normalized === '/mt5' || normalized.startsWith('/mt5/')) return 'mt5'
  if (
    normalized === '/journal' ||
    normalized.startsWith('/journal/') ||
    normalized === '/analytics' ||
    normalized.startsWith('/analytics/')
  ) {
    return 'analytics'
  }
  if (normalized === '/trades' || normalized.startsWith('/trades/')) return 'journal'
  return null
}

export const isTourRouteKey = (value: unknown): value is TourRouteKey =>
  typeof value === 'string' && (TOUR_ROUTE_KEYS as readonly string[]).includes(value)
