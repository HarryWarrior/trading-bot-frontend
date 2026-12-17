import { isTourRouteKey } from '../data/tours'
import type { PersistedHelpState, TourRouteKey } from '../types/help'

export const HELP_STORAGE_KEY = 'tb.help.v1'

export interface HelpPersistenceAdapter {
  load(): PersistedHelpState
  save(state: PersistedHelpState): void
  clear(): void
}

const emptyState = (): PersistedHelpState => ({
  completedTours: [],
  dismissedBanners: [],
})

const sanitizeRouteList = (raw: unknown): TourRouteKey[] => {
  if (!Array.isArray(raw)) return []
  const seen = new Set<TourRouteKey>()
  for (const item of raw) {
    if (isTourRouteKey(item)) {
      seen.add(item)
    }
  }
  return Array.from(seen)
}

const getStorage = (): Storage | null => {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null
  return localStorage
}

export const localStorageHelpPersistence: HelpPersistenceAdapter = {
  load(): PersistedHelpState {
    const storage = getStorage()
    if (!storage) return emptyState()
    try {
      const raw = storage.getItem(HELP_STORAGE_KEY)
      if (!raw) return emptyState()
      const parsed = JSON.parse(raw) as Partial<PersistedHelpState> | null
      if (!parsed || typeof parsed !== 'object') return emptyState()
      return {
        completedTours: sanitizeRouteList(parsed.completedTours),
        dismissedBanners: sanitizeRouteList(parsed.dismissedBanners),
      }
    } catch {
      return emptyState()
    }
  },

  save(state: PersistedHelpState): void {
    const storage = getStorage()
    if (!storage) return
    try {
      const payload: PersistedHelpState = {
        completedTours: sanitizeRouteList(state.completedTours),
        dismissedBanners: sanitizeRouteList(state.dismissedBanners),
      }
      storage.setItem(HELP_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota or private-mode security errors gracefully
    }
  },

  clear(): void {
    const storage = getStorage()
    if (!storage) return
    try {
      storage.removeItem(HELP_STORAGE_KEY)
    } catch {
      // Ignore unavailable storage
    }
  },
}
