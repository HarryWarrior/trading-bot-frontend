import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { resetUserStatePlugin, resetUserStores } from '~/composables/resetUserState'
import {
  HELP_STORAGE_KEY,
  computeTourPopoverPosition,
  resolveLocalizedTopic,
  resolveTourAnchorRect,
  useHelpStore,
} from '~/features/help'

const setupPinia = () => {
  const pinia = createPinia()
  createApp({}).use(pinia)
  pinia.use(resetUserStatePlugin)
  setActivePinia(pinia)
  return pinia
}

/** Node 25 ships an inert localStorage that shadows happy-dom's; stub a plain in-memory Storage. */
const memoryStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
    key: (i: number) => Array.from(data.keys())[i] ?? null,
    get length() {
      return data.size
    },
  }
}

describe('useHelpStore & persistence', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    setupPinia()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persists completed tours and dismissed banners across Pinia re-hydration', () => {
    const store1 = useHelpStore()
    expect(store1.isBannerVisible('mt5')).toBe(true)

    store1.startTour('mt5')
    expect(store1.activeTour).toBe('mt5')
    expect(store1.currentStepIndex).toBe(0)

    store1.nextStep()
    expect(store1.currentStepIndex).toBe(1)
    store1.prevStep()
    expect(store1.currentStepIndex).toBe(0)

    // Advance through remaining steps to auto-complete
    const total = store1.activeSteps.length
    for (let i = 0; i < total; i += 1) {
      store1.nextStep()
    }

    expect(store1.activeTour).toBeNull()
    expect(store1.completedTours).toContain('mt5')
    expect(store1.isBannerVisible('mt5')).toBe(false)

    store1.dismissBanner('strategies')
    expect(store1.dismissedBanners).toContain('strategies')

    // Re-hydrate in a fresh Pinia instance
    setupPinia()
    const store2 = useHelpStore()
    expect(store2.completedTours).toContain('mt5')
    expect(store2.dismissedBanners).toEqual(expect.arrayContaining(['mt5', 'strategies']))
    expect(store2.isBannerVisible('mt5')).toBe(false)
    expect(store2.isBannerVisible('strategies')).toBe(false)
    expect(store2.isBannerVisible('analytics')).toBe(true)
  })

  it('handles corrupted localStorage payloads safely without crashing', () => {
    localStorage.setItem(HELP_STORAGE_KEY, '{not-valid-json')
    setupPinia()
    const store = useHelpStore()
    expect(store.completedTours).toEqual([])
    expect(store.dismissedBanners).toEqual([])
  })

  it('resets user-scoped state cleanly when resetUserStores() runs', () => {
    const store = useHelpStore()
    store.openGlossary('sqn')
    store.setSearchQuery('sharpe')
    store.startTour('analytics')
    store.nextStep()

    resetUserStores()

    expect(store.isGlossaryOpen).toBe(false)
    expect(store.selectedTopicId).toBeNull()
    expect(store.searchQuery).toBe('')
    expect(store.activeTour).toBeNull()
    expect(store.currentStepIndex).toBe(0)
  })

  it('provides a safe localized fallback when a topicId is missing or unknown', () => {
    const store = useHelpStore()
    store.openGlossary('unknown_metric_xyz')

    expect(store.isGlossaryOpen).toBe(true)
    expect(store.selectedTopicId).toBeNull()
    expect(store.missingTopicRequested).toBe(true)

    const enFallback = resolveLocalizedTopic('unknown_metric_xyz', 'en')
    const esFallback = resolveLocalizedTopic('unknown_metric_xyz', 'es')
    expect(enFallback.isFallback).toBe(true)
    expect(esFallback.isFallback).toBe(true)
    expect(enFallback.title).not.toContain('help.')
    expect(esFallback.title).not.toContain('help.')
    expect(enFallback.summary.length).toBeGreaterThan(10)
    expect(esFallback.summary.length).toBeGreaterThan(10)
  })

  it('falls back gracefully to floating mode when tour target DOM anchor is absent', () => {
    const missingRect = resolveTourAnchorRect('[data-help-id="non-existent-anchor"]', document)
    expect(missingRect).toBeNull()

    const floating = computeTourPopoverPosition(missingRect, 1280, 800)
    expect(floating.anchored).toBe(false)
    expect(floating.top).toBeGreaterThan(0)
    expect(floating.left).toBeGreaterThan(0)

    const fakeRect = {
      top: 100,
      bottom: 140,
      left: 80,
      right: 400,
      width: 320,
      height: 40,
      x: 80,
      y: 100,
      toJSON: () => ({}),
    } as DOMRect

    const anchored = computeTourPopoverPosition(fakeRect, 1280, 800)
    expect(anchored.anchored).toBe(true)
    expect(anchored.top).toBe(152)
    expect(anchored.left).toBe(80)
  })
})
