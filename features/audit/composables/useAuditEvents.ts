import { storeToRefs } from 'pinia'
import { useAuditStore } from '../stores/audit'

/** Public entry point for pages and components consuming the audit activity log. */
export const useAuditEvents = () => {
  const store = useAuditStore()
  const refs = storeToRefs(store)
  return {
    ...refs,
    loadEvents: store.loadEvents,
    setFilter: store.setFilter,
    resetFilters: store.resetFilters,
    reset: store.reset,
  }
}
