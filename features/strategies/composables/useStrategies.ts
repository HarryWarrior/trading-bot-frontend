import { storeToRefs } from 'pinia'
import { useStrategiesStore } from '../stores/strategies'

export const useStrategies = () => {
  const store = useStrategiesStore()
  const refs = storeToRefs(store)
  return {
    ...refs,
    clearError: store.clearError,
    loadWorkspace: store.loadWorkspace,
    selectStrategy: store.selectStrategy,
    createStrategy: store.createStrategy,
    addVersion: store.addVersion,
    importCsv: store.importCsv,
    runBacktest: store.runBacktest,
    inspectRun: store.inspectRun,
    createDeployment: store.createDeployment,
    startPaper: store.startPaper,
    pauseDeployment: store.pauseDeployment,
    stepDeployment: store.stepDeployment,
    reconcileDeployment: store.reconcileDeployment,
    promoteLive: store.promoteLive,
    loadEvents: store.loadEvents,
  }
}
