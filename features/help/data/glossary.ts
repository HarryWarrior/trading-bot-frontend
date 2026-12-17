import type { HelpTopicEntry, HelpTopicId } from '../types/help'

export const HELP_TOPICS: readonly HelpTopicEntry[] = [
  // --- Strategies (11) ---
  {
    id: 'sl_mode',
    category: 'strategies',
    title: {
      en: 'Stop-Loss Mode (SL Mode)',
      es: 'Modo de Stop-Loss (SL Mode)',
    },
    summary: {
      en: 'Defines how the protective stop price is calculated for each entry: ATR volatility multiple, fixed pips, or recent swing high/low.',
      es: 'Define cómo se calcula el precio de stop de protección en cada entrada: múltiplo de volatilidad ATR, pips fijos o máximo/mínimo de swing reciente.',
    },
    whyItMatters: {
      en: 'An adaptive ATR or structure-based stop adjusts to market volatility instead of getting stopped out by normal noise.',
      es: 'Un stop adaptativo por ATR o estructura se ajusta a la volatilidad del mercado en lugar de cerrarse por ruido normal.',
    },
    formula: {
      en: 'ATR mode: SL = Entry ± (ATR_period × atr_multiplier)',
      es: 'Modo ATR: SL = Entrada ± (ATR_periodo × multiplicador_atr)',
    },
    example: {
      en: 'With ATR(14) = 12 pips and atr_multiplier = 1.5, the stop distance is 18 pips.',
      es: 'Con ATR(14) = 12 pips y multiplicador_atr = 1.5, la distancia del stop es de 18 pips.',
    },
  },
  {
    id: 'target_rr',
    category: 'strategies',
    title: {
      en: 'Target Risk:Reward Ratio (Target R:R)',
      es: 'Ratio Objetivo Riesgo:Beneficio (Target R:R)',
    },
    summary: {
      en: 'Sets the take-profit distance as a multiple of your initial stop-loss risk (1R).',
      es: 'Establece la distancia del take-profit como un múltiplo del riesgo inicial de tu stop-loss (1R).',
    },
    whyItMatters: {
      en: 'Higher R:R lets a strategy stay profitable even with a modest win rate, provided targets are realistic for the timeframe.',
      es: 'Un R:R mayor permite que una estrategia sea rentable incluso con una tasa de acierto moderada, siempre que los objetivos sean realistas.',
    },
    formula: {
      en: 'TP Distance = Target R:R × |Entry − Initial SL|',
      es: 'Distancia TP = Target R:R × |Entrada − SL Inicial|',
    },
    example: {
      en: 'Risking 20 pips (1R) with Target R:R = 2.0 places Take Profit at +40 pips.',
      es: 'Arriesgando 20 pips (1R) con Target R:R = 2.0, el Take Profit se coloca a +40 pips.',
    },
  },
  {
    id: 'be_trigger_r',
    category: 'strategies',
    title: {
      en: 'Break-Even Trigger (BE Trigger R)',
      es: 'Activación de Break-Even (BE Trigger R)',
    },
    summary: {
      en: 'The unrealized profit threshold (in R-multiples) at which the stop-loss automatically moves to the entry price.',
      es: 'El umbral de ganancia latente (en múltiplos R) al cual el stop-loss se mueve automáticamente al precio de entrada.',
    },
    whyItMatters: {
      en: 'Moving to break-even too early (e.g. 0.3R) cuts winning trades prematurely; waiting until 1.0R+ protects capital without choking trends.',
      es: 'Mover a break-even demasiado pronto (ej. 0.3R) corta ganancias antes de tiempo; esperar a 1.0R+ protege capital sin ahogar la tendencia.',
    },
    formula: {
      en: 'Trigger when Unrealized PnL ≥ be_trigger_r × Initial Risk (1R)',
      es: 'Se activa cuando PnL Latente ≥ be_trigger_r × Riesgo Inicial (1R)',
    },
    example: {
      en: 'If BE Trigger = 1.0R and your initial stop is 25 pips, SL moves to entry once price reaches +25 pips.',
      es: 'Si BE Trigger = 1.0R y tu stop inicial es 25 pips, el SL sube a entrada cuando el precio alcanza +25 pips.',
    },
  },
  {
    id: 'trail_mode',
    category: 'strategies',
    title: {
      en: 'Trailing Stop Mode (Trail Mode)',
      es: 'Modo de Trailing Stop (Trail Mode)',
    },
    summary: {
      en: 'Controls how the stop-loss follows price in your favor after entry (none, fixed step, ATR band, or swing structure).',
      es: 'Controla cómo el stop-loss sigue al precio a tu favor tras la entrada (ninguno, paso fijo, banda ATR o estructura de swing).',
    },
    whyItMatters: {
      en: 'Trailing locks in open profits during extended trends while avoiding premature exits compared to a tight fixed target.',
      es: 'El trailing asegura ganancias abiertas en tendencias extendidas y evita salidas prematuras frente a un objetivo fijo corto.',
    },
    example: {
      en: 'ATR trailing keeps SL 1.5×ATR behind the highest high since entry on a long trade.',
      es: 'El trailing ATR mantiene el SL a 1.5×ATR por debajo del máximo desde la entrada en una compra.',
    },
  },
  {
    id: 'max_spread_to_sl_ratio',
    category: 'strategies',
    title: {
      en: 'Max Spread-to-SL Ratio',
      es: 'Ratio Máximo Spread-a-SL',
    },
    summary: {
      en: 'Safety filter that blocks entries whenever the broker bid/ask spread exceeds this fraction of the stop-loss distance.',
      es: 'Filtro de seguridad que bloquea entradas cuando el spread bid/ask del broker supera esta fracción de la distancia del stop-loss.',
    },
    whyItMatters: {
      en: 'During news or rollover spikes, wide spreads can consume 30%–50% of a tight stop before the trade even starts.',
      es: 'Durante noticias o rollover, spreads altos pueden comerse el 30%–50% de un stop ajustado nada más abrir la operación.',
    },
    formula: {
      en: 'Allow entry only if (Spread / SL Distance) ≤ max_spread_to_sl_ratio',
      es: 'Permitir entrada solo si (Spread / Distancia SL) ≤ max_spread_to_sl_ratio',
    },
    example: {
      en: 'With ratio = 0.15 and a 20-pip SL, entries are skipped if spread > 3.0 pips.',
      es: 'Con ratio = 0.15 y SL de 20 pips, se omiten entradas si el spread supera 3.0 pips.',
    },
  },
  {
    id: 'is_oos_split',
    category: 'strategies',
    title: {
      en: 'In-Sample / Out-of-Sample Split (IS/OOS)',
      es: 'División In-Sample / Out-of-Sample (IS/OOS)',
    },
    summary: {
      en: 'Partitions historical bars into a training window (IS) for tuning parameters and a blind validation window (OOS) for realistic testing.',
      es: 'Divide las barras históricas en una ventana de entrenamiento (IS) para ajustar parámetros y una ventana ciega (OOS) para validación realista.',
    },
    whyItMatters: {
      en: 'Performance on OOS bars reveals whether a strategy captures genuine market edge rather than memorizing past noise.',
      es: 'El rendimiento en barras OOS revela si la estrategia captura una ventaja real en lugar de memorizar ruido pasado.',
    },
    example: {
      en: 'A 70/30 split trains parameters on the first 70% of bars and evaluates untouched on the final 30%.',
      es: 'Una división 70/30 ajusta parámetros en el primer 70% de barras y evalúa sin tocar en el 30% final.',
    },
  },
  {
    id: 'embargo_bars',
    category: 'strategies',
    title: {
      en: 'Embargo / Purge Bars',
      es: 'Barras de Embargo / Purga',
    },
    summary: {
      en: 'A buffer of skipped candles between In-Sample and Out-of-Sample windows so overlapping trades or indicators cannot leak future state.',
      es: 'Un colchón de velas omitidas entre las ventanas In-Sample y Out-of-Sample para que operaciones o indicadores solapados no filtren estado futuro.',
    },
    whyItMatters: {
      en: 'Without an embargo gap, open positions or slow moving averages straddling the split boundary inflate OOS accuracy.',
      es: 'Sin brecha de embargo, posiciones abiertas o medias lentas que cruzan el límite inflan artificialmente el rendimiento OOS.',
    },
    example: {
      en: 'Setting embargo_bars = 50 on M15 leaves ~12.5 hours of buffer between training and test periods.',
      es: 'Configurar embargo_bars = 50 en M15 deja ~12.5 horas de colchón entre entrenamiento y prueba.',
    },
  },
  {
    id: 'expectancy_r',
    category: 'strategies',
    title: {
      en: 'Expectancy (R)',
      es: 'Esperanza Matemática (R)',
    },
    summary: {
      en: 'The average profit or loss per trade expressed in multiples of initial risk (1R).',
      es: 'La ganancia o pérdida promedio por operación expresada en múltiplos del riesgo inicial (1R).',
    },
    whyItMatters: {
      en: 'Positive Expectancy (R > 0) means the system grows capital over many trades regardless of account currency.',
      es: 'Una esperanza positiva (R > 0) significa que el sistema hace crecer el capital a lo largo de muchas operaciones.',
    },
    formula: {
      en: 'Expectancy (R) = (WinRate × AvgWin_R) − ((1 − WinRate) × AvgLoss_R)',
      es: 'Esperanza (R) = (TasaAcierto × GananciaProm_R) − ((1 − TasaAcierto) × PérdidaProm_R)',
    },
    example: {
      en: '45% win rate with +2.0R average win and 1.0R loss gives (0.45 × 2.0) − (0.55 × 1.0) = +0.35R per trade.',
      es: '45% de acierto con +2.0R ganancia media y 1.0R pérdida da (0.45 × 2.0) − (0.55 × 1.0) = +0.35R por operación.',
    },
  },
  {
    id: 'sqn',
    category: 'strategies',
    title: {
      en: 'System Quality Number (SQN)',
      es: 'Número de Calidad del Sistema (SQN)',
    },
    summary: {
      en: 'Van Tharp metric measuring how consistent a strategy’s R-multiples are relative to sample size.',
      es: 'Métrica de Van Tharp que mide qué tan consistentes son los múltiplos R de una estrategia respecto al número de operaciones.',
    },
    whyItMatters: {
      en: 'Distinguishes steady, tradable edges (SQN > 2.0) from lucky streaks driven by one outlier trade.',
      es: 'Distingue ventajas estables y operables (SQN > 2.0) de rachas de suerte impulsadas por un único trade atípico.',
    },
    formula: {
      en: 'SQN = √min(N, 100) × (Mean(R) / StdDev(R))',
      es: 'SQN = √min(N, 100) × (Media(R) / DesvEst(R))',
    },
    example: {
      en: '1.6–2.0 = Average · 2.0–3.0 = Good · 3.0+ = Excellent.',
      es: '1.6–2.0 = Promedio · 2.0–3.0 = Bueno · 3.0+ = Excelente.',
    },
  },
  {
    id: 'quantifiability_score',
    category: 'strategies',
    title: {
      en: 'Quantifiability Score',
      es: 'Puntuación de Cuantificabilidad',
    },
    summary: {
      en: 'Readiness score checking how completely a strategy’s entry, SL/TP, spread filter, and causal rules can be verified objectively.',
      es: 'Puntuación que evalúa qué tan objetivamente verificables son las reglas de entrada, SL/TP, filtro de spread y causalidad de una estrategia.',
    },
    whyItMatters: {
      en: 'Strategies with ambiguous discretionary rules cannot be reliably backtested or automated in MT5.',
      es: 'Las estrategias con reglas discrecionales ambiguas no pueden probarse en backtest ni automatizarse con fiabilidad en MT5.',
    },
    example: {
      en: 'Defined ATR SL, fixed Target R:R, and causal T → T+1 signals yield a high quantifiability score.',
      es: 'SL por ATR definido, Target R:R fijo y señales causales T → T+1 producen una cuantificabilidad alta.',
    },
  },
  {
    id: 'in_sample_bias',
    category: 'strategies',
    title: {
      en: 'In-Sample Bias (Overfitting)',
      es: 'Sesgo In-Sample (Sobreajuste)',
    },
    summary: {
      en: 'Illusory performance caused by tuning parameters too tightly to historical data or leaking future bars into signals.',
      es: 'Rendimiento ilusorio causado por ajustar parámetros en exceso a datos históricos o filtrar barras futuras en las señales.',
    },
    whyItMatters: {
      en: 'Overfit bots look spectacular in backtests and fail immediately in paper or live execution.',
      es: 'Los bots sobreajustados lucen espectaculares en backtests y fallan de inmediato en paper o cuenta real.',
    },
    example: {
      en: 'Always verify OOS metrics, pessimistic SL-first resolution, and realistic spread/commission before paper trading.',
      es: 'Verifica siempre métricas OOS, resolución pesimista SL-primero y spreads/comisiones reales antes de pasar a paper.',
    },
  },

  // --- MT5 Connection (4) ---
  {
    id: 'ingest_token',
    category: 'mt5',
    title: {
      en: 'Ingest Token (Copy-Once)',
      es: 'Token de Ingesta (Copia Única)',
    },
    summary: {
      en: 'Secret bearer credential pasted into the MT5 Expert Advisor so your terminal can stream deals and quotes to your account.',
      es: 'Credencial secreta que se pega en el Expert Advisor de MT5 para que tu terminal envíe operaciones y cotizaciones a tu cuenta.',
    },
    whyItMatters: {
      en: 'Only a SHA-256 hash is stored on the server; the plaintext token is displayed once on creation and wiped as soon as you close the modal.',
      es: 'El servidor solo guarda un hash SHA-256; el token en texto plano se muestra una sola vez y se borra al cerrar la ventana.',
    },
    example: {
      en: 'If you lose a token, revoke it immediately and generate a fresh one for your MT5 EA.',
      es: 'Si pierdes un token, revócalo de inmediato y genera uno nuevo para tu EA de MT5.',
    },
  },
  {
    id: 'allow_webrequest',
    category: 'mt5',
    title: {
      en: 'Allow WebRequest Whitelist',
      es: 'Lista Blanca Allow WebRequest',
    },
    summary: {
      en: 'MT5 terminal setting under Tools > Options > Expert Advisors that permits the EA to send HTTPS requests to your bridge URL.',
      es: 'Ajuste de MT5 en Herramientas > Opciones > Asesores Expertos que autoriza al EA a enviar peticiones HTTPS a tu URL del bridge.',
    },
    whyItMatters: {
      en: 'Without whitelisting the exact bridge origin URL, MetaTrader blocks every heartbeat and deal upload with error 4014.',
      es: 'Sin añadir la URL exacta del bridge a la lista blanca, MetaTrader bloquea cada heartbeat y envío de deals con error 4014.',
    },
    example: {
      en: 'Add the displayed bridge origin (e.g. http://localhost:8005 or your app origin) to Tools > Options > Expert Advisors.',
      es: 'Agrega el origen mostrado (ej. http://localhost:8005 o el origen de tu app) en Herramientas > Opciones > Asesores Expertos.',
    },
  },
  {
    id: 'ea_heartbeat',
    category: 'mt5',
    title: {
      en: 'EA Heartbeat & Last Seen',
      es: 'Heartbeat del EA y Última Conexión',
    },
    summary: {
      en: 'Periodic health ping sent by the running MT5 Expert Advisor reporting terminal connectivity, balance, equity, and open positions.',
      es: 'Pulso periódico enviado por el Expert Advisor en ejecución con el estado de conexión, balance, equidad y posiciones abiertas.',
    },
    whyItMatters: {
      en: 'If the heartbeat goes stale, execution switches fail-closed and blocks new entries until live market data resumes.',
      es: 'Si el heartbeat queda obsoleto, la ejecución actúa en modo fail-closed y bloquea nuevas entradas hasta recuperar datos en vivo.',
    },
    example: {
      en: 'A green "Connected" badge means a fresh heartbeat arrived within the liveness window.',
      es: 'Una insignia verde "Conectado" indica que llegó un heartbeat reciente dentro de la ventana activa.',
    },
  },
  {
    id: 'hedging_ticket',
    category: 'mt5',
    title: {
      en: 'MT5 Hedging Ticket',
      es: 'Ticket Hedging en MT5',
    },
    summary: {
      en: 'Unique position ticket assigned by MT5 hedging accounts, required when closing or reconciling a specific open position.',
      es: 'Ticket único de posición asignado por cuentas MT5 hedging, obligatorio para cerrar o reconciliar una posición abierta específica.',
    },
    whyItMatters: {
      en: 'In hedging mode, sending an opposite market order opens a second hedged leg instead of closing the first—closing requires referencing the exact ticket.',
      es: 'En modo hedging, enviar una orden contraria abre una segunda cobertura en lugar de cerrar la primera; cerrar exige usar el ticket exacto.',
    },
    example: {
      en: 'Global HALT and deployment reconciliation flatten positions by referencing each open positionTicket.',
      es: 'El HALT global y la reconciliación cierran posiciones referenciando cada positionTicket abierto.',
    },
  },

  // --- Analytics (4) ---
  {
    id: 'profit_factor',
    category: 'analytics',
    title: {
      en: 'Profit Factor',
      es: 'Factor de Beneficio (Profit Factor)',
    },
    summary: {
      en: 'Ratio of total gross profits from winning trades divided by total gross losses from losing trades.',
      es: 'Cociente entre las ganancias brutas totales de operaciones ganadoras y las pérdidas brutas totales de operaciones perdedoras.',
    },
    whyItMatters: {
      en: 'Values above 1.0 indicate profitability; 1.5+ generally reflects a resilient edge after costs.',
      es: 'Valores por encima de 1.0 indican rentabilidad; 1.5+ suele reflejar una ventaja sólida tras costes.',
    },
    formula: {
      en: 'Profit Factor = Gross Profit / |Gross Loss|',
      es: 'Factor de Beneficio = Ganancia Bruta / |Pérdida Bruta|',
    },
    example: {
      en: '$3,000 in winning trades ÷ $1,500 in losing trades = Profit Factor 2.00.',
      es: '$3,000 en trades ganadores ÷ $1,500 en perdedores = Factor de Beneficio 2.00.',
    },
  },
  {
    id: 'max_drawdown',
    category: 'analytics',
    title: {
      en: 'Maximum Drawdown (Max DD)',
      es: 'Drawdown Máximo (Max DD)',
    },
    summary: {
      en: 'The largest peak-to-trough decline in account equity before a new equity high is achieved.',
      es: 'La mayor caída desde un pico máximo de equidad hasta el valle posterior antes de recuperar un nuevo máximo.',
    },
    whyItMatters: {
      en: 'Measures worst-case capital stress and determines whether a strategy survives prop-firm or personal loss limits.',
      es: 'Mide el peor estrés de capital y determina si una estrategia respeta límites de pérdida personales o de cuentas fondeadas.',
    },
    formula: {
      en: 'Max DD % = max((Peak Equity − Trough Equity) / Peak Equity) × 100',
      es: 'Max DD % = max((Equidad Pico − Equidad Valle) / Equidad Pico) × 100',
    },
    example: {
      en: 'Falling from $10,000 peak to $9,200 trough is a -$800 (-8.00%) drawdown.',
      es: 'Caer de un pico de $10,000 a $9,200 representa un drawdown de -$800 (-8.00%).',
    },
  },
  {
    id: 'sharpe_sortino',
    category: 'analytics',
    title: {
      en: 'Sharpe & Sortino Ratios',
      es: 'Ratios de Sharpe y Sortino',
    },
    summary: {
      en: 'Risk-adjusted return ratios: Sharpe penalizes all volatility (upside and downside), while Sortino penalizes only downside volatility.',
      es: 'Ratios de retorno ajustado al riesgo: Sharpe penaliza toda volatilidad, mientras Sortino solo penaliza la volatilidad negativa.',
    },
    whyItMatters: {
      en: 'Helps compare two profitable strategies—the one with a smoother equity curve and fewer sharp drops scores higher.',
      es: 'Permite comparar estrategias rentables: puntúa mejor la que tiene curva más suave y menos caídas bruscas.',
    },
    formula: {
      en: 'Sharpe = Mean(Return) / StdDev(Return) · Sortino = Mean(Return) / DownsideDev(Return)',
      es: 'Sharpe = Media(Retorno) / DesvEst(Retorno) · Sortino = Media(Retorno) / DesvNegativa(Retorno)',
    },
    example: {
      en: 'If upside spikes inflate total volatility, Sortino stays fairer than Sharpe.',
      es: 'Si picos alcistas elevan la volatilidad total, Sortino refleja mejor el riesgo real que Sharpe.',
    },
  },
  {
    id: 'hourly_edge',
    category: 'analytics',
    title: {
      en: 'Hourly Edge (Net by Hour)',
      es: 'Ventaja Horaria (Neto por Hora)',
    },
    summary: {
      en: 'Aggregates closed net P&L by the hour of day to reveal which market sessions generate profits or consistent losses.',
      es: 'Agrupa el PnL neto cerrado por hora del día para revelar qué sesiones de mercado generan ganancias o pérdidas recurrentes.',
    },
    whyItMatters: {
      en: 'Many strategies perform well during London/NY overlap and bleed during low-liquidity rollover hours.',
      es: 'Muchas estrategias rinden bien en el solape Londres/NY y pierden dinero en horas de baja liquidez.',
    },
    example: {
      en: 'If hours 21:00–23:00 consistently show red bars, restricting trading hours can lift expectancy.',
      es: 'Si las horas 21:00–23:00 muestran barras rojas constantes, limitar el horario mejora la esperanza.',
    },
  },

  // --- Journal (4) ---
  {
    id: 'round_trip',
    category: 'journal',
    title: {
      en: 'Round-Trip Trade',
      es: 'Operación Completa (Round-Trip)',
    },
    summary: {
      en: 'A complete position lifecycle pairing entry execution with its matching exit execution, including commission and swap.',
      es: 'Ciclo completo de una posición que empareja la ejecución de entrada con su salida correspondiente, incluyendo comisión y swap.',
    },
    whyItMatters: {
      en: 'MT5 logs individual deals (in/out); grouping into round-trips lets you measure true trade win rate, duration, and net P&L.',
      es: 'MT5 registra deals individuales (entrada/salida); agrupar en round-trips permite medir tasa de acierto, duración y PnL neto real.',
    },
    example: {
      en: 'Buy 0.10 EURUSD @ 1.0850 + Sell 0.10 @ 1.0880 = 1 round-trip trade (+30 pips minus fees).',
      es: 'Compra 0.10 EURUSD @ 1.0850 + Venta 0.10 @ 1.0880 = 1 operación round-trip (+30 pips menos comisiones).',
    },
  },
  {
    id: 'r_multiple',
    category: 'journal',
    title: {
      en: 'R-Multiple',
      es: 'Múltiplo R (R-Multiple)',
    },
    summary: {
      en: 'Normalizes any trade’s net P&L by the initial risk (1R) defined at entry so trades of different sizes are directly comparable.',
      es: 'Normaliza el PnL neto de cualquier operación según el riesgo inicial (1R) definido al entrar para comparar operaciones de distinto tamaño.',
    },
    whyItMatters: {
      en: 'Evaluates execution quality independently of lot size changes as your account grows.',
      es: 'Evalúa la calidad de ejecución independientemente de cambios en el lotaje a medida que crece la cuenta.',
    },
    formula: {
      en: 'R-Multiple = Net Trade PnL / Initial Risk ($)',
      es: 'Múltiplo R = PnL Neto de la Operación / Riesgo Inicial ($)',
    },
    example: {
      en: 'Risking $50 and closing at +$125 equals +2.5R; losing $50 equals -1.0R.',
      es: 'Arriesgar $50 y cerrar en +$125 equivale a +2.5R; perder $50 equivale a -1.0R.',
    },
  },
  {
    id: 'behavioral_leaks',
    category: 'journal',
    title: {
      en: 'Behavioral Leaks',
      es: 'Fugas Conductuales',
    },
    summary: {
      en: 'Recurring execution habits—such as revenge trading after a loss, widening stops, or over-sizing—that erode an otherwise sound edge.',
      es: 'Hábitos recurrentes de ejecución —como revenge trading tras una pérdida, ampliar stops o sobre-apalancarse— que erosionan tu ventaja.',
    },
    whyItMatters: {
      en: 'Eliminating your worst 10% of impulsive trades often improves net profitability more than tweaking indicators.',
      es: 'Eliminar el peor 10% de operaciones impulsivas suele mejorar la rentabilidad más que ajustar indicadores.',
    },
    example: {
      en: 'Re-entering within 5 minutes of a -1R loss with double volume is a classic revenge-trading leak.',
      es: 'Volver a entrar a los 5 minutos de un -1R con el doble de volumen es una fuga clásica de revenge trading.',
    },
  },
  {
    id: 'evidence_grounding',
    category: 'journal',
    title: {
      en: 'Evidence Grounding',
      es: 'Respaldo en Evidencia',
    },
    summary: {
      en: 'Every insight, AI journal summary, or leak flag links directly to verifiable trade IDs, timestamps, and computed metrics.',
      es: 'Cada hallazgo, resumen de diario IA o alerta de fuga conductual enlaza directamente con IDs de operaciones, fechas y métricas verificables.',
    },
    whyItMatters: {
      en: 'Prevents vague advice or hallucinated numbers—you can inspect the exact trades behind every conclusion.',
      es: 'Evita consejos vagos o cifras inventadas: puedes inspeccionar exactamente las operaciones detrás de cada conclusión.',
    },
    example: {
      en: 'An hourly leak warning cites the specific closed tickets and net sum for that hour.',
      es: 'Una alerta de fuga horaria cita los tickets cerrados específicos y el neto acumulado de esa hora.',
    },
  },
]

export const HELP_TOPIC_IDS: readonly HelpTopicId[] = HELP_TOPICS.map((t) => t.id)

export const HELP_GLOSSARY: Record<HelpTopicId, HelpTopicEntry> = HELP_TOPICS.reduce(
  (acc, entry) => {
    acc[entry.id] = entry
    return acc
  },
  {} as Record<HelpTopicId, HelpTopicEntry>,
)

export const isHelpTopicId = (value: unknown): value is HelpTopicId =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(HELP_GLOSSARY, value)

export const getHelpTopicEntry = (topicId: string | null | undefined): HelpTopicEntry | null => {
  if (!topicId || !isHelpTopicId(topicId)) return null
  return HELP_GLOSSARY[topicId]
}
