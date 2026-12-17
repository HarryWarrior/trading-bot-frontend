import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { mt5Api } from '../api/mt5Api'
import type { AccountStatus, Mt5Account, SyncResult } from '../types'

const metaOf = (err: unknown): { code: string; status: number | null; requestId: string | null } =>
  err instanceof ApiError
    ? { code: err.code, status: err.status, requestId: err.requestId }
    : { code: 'UNKNOWN', status: null, requestId: null }

export const useMt5ConnectionStore = defineStore('mt5Connection', () => {
  const accounts = ref<Mt5Account[]>([])
  /** Live status per account id; absent = not loaded or unavailable (never fake values). */
  const statuses = ref<Record<string, AccountStatus>>({})
  const statusFailed = ref<Record<string, boolean>>({})
  const syncResults = ref<Record<string, SyncResult>>({})
  const loading = ref(false)
  const linking = ref(false)
  const syncingId = ref<string | null>(null)
  const unlinkingId = ref<string | null>(null)
  const linkedJustNow = ref<Mt5Account | null>(null)
  /** Last `ApiError.code`; the UI translates it. */
  const error = ref<string | null>(null)
  const errorStatus = ref<number | null>(null)
  const errorRequestId = ref<string | null>(null)

  const clearErr = () => {
    error.value = null
    errorStatus.value = null
    errorRequestId.value = null
  }
  const setErr = (err: unknown) => {
    const meta = metaOf(err)
    error.value = meta.code
    errorStatus.value = meta.status
    errorRequestId.value = meta.requestId
  }

  const loadStatus = async (id: string) => {
    try {
      statuses.value = { ...statuses.value, [id]: await mt5Api.getStatus(id) }
      statusFailed.value = { ...statusFailed.value, [id]: false }
    } catch {
      const { [id]: _drop, ...rest } = statuses.value
      statuses.value = rest
      statusFailed.value = { ...statusFailed.value, [id]: true }
    }
  }

  const load = async () => {
    loading.value = true
    clearErr()
    try {
      accounts.value = await mt5Api.listAccounts()
    } catch (err) {
      accounts.value = []
      setErr(err)
      loading.value = false
      return
    }
    loading.value = false
    await Promise.all(accounts.value.map((a) => loadStatus(a.id)))
  }

  const link = async (): Promise<boolean> => {
    if (linking.value) return false
    linking.value = true
    clearErr()
    linkedJustNow.value = null
    try {
      const account = await mt5Api.link()
      linkedJustNow.value = account
      await load()
      return true
    } catch (err) {
      setErr(err)
      return false
    } finally {
      linking.value = false
    }
  }

  const sync = async (id: string): Promise<boolean> => {
    if (syncingId.value) return false
    syncingId.value = id
    clearErr()
    try {
      syncResults.value = { ...syncResults.value, [id]: await mt5Api.sync(id) }
      await load()
      return true
    } catch (err) {
      setErr(err)
      await loadStatus(id) // never keep showing "Connected" + old balance after a failed sync
      return false
    } finally {
      syncingId.value = null
    }
  }

  const unlink = async (id: string): Promise<boolean> => {
    if (unlinkingId.value) return false
    unlinkingId.value = id
    clearErr()
    try {
      await mt5Api.unlink(id)
      if (linkedJustNow.value?.id === id) linkedJustNow.value = null
      await load()
      return true
    } catch (err) {
      setErr(err)
      return false
    } finally {
      unlinkingId.value = null
    }
  }

  return {
    accounts, statuses, statusFailed, syncResults, loading, linking, syncingId, unlinkingId, linkedJustNow,
    error, errorStatus, errorRequestId,
    load, link, sync, unlink,
  }
})
