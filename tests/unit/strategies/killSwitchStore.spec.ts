import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '~/composables/useApiClient'
import { resetUserStatePlugin, resetUserStores } from '~/composables/resetUserState'

vi.mock('~/features/strategies/api/executionApi', () => ({
  executionApi: {
    getKillSwitch: vi.fn(),
    haltAll: vi.fn(),
    resumeAll: vi.fn(),
  },
}))

import { executionApi } from '~/features/strategies/api/executionApi'
import { useKillSwitchStore } from '~/features/strategies/stores/killSwitch'

const eApi = executionApi as unknown as Record<string, ReturnType<typeof vi.fn>>

beforeEach(() => {
  const pinia = createPinia()
  createApp({}).use(pinia)
  pinia.use(resetUserStatePlugin)
  setActivePinia(pinia)
  Object.values(eApi).forEach((fn) => fn.mockReset())
})

describe('useKillSwitchStore', () => {
  it('activates halt, resumes cleanly, and resets on user change', async () => {
    eApi.haltAll.mockResolvedValue({
      active: true, reason: 'Risk limit', activatedAt: 't1', updatedAt: 't1', haltedDeployments: 2,
    })
    eApi.resumeAll.mockResolvedValue({
      active: false, reason: '', activatedAt: null, updatedAt: 't2', haltedDeployments: null,
    })

    const store = useKillSwitchStore()
    const halted = await store.haltAll('Risk limit')
    expect(halted).toBe(true)
    expect(store.active).toBe(true)
    expect(store.haltedDeployments).toBe(2)

    resetUserStores()
    expect(store.active).toBe(false)
    expect(store.reason).toBe('')

    await store.haltAll('Risk limit')
    await store.resumeAll()
    expect(store.active).toBe(false)
  })

  it('captures ApiError code on halt failure', async () => {
    eApi.haltAll.mockRejectedValue(new ApiError('NETWORK_ERROR', 'offline', 0))
    const store = useKillSwitchStore()
    expect(await store.haltAll('test')).toBe(false)
    expect(store.errorCode).toBe('NETWORK_ERROR')
  })
})
