import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '~/composables/useApiClient'
import { journalApi } from '../api/journalApi'
import { validateUploadFile } from '../composables/uploadErrors'
import { useJournalAccountsStore } from './journalAccounts'
import { useJournalTradesStore } from './journalTrades'
import type { ImportResult } from '../types'

export const useJournalImportStore = defineStore('journalImport', () => {
  const result = ref<ImportResult | null>(null)
  const loading = ref(false)
  /** Last `ApiError.code` (or client-side validation code); the UI translates it. */
  const error = ref<string | null>(null)
  const errorStatus = ref<number | null>(null)
  const errorRequestId = ref<string | null>(null)
  /** DUPLICATE_IMPORT: id of the import already stored. */
  const duplicateImportId = ref<string | null>(null)
  /** UNREADABLE_REPORT: backend-provided reason. */
  const errorReason = ref<string | null>(null)

  const reset = () => {
    result.value = null
    error.value = null
    errorStatus.value = null
    errorRequestId.value = null
    duplicateImportId.value = null
    errorReason.value = null
  }

  const upload = async (file: File): Promise<boolean> => {
    reset()
    const check = validateUploadFile(file)
    if (!check.ok) {
      error.value = check.code
      return false
    }
    loading.value = true
    try {
      result.value = await journalApi.uploadReport(file)
      // New data: refresh the account list (and trade counts) and any trades already on screen.
      const trades = useJournalTradesStore()
      void useJournalAccountsStore().load()
      if (trades.loaded) void trades.load()
      return true
    } catch (err) {
      if (err instanceof ApiError) {
        error.value = err.code
        errorStatus.value = err.status
        errorRequestId.value = err.requestId
        const details = (err.details ?? {}) as { import_id?: string; reason?: string }
        duplicateImportId.value = details.import_id ?? null
        errorReason.value = details.reason ?? null
      } else {
        error.value = 'UNKNOWN'
      }
      return false
    } finally {
      loading.value = false
    }
  }

  return { result, loading, error, errorStatus, errorRequestId, duplicateImportId, errorReason, upload, reset }
})
