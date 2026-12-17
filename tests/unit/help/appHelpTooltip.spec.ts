import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import * as Vue from 'vue'
import * as Lucide from 'lucide-vue-next'
import { compileScript, parse } from 'vue/compiler-sfc'
import { transformSync } from 'esbuild'

const root = join(__dirname, '..', '..', '..')
const tooltipPath = join(root, 'components', 'Common', 'AppHelpTooltip.vue')
const tooltipSource = readFileSync(tooltipPath, 'utf-8')

function loadSfcComponent(source: string) {
  const { descriptor } = parse(source)
  const compiled = compileScript(descriptor, {
    id: 'app-help-tooltip',
    inlineTemplate: true,
  })
  const js = transformSync(compiled.content, { loader: 'ts', format: 'cjs' }).code
  const mod: { exports: Record<string, any> } = { exports: {} }
  const customRequire = (id: string) => {
    if (id === 'vue') return Vue
    if (id === 'lucide-vue-next') return Lucide
    throw new Error(`Unexpected import in AppHelpTooltip.vue: ${id}`)
  }
  const fn = new Function('require', 'module', 'exports', js)
  fn(customRequire, mod, mod.exports)
  return mod.exports.default
}

const AppHelpTooltip = loadSfcComponent(tooltipSource)

describe('AppHelpTooltip.vue', () => {
  it('enforces architectural and security constraints (no features/ imports, no v-html, no Math.random)', () => {
    expect(tooltipSource).not.toMatch(/~\/features|features\//)
    expect(tooltipSource).not.toContain('v-html')
    expect(tooltipSource).not.toContain('Math.random')
    expect(tooltipSource).toContain('type="button"')
    expect(tooltipSource).toContain('z-[80]')
  })

  it('toggles via click/tap and emits learn-more with topicId', async () => {
    const wrapper = mount(AppHelpTooltip, {
      props: {
        title: 'Profit Factor',
        body: 'Gross profits divided by gross losses.',
        formula: 'PF = GrossProfit / |GrossLoss|',
        example: '$3000 / $1500 = 2.00',
        topicId: 'profit_factor',
        learnMoreLabel: 'Learn more',
      },
      attachTo: document.body,
    })

    const trigger = wrapper.find('button[type="button"]')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(trigger.attributes('aria-label')).toBe('Help: Profit Factor')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('Profit Factor')
    expect(dialog.text()).toContain('Gross profits divided by gross losses.')
    expect(dialog.text()).toContain('PF = GrossProfit / |GrossLoss|')
    expect(dialog.text()).toContain('$3000 / $1500 = 2.00')

    const learnMoreBtn = dialog.findAll('button').find((b) => b.text().includes('Learn more'))
    expect(learnMoreBtn).toBeTruthy()
    await learnMoreBtn!.trigger('click')
    expect(wrapper.emitted('learn-more')).toEqual([['profit_factor']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('supports keyboard Enter, Space, Escape, and outside-click dismiss', async () => {
    const wrapper = mount(AppHelpTooltip, {
      props: {
        title: 'Expectancy (R)',
        body: 'Average return per trade in R units.',
      },
      attachTo: document.body,
    })

    const trigger = wrapper.find('button[type="button"]')

    await trigger.trigger('keydown.enter')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)

    await trigger.trigger('keydown.escape')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    await trigger.trigger('keydown.space')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)

    // Outside click dismisses
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await Vue.nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    wrapper.unmount()
  })
})
