import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')

describe('Spec 019 — Design system, transitions.dev motion & trading visuals', () => {
  it('loads transitions.css before main.css in nuxt.config.ts', () => {
    const config = readFileSync(join(root, 'nuxt.config.ts'), 'utf8')
    const transitionsIdx = config.indexOf('~/assets/css/transitions.css')
    const mainIdx = config.indexOf('~/assets/css/main.css')
    expect(transitionsIdx).toBeGreaterThan(-1)
    expect(mainIdx).toBeGreaterThan(transitionsIdx)
  })

  it('ships transitions.dev tokens, semantic --motion-* layer, t-* primitives, and prefers-reduced-motion guards', () => {
    const css = readFileSync(join(root, 'assets/css/transitions.css'), 'utf8')
    for (const token of [
      '--duration-micro',
      '--duration-quick',
      '--duration-fast',
      '--ease-smooth-out',
      '--motion-hover-in',
      '--motion-overlay-enter',
      '--motion-press-scale',
      '.t-press',
      '.t-modal-panel',
      '.t-dropdown',
      '.t-icon-swap',
      '.t-tooltip',
      '.t-error-shake',
      '.t-number-pop',
      '.t-skeleton',
      '@media (prefers-reduced-motion: reduce)',
    ]) {
      expect(css).toContain(token)
    }
  })

  it('defines the 4-tier layered glass system and 8-point grid tokens in main.css & tailwind.config.js', () => {
    const mainCss = readFileSync(join(root, 'assets/css/main.css'), 'utf8')
    const tw = readFileSync(join(root, 'tailwind.config.js'), 'utf8')
    for (const cls of ['.glass-canvas', '.glass-surface', '.glass-elevated', '.glass-overlay', '--space-1: 8px', '.tabular-nums-mono']) {
      expect(mainCss).toContain(cls)
    }
    for (const scale of ["'display'", "'page-title'", "'section-title'", "'card-title'", "'kpi'", "'body'", "'caption'", "'micro'"]) {
      expect(tw).toContain(scale)
    }
    expect(tw).toContain('./features/**/*.{js,vue,ts}')
  })

  it('ships the full-screen trading charts artwork and mounts AppAmbientBackground across landing, auth, and workspace', () => {
    expect(existsSync(join(root, 'public/images/trading-charts-ambient.svg'))).toBe(true)
    const ambient = readFileSync(join(root, 'components/Common/AppAmbientBackground.vue'), 'utf8')
    expect(ambient).toContain('/images/trading-charts-ambient.svg')

    expect(readFileSync(join(root, 'pages/index.vue'), 'utf8')).toContain('<AppAmbientBackground variant="landing"')
    expect(readFileSync(join(root, 'layouts/auth.vue'), 'utf8')).toContain('<AppAmbientBackground variant="auth"')
    expect(readFileSync(join(root, 'layouts/default.vue'), 'utf8')).toContain('<AppAmbientBackground variant="workspace"')
  })

  it('uses Lucide icons instead of legacy emojis in AppSidebar, AppConfirmDeleteModal, and landing page', () => {
    const sidebar = readFileSync(join(root, 'components/Common/AppSidebar.vue'), 'utf8')
    const confirmModal = readFileSync(join(root, 'components/Common/AppConfirmDeleteModal.vue'), 'utf8')
    const landing = readFileSync(join(root, 'pages/index.vue'), 'utf8')
    for (const emoji of ['📊', '📓', '📤', '🔌', '🤖', '📖', '📈', '📅', '🕯️', '🗑️']) {
      expect(sidebar).not.toContain(emoji)
      expect(confirmModal).not.toContain(emoji)
      expect(landing).not.toContain(emoji)
    }
  })

  it('renders StrategyChartVisual trading-chart previews in strategy preset cards and catalog rows', () => {
    expect(existsSync(join(root, 'features/strategies/components/StrategyChartVisual.vue'))).toBe(true)
    expect(readFileSync(join(root, 'features/strategies/components/StrategyPresetSelector.vue'), 'utf8')).toContain('<StrategyChartVisual')
    expect(readFileSync(join(root, 'features/strategies/components/StrategyCatalogPanel.vue'), 'utf8')).toContain('<StrategyChartVisual')
  })
})
