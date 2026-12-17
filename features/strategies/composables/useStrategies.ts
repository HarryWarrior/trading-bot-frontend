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
    syncCandlesFromMt5: store.syncCandlesFromMt5,
    runBacktest: store.runBacktest,
    inspectRun: store.inspectRun,
    stopBacktestPolling: store.stopBacktestPolling,
    reset: store.reset,
    createDeployment: store.createDeployment,
    startPaper: store.startPaper,
    pauseDeployment: store.pauseDeployment,
    stepDeployment: store.stepDeployment,
    reconcileDeployment: store.reconcileDeployment,
    promoteLive: store.promoteLive,
    loadEvents: store.loadEvents,
  }
}
