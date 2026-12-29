import type { HelpTopicEntry, HelpTopicId } from '../types/help'

export const HELP_TOPICS: readonly HelpTopicEntry[] = [
  // --- Strategies (26) ---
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
  {
    id: 'fast_period',
    category: 'strategies',
    title: {
      en: 'Fast EMA Period',
      es: 'Periodo EMA Rápida',
    },
    summary: {
      en: 'Number of closed bars used to compute the fast Exponential Moving Average (EMA) that reacts quickly to recent price direction.',
      es: 'Número de barras cerradas usadas para calcular la Media Móvil Exponencial (EMA) rápida, sensible al impulso reciente.',
    },
    whyItMatters: {
      en: 'Shorter periods trigger earlier entries when momentum shifts, while longer periods reduce whipsaws in choppy markets.',
      es: 'Periodos más cortos anticipan entradas al girar el impulso; periodos mayores filtran señales falsas en mercados laterales.',
    },
    formula: {
      en: 'Bullish cross when EMA(fast_period) > EMA(slow_period) on bar T',
      es: 'Cruce alcista cuando EMA(fast_period) > EMA(slow_period) en barra T',
    },
    example: {
      en: 'fast_period = 12 paired with slow_period = 26 captures medium-term swings on M15/H1.',
      es: 'fast_period = 12 junto a slow_period = 26 captura giros de medio plazo en M15/H1.',
    },
  },
  {
    id: 'slow_period',
    category: 'strategies',
    title: {
      en: 'Slow EMA Period',
      es: 'Periodo EMA Lenta',
    },
    summary: {
      en: 'Number of closed bars used to compute the slow baseline EMA representing the broader trend direction.',
      es: 'Número de barras cerradas usadas para calcular la EMA lenta base que define la tendencia principal.',
    },
    whyItMatters: {
      en: 'Must exceed fast_period so crossovers reflect genuine trend transitions rather than single-bar noise.',
      es: 'Debe superar a fast_period para que los cruces reflejen cambios reales de tendencia y no ruido de una vela.',
    },
    formula: {
      en: 'Trend bias = sign(EMA(fast_period) − EMA(slow_period))',
      es: 'Sesgo tendencial = signo(EMA(fast_period) − EMA(slow_period))',
    },
    example: {
      en: 'slow_period = 26 or 50 filters short pullbacks and keeps trades aligned with the primary swing.',
      es: 'slow_period = 26 o 50 filtra retrocesos cortos y mantiene las operaciones a favor del movimiento principal.',
    },
  },
  {
    id: 'atr_period',
    category: 'strategies',
    title: {
      en: 'ATR Period',
      es: 'Periodo ATR',
    },
    summary: {
      en: 'Lookback window of bars used to calculate Average True Range (ATR), measuring typical price volatility per candle.',
      es: 'Ventana de barras usada para calcular el Average True Range (ATR), que mide la volatilidad típica por vela.',
    },
    whyItMatters: {
      en: 'ATR scales stop-loss and take-profit distances to current market conditions instead of relying on rigid fixed pips.',
      es: 'El ATR adapta las distancias de stop-loss y take-profit a la volatilidad actual en lugar de usar pips rígidos.',
    },
    formula: {
      en: 'ATR(N) = Moving Average of True Range over N closed bars',
      es: 'ATR(N) = Media móvil del Rango Verdadero sobre N barras cerradas',
    },
    example: {
      en: 'atr_period = 14 is the standard two-week/14-bar baseline across FX and gold timeframes.',
      es: 'atr_period = 14 es la referencia estándar de 14 velas en divisas y oro.',
    },
  },
  {
    id: 'sl_atr_mult',
    category: 'strategies',
    title: {
      en: 'Stop-Loss ATR Multiplier',
      es: 'Multiplicador ATR de Stop-Loss',
    },
    summary: {
      en: 'Multiplies the current ATR value to determine how far the protective Stop-Loss is placed from the entry price.',
      es: 'Multiplica el valor actual del ATR para definir a qué distancia de la entrada se coloca el Stop-Loss protector.',
    },
    whyItMatters: {
      en: 'Too small (< 1.0) gets clipped by normal candle wicks; too large widens per-trade dollar risk and reduces lot size.',
      es: 'Un valor muy bajo (< 1.0) salta por mechas normales; uno muy alto amplía la distancia de riesgo por operación.',
    },
    formula: {
      en: 'SL Distance = ATR(atr_period) × sl_atr_mult',
      es: 'Distancia SL = ATR(atr_period) × sl_atr_mult',
    },
    example: {
      en: 'If ATR(14) = 0.0012 (12 pips) and sl_atr_mult = 1.5, SL is placed 18 pips away.',
      es: 'Si ATR(14) = 0.0012 (12 pips) y sl_atr_mult = 1.5, el SL se coloca a 18 pips.',
    },
  },
  {
    id: 'tp_atr_mult',
    category: 'strategies',
    title: {
      en: 'Take-Profit ATR Multiplier',
      es: 'Multiplicador ATR de Take-Profit',
    },
    summary: {
      en: 'Multiplies the current ATR value to place the Take-Profit target when the strategy uses volatility-based targets.',
      es: 'Multiplica el ATR actual para situar el objetivo Take-Profit cuando la plantilla usa metas basadas en volatilidad.',
    },
    whyItMatters: {
      en: 'Should exceed sl_atr_mult to maintain a positive Risk:Reward ratio on winning trades.',
      es: 'Conviene que supere a sl_atr_mult para mantener un ratio Riesgo:Beneficio favorable en operaciones ganadoras.',
    },
    formula: {
      en: 'TP Distance = ATR(atr_period) × tp_atr_mult',
      es: 'Distancia TP = ATR(atr_period) × tp_atr_mult',
    },
    example: {
      en: 'With ATR = 12 pips, sl_atr_mult = 1.5, and tp_atr_mult = 3.0, SL is 18 pips and TP is 36 pips (2:1 R:R).',
      es: 'Con ATR = 12 pips, sl_atr_mult = 1.5 y tp_atr_mult = 3.0, el SL es 18 pips y el TP 36 pips (2:1 R:R).',
    },
  },
  {
    id: 'volume_lots',
    category: 'strategies',
    title: {
      en: 'Base Order Volume (Lots)',
      es: 'Volumen Base de Orden (Lotes)',
    },
    summary: {
      en: 'Default position size in standard lots (1.00 = 100,000 base units in FX) used when the template sizes trades directly.',
      es: 'Tamaño de posición por defecto en lotes estándar (1.00 = 100,000 unidades en FX) cuando la plantilla dimensiona directo.',
    },
    whyItMatters: {
      en: 'Directly scales profit, drawdown, and margin usage; note that Risk Config sizing modes (Risk % / Fixed USD) override this when selected.',
      es: 'Escala directamente el beneficio, el drawdown y el margen; si eliges Riesgo % o USD Fijo en Gestión de Riesgo, ese modo prevalece.',
    },
    formula: {
      en: '0.01 = 1 micro-lot (~$0.10/pip) · 0.10 = 1 mini-lot (~$1/pip) · 1.00 = 1 standard lot (~$10/pip)',
      es: '0.01 = 1 micro-lote (~$0.10/pip) · 0.10 = 1 mini-lote (~$1/pip) · 1.00 = 1 lote estándar (~$10/pip)',
    },
    example: {
      en: 'On a $5,000 account, volume_lots = 0.10 risks ~$20 on a 20-pip EURUSD stop (0.4% of equity).',
      es: 'En una cuenta de $5,000, volume_lots = 0.10 arriesga ~$20 con un stop de 20 pips en EURUSD (0.4% de equidad).',
    },
  },
  {
    id: 'point',
    category: 'strategies',
    title: {
      en: 'Instrument Point Size',
      es: 'Tamaño de Punto del Instrumento',
    },
    summary: {
      en: 'Smallest price increment (tick/point) quoted by your broker for the selected symbol, used to convert pips and spread points into price.',
      es: 'Incremento mínimo de precio (punto) cotizado por el broker para el símbolo elegido, usado para convertir pips y puntos a precio.',
    },
    whyItMatters: {
      en: 'Entering the wrong point size mis-scales pip-based stops and spread filters by 10× or 100× across FX, JPY pairs, and metals.',
      es: 'Usar un punto incorrecto desescala stops en pips y filtros de spread por 10× o 100× entre pares FX, JPY y metales.',
    },
    formula: {
      en: '1 pip = 10 × point (5-digit FX: 1 pip = 0.00010 when point = 0.00001)',
      es: '1 pip = 10 × point (FX 5 dígitos: 1 pip = 0.00010 cuando point = 0.00001)',
    },
    example: {
      en: '5-digit EURUSD/GBPUSD = 0.00001 · 3-digit USDJPY = 0.001 · XAUUSD (2-decimal Gold) = 0.01.',
      es: 'EURUSD/GBPUSD (5 decimales) = 0.00001 · USDJPY (3 decimales) = 0.001 · XAUUSD (Oro 2 decimales) = 0.01.',
    },
  },
  {
    id: 'rsi_period',
    category: 'strategies',
    title: {
      en: 'RSI Period',
      es: 'Periodo RSI',
    },
    summary: {
      en: 'Number of closed candles used to compute Wilder’s Relative Strength Index (0–100 momentum oscillator).',
      es: 'Número de velas cerradas para calcular el Índice de Fuerza Relativa (RSI, oscilador de impulso de 0 a 100).',
    },
    whyItMatters: {
      en: 'Shorter RSI periods (7–9) react fast to reversals; standard 14 balances responsiveness and false-signal filtering.',
      es: 'Periodos cortos (7–9) reaccionan rápido a giros; el estándar 14 equilibra sensibilidad y filtro de ruido.',
    },
    formula: {
      en: 'RSI = 100 − (100 / (1 + AvgGain(N) / AvgLoss(N)))',
      es: 'RSI = 100 − (100 / (1 + GananciaMedia(N) / PérdidaMedia(N)))',
    },
    example: {
      en: 'rsi_period = 14 evaluates the last 14 closed candles on bar T before executing on bar T+1.',
      es: 'rsi_period = 14 evalúa las últimas 14 velas cerradas en barra T antes de ejecutar en barra T+1.',
    },
  },
  {
    id: 'oversold',
    category: 'strategies',
    title: {
      en: 'RSI Oversold Threshold',
      es: 'Umbral de Sobreventa RSI',
    },
    summary: {
      en: 'Lower RSI level below which price is treated as stretched downward, arming mean-reversion long signals.',
      es: 'Nivel inferior del RSI por debajo del cual el precio se considera sobreextendido a la baja para buscar compras por reversión.',
    },
    whyItMatters: {
      en: 'Lower thresholds (e.g. 20–25) fire fewer, higher-extremity bounce setups; higher thresholds (35) trigger more frequent entries.',
      es: 'Umbrales bajos (ej. 20–25) filtran solo rebotes extremos; umbrales altos (35) generan más entradas frecuentes.',
    },
    formula: {
      en: 'Long mean-reversion signal when RSI(T) ≤ oversold (or crosses back above)',
      es: 'Señal larga de reversión cuando RSI(T) ≤ oversold (o cruza al alza)',
    },
    example: {
      en: 'Setting oversold = 30 means a buy setup triggers only when RSI drops to 30 or below.',
      es: 'Fijar oversold = 30 activa compras únicamente cuando el RSI cae a 30 o menos.',
    },
  },
  {
    id: 'overbought',
    category: 'strategies',
    title: {
      en: 'RSI Overbought Threshold',
      es: 'Umbral de Sobrecompra RSI',
    },
    summary: {
      en: 'Upper RSI level above which price is treated as stretched upward, arming mean-reversion short signals.',
      es: 'Nivel superior del RSI por encima del cual el precio se considera sobreextendido al alza para buscar ventas por reversión.',
    },
    whyItMatters: {
      en: 'Prevents shorting strong mid-trend rallies too early when set appropriately high (70–80).',
      es: 'Evita vender demasiado pronto en subidas tendenciales si se ajusta suficientemente alto (70–80).',
    },
    formula: {
      en: 'Short mean-reversion signal when RSI(T) ≥ overbought (or crosses back below)',
      es: 'Señal corta de reversión cuando RSI(T) ≥ overbought (o cruza a la baja)',
    },
    example: {
      en: 'With oversold = 30 and overbought = 70, the bot ignores neutral 31–69 readings.',
      es: 'Con oversold = 30 y overbought = 70, el bot ignora lecturas neutrales entre 31 y 69.',
    },
  },
  {
    id: 'box_start_utc',
    category: 'strategies',
    title: {
      en: 'Range Box Start (UTC Hour)',
      es: 'Inicio Caja de Rango (Hora UTC)',
    },
    summary: {
      en: 'UTC hour (0–23) when the strategy begins recording the pre-session consolidation high and low.',
      es: 'Hora UTC (0–23) en la que la estrategia empieza a registrar el máximo y mínimo del rango previo a la sesión.',
    },
    whyItMatters: {
      en: 'Defines the quiet Asian/pre-London range whose boundaries act as breakout triggers once London liquidity opens.',
      es: 'Define el rango tranquilo asiático/pre-Londres cuyos bordes servirán de niveles de ruptura al abrir Londres.',
    },
    formula: {
      en: 'Box High/Low computed over bars with hour ∈ [box_start_utc, box_end_utc)',
      es: 'Máx/Mín de Caja calculado sobre barras con hora ∈ [box_start_utc, box_end_utc)',
    },
    example: {
      en: 'box_start_utc = 0 and box_end_utc = 7 builds the 00:00–07:00 UTC Asian session box.',
      es: 'box_start_utc = 0 y box_end_utc = 7 construye la caja asiática de 00:00 a 07:00 UTC.',
    },
  },
  {
    id: 'box_end_utc',
    category: 'strategies',
    title: {
      en: 'Range Box End (UTC Hour)',
      es: 'Fin Caja de Rango (Hora UTC)',
    },
    summary: {
      en: 'UTC hour (0–23) when the consolidation range locks and breakout levels are finalized.',
      es: 'Hora UTC (0–23) en la que se cierra la caja de consolidación y quedan fijados los niveles de ruptura.',
    },
    whyItMatters: {
      en: 'Must align with or precede trade_start_utc so the breakout window only trades a completed, causal box.',
      es: 'Debe coincidir o preceder a trade_start_utc para operar únicamente rupturas de una caja ya cerrada y causal.',
    },
    formula: {
      en: 'Breakout active only after bar timestamp hour ≥ box_end_utc',
      es: 'Ruptura activa solo cuando la hora de la barra ≥ box_end_utc',
    },
    example: {
      en: 'box_end_utc = 7 locks the overnight range right before the 07:00–08:00 UTC London open.',
      es: 'box_end_utc = 7 fija el rango nocturno justo antes de la apertura de Londres (07:00–08:00 UTC).',
    },
  },
  {
    id: 'trade_start_utc',
    category: 'strategies',
    title: {
      en: 'Trading Window Start (UTC Hour)',
      es: 'Inicio Ventana de Trading (Hora UTC)',
    },
    summary: {
      en: 'Earliest UTC hour (0–23) at which the template is permitted to trigger new breakout entries.',
      es: 'Primera hora UTC (0–23) a partir de la cual la plantilla puede abrir nuevas entradas de ruptura.',
    },
    whyItMatters: {
      en: 'Focuses entries on high-liquidity session opens (London/NY) instead of thin overnight spreads.',
      es: 'Concentra las entradas en aperturas de alta liquidez (Londres/NY) evitando spreads amplios nocturnos.',
    },
    formula: {
      en: 'Allow new entries when trade_start_utc ≤ bar_hour_utc < trade_end_utc',
      es: 'Permitir nuevas entradas cuando trade_start_utc ≤ hora_utc < trade_end_utc',
    },
    example: {
      en: 'trade_start_utc = 7 aligns entries with the Frankfurt/London open.',
      es: 'trade_start_utc = 7 alinea las entradas con la apertura de Fráncfort y Londres.',
    },
  },
  {
    id: 'trade_end_utc',
    category: 'strategies',
    title: {
      en: 'Trading Window End (UTC Hour)',
      es: 'Fin Ventana de Trading (Hora UTC)',
    },
    summary: {
      en: 'Cutoff UTC hour (0–23) after which the template stops opening new breakout trades for the day.',
      es: 'Hora límite UTC (0–23) tras la cual la plantilla deja de abrir nuevas rupturas durante el día.',
    },
    whyItMatters: {
      en: 'Prevents late-session breakouts from entering right before NY close and illiquid rollover.',
      es: 'Evita entrar en rupturas tardías justo antes del cierre de Nueva York y del rollover con poca liquidez.',
    },
    formula: {
      en: 'No new entries once bar_hour_utc ≥ trade_end_utc',
      es: 'Sin nuevas entradas cuando hora_utc ≥ trade_end_utc',
    },
    example: {
      en: 'trade_start_utc = 7 and trade_end_utc = 16 restricts entries to the London–NY core session.',
      es: 'trade_start_utc = 7 y trade_end_utc = 16 limita entradas al núcleo de la sesión Londres–NY.',
    },
  },
  {
    id: 'sl_pips_cap',
    category: 'strategies',
    title: {
      en: 'Max Stop-Loss Cap (Pips)',
      es: 'Tope Máximo de Stop-Loss (Pips)',
    },
    summary: {
      en: 'Upper ceiling in pips on the Stop-Loss distance derived from the opposite side of the breakout box.',
      es: 'Límite superior en pips para la distancia del Stop-Loss calculada desde el borde opuesto de la caja de ruptura.',
    },
    whyItMatters: {
      en: 'Caps downside risk on unusually wide range days so a single breakout stop cannot exceed your planned risk.',
      es: 'Limita la pérdida en días de rango inusualmente amplio para que un stop no dispare el riesgo previsto.',
    },
    formula: {
      en: 'Effective SL Pips = min(Box Width Pips, sl_pips_cap)',
      es: 'SL Efectivo en Pips = min(Ancho Caja en Pips, sl_pips_cap)',
    },
    example: {
      en: 'If the Asian box spans 45 pips and sl_pips_cap = 25, the stop is capped at 25 pips.',
      es: 'Si la caja asiática mide 45 pips y sl_pips_cap = 25, el stop queda acotado a 25 pips.',
    },
  },
  {
    id: 'higher_timeframe_ema',
    category: 'strategies',
    title: {
      en: 'Higher-Timeframe EMA (Zero Lookahead)',
      es: 'EMA de Marco Temporal Superior (Cero Lookahead)',
    },
    summary: {
      en: 'Computes an Exponential Moving Average on a strictly higher timeframe (htf > base_timeframe) using only already-closed HTF candles.',
      es: 'Calcula una Media Móvil Exponencial en un marco temporal estrictamente superior (htf > base_timeframe) usando únicamente velas HTF ya cerradas.',
    },
    whyItMatters: {
      en: 'Prevents intrabar HTF lookahead bias: an open H4 candle never leaks its final close price into M15 signals.',
      es: 'Evita sesgo lookahead intra-barra: una vela H4 aún abierta nunca filtra su cierre final a las señales de M15.',
    },
    formula: {
      en: 'Uses HTF bars h where h.close_time <= bar[k].close_time · Warmup = period × 2 × (htf / base_tf)',
      es: 'Usa barras HTF h con h.close_time <= bar[k].close_time · Warmup = period × 2 × (htf / base_tf)',
    },
    example: {
      en: 'On M15, HigherTimeframeEMA(H4, 50) updates only at each completed 4-hour close.',
      es: 'En M15, HigherTimeframeEMA(H4, 50) se actualiza solo al cierre completado de cada vela de 4 horas.',
    },
  },
  {
    id: 'session_range_box',
    category: 'strategies',
    title: {
      en: 'Session Range Box (Zero Lookahead)',
      es: 'Caja de Rango de Sesión (Cero Lookahead)',
    },
    summary: {
      en: 'Captures the completed high, low, and midpoint of a UTC session window (e.g. 00..07 UTC) and freezes it only after the session closes.',
      es: 'Captura el máximo, mínimo y punto medio de una sesión UTC (ej. 00..07 UTC) y los congela solo cuando la sesión termina.',
    },
    whyItMatters: {
      en: 'Blocks premature breakouts while the box is still forming and is disallowed on D1 or when start == end.',
      es: 'Bloquea rupturas prematuras mientras la caja sigue formándose y se prohíbe en D1 o cuando inicio == fin.',
    },
    formula: {
      en: 'is_ready = 1 only after bar[k].close_time >= session_end_utc (0 inside active session or data gaps)',
      es: 'is_ready = 1 solo cuando bar[k].close_time >= session_end_utc (0 dentro de sesión activa o huecos)',
    },
    example: {
      en: 'Asian Box (00..07 UTC) lets London-open rules verify asian_box.is_ready > 0 before trading sweeps.',
      es: 'La Caja Asiática (00..07 UTC) permite verificar asian_box.is_ready > 0 en Londres antes de operar barridos.',
    },
  },
  {
    id: 'crosses_above',
    category: 'strategies',
    title: {
      en: 'Causal Crossover (CROSSES_ABOVE / CROSSES_BELOW)',
      es: 'Cruce Causal (CROSSES_ABOVE / CROSSES_BELOW)',
    },
    summary: {
      en: 'Triggers on closed bar k only when the left series was at or below the right series on bar [offset+1] and strictly above on bar [offset].',
      es: 'Se activa en la barra cerrada k solo cuando la serie izquierda estaba en o debajo en [offset+1] y estrictamente arriba en [offset].',
    },
    whyItMatters: {
      en: 'Ensures an entry fires once at the exact bar of the crossover rather than repeating on every bar while above.',
      es: 'Garantiza que la entrada se dispare una sola vez en la barra exacta del cruce en lugar de repetirse cada barra.',
    },
    formula: {
      en: 'CROSSES_ABOVE: left[offset+1] <= right[offset+1] AND left[offset] > right[offset]',
      es: 'CROSSES_ABOVE: left[offset+1] <= right[offset+1] Y left[offset] > right[offset]',
    },
    example: {
      en: 'RSI(14) CROSSES_ABOVE 45 confirms momentum recovery from a pullback.',
      es: 'RSI(14) CROSSES_ABOVE 45 confirma recuperación de impulso tras un retroceso.',
    },
  },
  {
    id: 'lookback_offset',
    category: 'strategies',
    title: {
      en: 'Causal Bar Lookback Offset (0..50)',
      es: 'Desplazamiento Causal de Barra (Offset 0..50)',
    },
    summary: {
      en: 'Selects which closed bar relative to the current bar k is read: 0 is the latest closed bar, 1 is the prior closed bar, up to 50.',
      es: 'Elige qué barra cerrada respecto a la barra actual k se lee: 0 es la última cerrada, 1 la anterior cerrada, hasta 50.',
    },
    whyItMatters: {
      en: 'Negative offsets are forbidden so rules can never peek into future bars; offset 1 compares against prior bar extremes cleanly.',
      es: 'Los offsets negativos están prohibidos para impedir leer velas futuras; offset 1 compara contra extremos previos con limpieza.',
    },
    formula: {
      en: 'Series[offset] reads bar[k − offset] (0 <= offset <= 50)',
      es: 'Serie[offset] lee bar[k − offset] (0 <= offset <= 50)',
    },
    example: {
      en: 'close[0] > donchian_high[1] checks if today’s close broke yesterday’s 20-bar channel high.',
      es: 'close[0] > donchian_high[1] comprueba si el cierre actual rompió el máximo del canal de 20 barras previo.',
    },
  },
  {
    id: 'warmup_bars',
    category: 'strategies',
    title: {
      en: 'Warmup Bars Requirement',
      es: 'Barras de Calentamiento (Warmup Bars)',
    },
    summary: {
      en: 'Minimum number of closed historical bars required before any indicator or lookback offset in your strategy produces valid signals.',
      es: 'Número mínimo de barras históricas cerradas necesarias para que todos los indicadores y offsets de tu estrategia emitan señales válidas.',
    },
    whyItMatters: {
      en: 'While visible bars < warmup_bars, the causal engine safely returns HOLD so unstable initial seeds never trigger false trades.',
      es: 'Mientras barras visibles < warmup_bars, el motor causal devuelve HOLD de forma segura sin operar con semillas inestables.',
    },
    formula: {
      en: 'warmup_bars = max over all rules of (indicator_warmup + lookback_offset + crossover_extra)',
      es: 'warmup_bars = máximo sobre todas las reglas de (warmup_indicador + offset + extra_cruce)',
    },
    example: {
      en: 'HigherTimeframeEMA(H4, 50) on M15 requires 50 × 2 × 16 = 1,600 M15 bars (~17 days) to stabilize.',
      es: 'HigherTimeframeEMA(H4, 50) en M15 requiere 50 × 2 × 16 = 1,600 barras M15 (~17 días) para estabilizarse.',
    },
  },
  {
    id: 'custom_dsl_builder',
    category: 'strategies',
    title: {
      en: 'Causal Rule AST Builder',
      es: 'Constructor de Reglas Causales AST',
    },
    summary: {
      en: 'Structured no-code rule composer (AND/OR/NOT blocks) that compiles into a strongly typed JSON AST shared by Backtester and Execution.',
      es: 'Compositor visual sin código (bloques AND/OR/NOT) que genera un AST JSON tipado compartido por Backtester y Ejecución.',
    },
    whyItMatters: {
      en: 'Eliminates eval() security risks and guarantees 100% parity between historical backtests, paper trading, and live MT5 bots.',
      es: 'Elimina riesgos de eval() y garantiza 100% paridad entre backtests históricos, paper trading y bots MT5 en vivo.',
    },
    example: {
      en: 'Every edit creates an immutable StrategyVersion (v1, v2, ...) hashed with definition_sha256.',
      es: 'Cada cambio guardado crea una StrategyVersion inmutable (v1, v2, ...) con su hash definition_sha256.',
    },
  },
  {
    id: 'promotion_readiness',
    category: 'strategies',
    title: {
      en: 'Promotion Readiness Gate (010 → 003)',
      es: 'Gate de Preparación para Promoción (010 → 003)',
    },
    summary: {
      en: 'Verifies that the exact strategy definition_sha256 passed Spec 010 backtest rigor before Paper or Live deployment is allowed.',
      es: 'Verifica que el hash exacto definition_sha256 superó el rigor del backtest Spec 010 antes de habilitar Paper o Live.',
    },
    whyItMatters: {
      en: 'Prevents deploying unverified rules or edited versions whose SHA-256 no longer matches the backtested artifact.',
      es: 'Impide desplegar reglas sin validar o versiones editadas cuyo SHA-256 ya no coincide con el backtest verificado.',
    },
    formula: {
      en: 'Requires: DataIntegrity + Non-Single Split + BenchmarkSuite + CostSensitivity >= 1.5x + SHA-256 Match',
      es: 'Exige: Integridad + Modo no-single + BenchmarkSuite + Sensibilidad >= 1.5x + Coincidencia SHA-256',
    },
    example: {
      en: 'Run Test in Backtester (010) with IS/OOS Split to satisfy all 5 checks for Paper readiness.',
      es: 'Ejecuta Probar en Backtester (010) con División IS/OOS para cumplir los 5 requisitos de Paper.',
    },
  },
  {
    id: 'price_relation',
    category: 'strategies',
    title: {
      en: 'Price Relation Predicate',
      es: 'Predicado de Relación de Precio',
    },
    summary: {
      en: 'Compares a closed candle OHLC field (open, high, low, close) at a causal offset against an indicator output or constant.',
      es: 'Compara un campo OHLC de vela cerrada (open, high, low, close) en un offset causal contra un indicador o constante.',
    },
    whyItMatters: {
      en: 'Lets you express classic price-action triggers like close > ema_200 or low[1] < session_box.low cleanly.',
      es: 'Permite expresar reglas clásicas de acción del precio como close > ema_200 o low[1] < session_box.low con claridad.',
    },
    example: {
      en: 'low[1] <= ema_fast[1] AND close[0] > ema_fast[0] detects a pullback reclaim.',
      es: 'low[1] <= ema_fast[1] Y close[0] > ema_fast[0] detecta una recuperación tras retroceso.',
    },
  },
  {
    id: 'atr_adjustment',
    category: 'strategies',
    title: {
      en: 'ATR Volatility Offset',
      es: 'Ajuste de Volatilidad ATR',
    },
    summary: {
      en: 'Optional multiplier applied to any operand: effective_value = base_value + (multiplier × ATR).',
      es: 'Multiplicador opcional aplicado a cualquier operando: valor_efectivo = valor_base + (multiplicador × ATR).',
    },
    whyItMatters: {
      en: 'Adds volatility buffers (e.g., ema_20 - 0.5 × atr_14) without needing freeform math expressions.',
      es: 'Agrega márgenes por volatilidad (ej. ema_20 - 0.5 × atr_14) sin necesitar expresiones matemáticas libres.',
    },
    formula: {
      en: 'Operand + (multiplier × ATR_indicator) with multiplier ∈ [-5.0, +5.0]',
      es: 'Operando + (multiplicador × indicador_ATR) con multiplicador ∈ [-5.0, +5.0]',
    },
    example: {
      en: 'Check close > bb_lower + 0.25 × atr_14 for volatility-buffered re-entry.',
      es: 'Comprueba close > bb_lower + 0.25 × atr_14 para reentrada con margen de volatilidad.',
    },
  },
  {
    id: 'swing_pivot_structure',
    category: 'strategies',
    title: {
      en: 'Causal Swing Pivot Structure (BOS / CHoCH)',
      es: 'Estructura Causal de Pivotes Swing (BOS / CHoCH)',
    },
    summary: {
      en: 'Detects swing highs/lows strictly after right_lag closed bars confirm the pivot, emitting Break of Structure (BOS) and Change of Character (CHoCH) flags with zero repainting.',
      es: 'Detecta máximos/mínimos de swing estrictamente tras right_lag barras cerradas de confirmación, emitiendo señales de ruptura (BOS) y cambio de carácter (CHoCH) sin repintado.',
    },
    whyItMatters: {
      en: 'Naive ZigZag or fractal pivots peek into future bars; enforcing right_lag guarantees that BOS/CHoCH signals are 100% reproducible in live MT5 execution.',
      es: 'Los ZigZag o fractales ingenuos leen barras futuras; exigir right_lag garantiza que las señales BOS/CHoCH sean 100% reproducibles en ejecución MT5 en vivo.',
    },
    formula: {
      en: 'Pivot at bar (k − right_lag) confirmed on bar k · Warmup = left_bars + right_lag + 1',
      es: 'Pivote en barra (k − right_lag) confirmado en barra k · Warmup = left_bars + right_lag + 1',
    },
    example: {
      en: 'left_bars = 5, right_lag = 3 checks 5 prior bars and waits 3 closed bars before locking last_swing_high.',
      es: 'left_bars = 5, right_lag = 3 evalúa 5 barras previas y espera 3 barras cerradas antes de fijar last_swing_high.',
    },
  },
  {
    id: 'fair_value_gap',
    category: 'strategies',
    title: {
      en: 'Causal 3-Bar Fair Value Gap (FVG)',
      es: 'Fair Value Gap Causal de 3 Barras (FVG)',
    },
    summary: {
      en: 'Identifies completed 3-candle price imbalances where candle[k−1] body exceeds min_body_atr × ATR and leaves an unfilled wick gap between [k−2] and [k].',
      es: 'Identifica desequilibrios completados de 3 velas donde el cuerpo de [k−1] supera min_body_atr × ATR y deja un hueco sin solapar entre [k−2] y [k].',
    },
    whyItMatters: {
      en: 'Tracks active bullish/bearish liquidity zones (bull_top/bottom, bear_top/bottom) and expires them automatically after max_age_bars or full mitigation.',
      es: 'Rastrea zonas activas de liquidez alcista/bajista (bull_top/bottom, bear_top/bottom) y las invalida automáticamente tras max_age_bars o mitigación completa.',
    },
    formula: {
      en: 'Bullish FVG when low[k] > high[k−2] and body[k−1] ≥ min_body_atr × ATR(atr_period)',
      es: 'FVG Alcista cuando low[k] > high[k−2] y cuerpo[k−1] ≥ min_body_atr × ATR(atr_period)',
    },
    example: {
      en: 'With min_body_atr = 0.75 and max_age_bars = 30, check fvg.bull_active > 0 and close <= fvg.bull_top.',
      es: 'Con min_body_atr = 0.75 y max_age_bars = 30, comprueba fvg.bull_active > 0 y close <= fvg.bull_top.',
    },
  },
  {
    id: 'session_vwap',
    category: 'strategies',
    title: {
      en: 'Intraday Session VWAP & 1-Sigma Bands',
      es: 'VWAP de Sesión Intradía y Bandas 1-Sigma',
    },
    summary: {
      en: 'Resets volume-weighted average price and standard deviation bands at session_start_utc using only closed intraday bars (disallowed on D1).',
      es: 'Reinicia el precio medio ponderado por volumen y sus bandas de desviación en session_start_utc usando solo barras intradía cerradas (no permitido en D1).',
    },
    whyItMatters: {
      en: 'Anchors intraday institutional fair value and measures stretch via z_distance = (close − vwap) / std_dev without lookahead.',
      es: 'Ancla el valor justo institucional intradía y mide la sobreextensión mediante z_distance = (close − vwap) / std_dev sin lookahead.',
    },
    formula: {
      en: 'VWAP = Σ(TypicalPrice × Volume) / Σ(Volume) · upper_1sd / lower_1sd = VWAP ± 1σ',
      es: 'VWAP = Σ(PrecioTípico × Volumen) / Σ(Volumen) · upper_1sd / lower_1sd = VWAP ± 1σ',
    },
    example: {
      en: 'Mean reversion when vwap.z_distance < -1.5; trend continuation when close > vwap.vwap.',
      es: 'Reversión a la media cuando vwap.z_distance < -1.5; continuación cuando close > vwap.vwap.',
    },
  },
  {
    id: 'atr_percentile_regime',
    category: 'strategies',
    title: {
      en: 'ATR Volatility Percentile Regime',
      es: 'Régimen Percentil de Volatilidad ATR',
    },
    summary: {
      en: 'Ranks current ATR(atr_period) against the trailing rank_window closed bars (0..100 percentile) and outputs atr_ratio = current_ATR / rolling_median_ATR.',
      es: 'Clasifica el ATR(atr_period) actual frente a las últimas rank_window barras cerradas (percentil 0..100) y calcula atr_ratio = ATR_actual / mediana_ATR.',
    },
    whyItMatters: {
      en: 'Lets breakout strategies require volatility expansion (percentile > 60) or mean-reversion bots pause during extreme volatility spikes (percentile < 85).',
      es: 'Permite a estrategias de ruptura exigir expansión de volatilidad (percentile > 60) o pausar sistemas de reversión ante picos extremos (percentile < 85).',
    },
    formula: {
      en: 'Warmup = atr_period + rank_window · Outputs: percentile ∈ [0, 100], atr_ratio',
      es: 'Warmup = atr_period + rank_window · Salidas: percentile ∈ [0, 100], atr_ratio',
    },
    example: {
      en: 'atr_period = 14, rank_window = 100: trade breakouts only when vol_regime.percentile >= 55.',
      es: 'atr_period = 14, rank_window = 100: opera rupturas solo cuando vol_regime.percentile >= 55.',
    },
  },
  {
    id: 'strategy_export_json',
    category: 'strategies',
    title: {
      en: 'Portable Strategy JSON Export & Import',
      es: 'Exportación e Importación JSON Portable',
    },
    summary: {
      en: 'Exports any saved version or unsaved builder draft into a canonical export_schema_version = 1 JSON bundle containing the DSL AST, RiskConfig, ExecutionGuards, SHA-256, and rule summaries.',
      es: 'Exporta cualquier versión guardada o borrador del constructor a un JSON canónico (export_schema_version = 1) con el AST DSL, RiskConfig, ExecutionGuards, SHA-256 y resúmenes.',
    },
    whyItMatters: {
      en: 'Enables reproducible research workflows across trading-ai-lab, version backups, and sharing verified strategies without manual re-entry.',
      es: 'Permite flujos reproducibles de investigación con trading-ai-lab, respaldos versionados y compartir estrategias verificadas sin reconfigurarlas a mano.',
    },
    example: {
      en: 'Click Export JSON or Copy JSON in the builder, edit in Python research, and re-apply via Import JSON.',
      es: 'Pulsa Exportar JSON o Copiar JSON en el constructor, ajusta en Python y vuelve a cargarlo con Importar JSON.',
    },
  },
  {
    id: 'broker_demo',
    category: 'strategies',
    title: {
      en: 'MT5 Broker-Demo Execution (Spec 016)',
      es: 'Ejecución en MT5 Broker-Demo (Spec 016)',
    },
    summary: {
      en: 'Autonomous closed-bar execution routed to a real MT5 Demo account (trade_mode = demo) with exact Spec 010 sizing, Break-Even, and trailing stops.',
      es: 'Ejecución autónoma en cierre de barra conectada a una cuenta MT5 Demo real (trade_mode = demo) con lotaje, Break-Even y trailing Spec 010 exactos.',
    },
    whyItMatters: {
      en: 'Unlike in-memory Sim Paper, MT5 Demo trades execute against live broker spreads, swaps, and fills — and count 1-for-1 toward the Live promotion gate.',
      es: 'A diferencia de Sim Paper en memoria, MT5 Demo opera sobre spreads, swaps y ejecuciones reales del broker, y cuenta 1 a 1 para el gate de promoción a Live.',
    },
    example: {
      en: 'Complete 20 MT5 Demo trades with zero unresolved mismatches before signing a Live Mandate.',
      es: 'Completa 20 operaciones en MT5 Demo sin discrepancias abiertas antes de firmar un Mandato Live.',
    },
  },
  {
    id: 'magic_number',
    category: 'strategies',
    title: {
      en: 'Per-Deployment Magic Number',
      es: 'Magic Number por Despliegue',
    },
    summary: {
      en: 'Deterministic MT5 order identifier (200000..999999) assigned to each deployment so multiple bots can run concurrently on one Demo account safely.',
      es: 'Identificador determinista de órdenes MT5 (200000..999999) asignado a cada bot para ejecutar múltiples estrategias a la vez en una misma cuenta Demo.',
    },
    whyItMatters: {
      en: 'Reconciliation, Break-Even/trailing modifications, and Emergency Flatten filter strictly by magic_number so bots never touch manual or sibling trades.',
      es: 'La reconciliación, modificaciones de SL/TP y Emergency Flatten filtran por magic_number para no tocar nunca trades manuales ni de otros bots.',
    },
    example: {
      en: 'Bot A (EURUSD M15, #245678) and Bot B (XAUUSD H1, #612094) coexist on the same Demo login.',
      es: 'El Bot A (EURUSD M15, #245678) y el Bot B (XAUUSD H1, #612094) conviven en el mismo login Demo.',
    },
  },
  {
    id: 'parity_drift',
    category: 'strategies',
    title: {
      en: 'Backtest vs. Broker-Demo Parity Drift',
      es: 'Deriva de Paridad Backtest vs. Broker-Demo',
    },
    summary: {
      en: 'Compares realized MT5 Demo trades, Win Rate, Avg R, actual spread, and slippage against the baseline Spec 010 backtest run.',
      es: 'Compara operaciones reales en MT5 Demo, Tasa de Acierto, Avg R, spread real y slippage frente al backtest Spec 010 de referencia.',
    },
    whyItMatters: {
      en: 'Detects broker execution friction, wider-than-modeled spreads, or signal discrepancies before real capital is put at risk.',
      es: 'Detecta fricción del broker, spreads mayores a los simulados o desviaciones de señal antes de arriesgar capital real.',
    },
    formula: {
      en: 'Status: In Sync (< 1.5x spread/R delta) · Mild Drift · High Drift',
      es: 'Estado: En Sincronía · Deriva Leve · Deriva Alta',
    },
    example: {
      en: 'Metrics display "—" while 0 closed MT5 Demo trades have settled.',
      es: 'Las métricas muestran "—" mientras haya 0 operaciones MT5 Demo cerradas.',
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
  {
    id: 'live_risk_disclaimer',
    category: 'strategies',
    title: {
      en: 'Immutable Live Risk Disclaimer',
      es: 'Divulgación Legal de Riesgo Inmutable (Live)',
    },
    summary: {
      en: 'A versioned, SHA-256-hashed bilingual legal risk disclosure served by the backend that must be acknowledged before promoting a bot to real money.',
      es: 'Una divulgación legal bilingüe versionada y firmada con SHA-256 servida por el backend que debe aceptarse antes de promover un bot a dinero real.',
    },
    whyItMatters: {
      en: 'Creates an immutable audit record proving exact terms, risk clauses, and target real account acknowledged at promotion time. If the version changes, acceptance is invalidated until re-confirmed.',
      es: 'Crea un registro de auditoría inmutable que prueba los términos exactos, cláusulas de riesgo y cuenta real aceptados al promover. Si la versión cambia, se exige nueva confirmación.',
    },
    example: {
      en: 'Promoting to 111@Broker-Real requires checking all 4 clauses for version 2026-12-v1 and typing LIVE 111@Broker-Real.',
      es: 'Promover a 111@Broker-Real exige marcar las 4 cláusulas de la versión 2026-12-v1 y escribir LIVE 111@Broker-Real.',
    },
  },
  {
    id: 'allow_real_execution',
    category: 'mt5',
    title: {
      en: 'EA Real Execution Unlock (AllowRealAccountExecution)',
      es: 'Desbloqueo de Ejecución Real en EA (AllowRealAccountExecution)',
    },
    summary: {
      en: 'A terminal-side safety toggle inside TradingJournalBridge.mq5 v2.1 that stays false by default so real-money accounts cannot receive automated orders accidentally.',
      es: 'Un interruptor local de seguridad en TradingJournalBridge.mq5 v2.1 que permanece en false por defecto para evitar que cuentas reales reciban órdenes automáticas por error.',
    },
    whyItMatters: {
      en: 'Provides hardware-level defense in depth: even a valid Live promotion cannot execute on a real MT5 account unless you deliberately unlock that specific terminal.',
      es: 'Aporta defensa en profundidad en el propio terminal: ni siquiera una promoción Live válida puede operar en real si no desbloqueas explícitamente esa terminal.',
    },
    example: {
      en: 'Keep Demo terminals at AllowDemoExecution = true / AllowRealAccountExecution = false, and flip AllowRealAccountExecution = true only on your dedicated real terminal.',
      es: 'Mantén terminales Demo con AllowDemoExecution = true / AllowRealAccountExecution = false y activa AllowRealAccountExecution = true solo en tu terminal real dedicada.',
    },
  },
  {
    id: 'no_auto_resume',
    category: 'strategies',
    title: {
      en: 'No-Auto-Resume Safety Policy',
      es: 'Política de Seguridad Sin Auto-Reanudación',
    },
    summary: {
      en: 'Fail-closed execution rule for LIVE REAL bots: any loss breach, mandate expiry, mode mismatch, timeout, or sibling disarm pauses the bot permanently until a human resumes it.',
      es: 'Regla fail-closed para bots LIVE REAL: cualquier brecha de pérdida, vencimiento de mandato, discrepancia de modo, timeout o desarme de cuenta pausa el bot hasta que una persona lo reanude.',
    },
    whyItMatters: {
      en: 'Prevents runaway losses during volatile markets, broker outages, or misconfigured terminals by forbidding unattended cooldown restarts on real capital.',
      es: 'Evita pérdidas descontroladas ante volatilidad extrema, fallos del broker o terminales mal configurados al prohibir reinicios automáticos sin supervisión en dinero real.',
    },
    example: {
      en: 'After hitting maxDailyLossUsd or a sibling bot disarming 111@Broker-Real, the card shows requiresManualResume and requires clicking Resume Live.',
      es: 'Tras alcanzar maxDailyLossUsd o que otro bot desarme 111@Broker-Real, la tarjeta muestra el aviso y exige pulsar Reanudar Live manualmente.',
    },
  },
  {
    id: 'multi_market_backtest',
    category: 'strategies',
    title: {
      en: 'Multi-Market Backtest & Equal-Weight Composite',
      es: 'Backtest Multimercado y Compuesta Equal-Weight',
    },
    summary: {
      en: 'Runs one strategy version across multiple symbols with asset-class contract specs, comparing normalized % return curves and pass rate (trades ≥ 10, net profit > 0, PF ≥ 1.15).',
      es: 'Ejecuta una misma versión de estrategia en múltiples símbolos con especificaciones por clase de activo, comparando curvas en % de retorno y tasa de aprobación (trades ≥ 10, ganancia neta > 0, PF ≥ 1.15).',
    },
    whyItMatters: {
      en: 'Testing across unrelated markets exposes single-ticker overfitting and identifies which instruments genuinely fit the strategy edge before deploying to MT5 Demo.',
      es: 'Probar en varios mercados descubre el sobreajuste a un solo activo e identifica en qué instrumentos realmente funciona la ventaja antes de desplegar en MT5 Demo.',
    },
    formula: {
      en: 'Composite(t) = (1 / N) · Σ ((Equity_i(t) − InitialBalance) / InitialBalance × 100)',
      es: 'Compuesta(t) = (1 / N) · Σ ((Equity_i(t) − BalanceInicial) / BalanceInicial × 100)',
    },
    example: {
      en: 'Passing 3 of 4 symbols (EURUSD, GBPUSD, XAUUSD) while NAS100 fails signals strong FX/metals robustness and warns against running on indices.',
      es: 'Aprobar 3 de 4 símbolos (EURUSD, GBPUSD, XAUUSD) mientras NAS100 falla indica buena solidez en FX/metales y advierte no operarla en índices.',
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
