import { storeToRefs } from 'pinia'
import { useKillSwitchStore } from '../stores/killSwitch'

export const useKillSwitch = () => {
  const store = useKillSwitchStore()
  const refs = storeToRefs(store)
  return {
    ...refs,
    loadStatus: store.loadStatus,
    haltAll: store.haltAll,
    resumeAll: store.resumeAll,
  }
}
