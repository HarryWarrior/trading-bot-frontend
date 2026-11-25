import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { executionApi } from '../api/executionApi'

export const useKillSwitchStore = defineStore('killSwitch', () => {
  const active = ref(false)
  const reason = ref('')
  const activatedAt = ref<string | null>(null)
  const updatedAt = ref<string | null>(null)
  const haltedDeployments = ref<number | null>(null)
  const busy = ref(false)
  const errorCode = ref<string | null>(null)

  const recordErr = (err: unknown) => {
    errorCode.value = err instanceof ApiError ? err.code : 'UNKNOWN_ERROR'
  }

  const loadStatus = async () => {
    errorCode.value = null
    try {
      const status = await executionApi.getKillSwitch()
      active.value = status.active
      reason.value = status.reason
      activatedAt.value = status.activatedAt
      updatedAt.value = status.updatedAt
      haltedDeployments.value = status.haltedDeployments
      return status
    } catch (err) {
      recordErr(err)
      return null
    }
  }

  const haltAll = async (haltReason: string): Promise<boolean> => {
    if (busy.value) return false
    busy.value = true
    errorCode.value = null
    try {
      const status = await executionApi.haltAll(haltReason)
      active.value = status.active
      reason.value = status.reason
      activatedAt.value = status.activatedAt
      updatedAt.value = status.updatedAt
      haltedDeployments.value = status.haltedDeployments
      return true
    } catch (err) {
      recordErr(err)
      return false
    } finally {
      busy.value = false
    }
  }

  const resumeAll = async (): Promise<boolean> => {
    if (busy.value) return false
    busy.value = true
    errorCode.value = null
    try {
      const status = await executionApi.resumeAll()
      active.value = status.active
      reason.value = status.reason
      activatedAt.value = status.activatedAt
      updatedAt.value = status.updatedAt
      haltedDeployments.value = status.haltedDeployments
      return true
    } catch (err) {
      recordErr(err)
      return false
    } finally {
      busy.value = false
    }
  }

  return {
    active,
    reason,
    activatedAt,
    updatedAt,
    haltedDeployments,
    busy,
    errorCode,
    loadStatus,
    haltAll,
    resumeAll,
  }
})
