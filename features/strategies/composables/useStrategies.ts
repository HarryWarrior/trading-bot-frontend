import { storeToRefs } from 'pinia'
import { useStrategiesStore } from '../stores/strategies'

export const useStrategies = () => {
  const store = useStrategiesStore()
  const refs = storeToRefs(store)
  return {
    ...refs,
    clearError: store.clearError,
    clearTradeInspector: store.clearTradeInspector,
    loadWorkspace: store.loadWorkspace,
    selectStrategy: store.selectStrategy,
    createStrategy: store.createStrategy,
    addVersion: store.addVersion,
    importCsv: store.importCsv,
    syncCandlesFromMt5: store.syncCandlesFromMt5,
    runBacktest: store.runBacktest,
    inspectRun: store.inspectRun,
    loadRunTradesPage: store.loadRunTradesPage,
    toggleRunFavorite: store.toggleRunFavorite,
    loadRunBenchmarks: store.loadRunBenchmarks,
    loadRunCostSensitivity: store.loadRunCostSensitivity,
    loadTradeContext: store.loadTradeContext,
    stopBacktestPolling: store.stopBacktestPolling,
    reset: store.reset,
    createDeployment: store.createDeployment,
    createDeploymentFromBacktest: store.createDeploymentFromBacktest,
    loadPreflight: store.loadPreflight,
    syncPreflightCandles: store.syncPreflightCandles,
    startBrokerDemo: store.startBrokerDemo,
    flattenDeployment: store.flattenDeployment,
    loadParityDrift: store.loadParityDrift,
    loadBridgeAccountSymbols: store.loadBridgeAccountSymbols,
    startPaper: store.startPaper,
    pauseDeployment: store.pauseDeployment,
    stepDeployment: store.stepDeployment,
    reconcileDeployment: store.reconcileDeployment,
    loadLiveDisclaimer: store.loadLiveDisclaimer,
    loadLivePreflight: store.loadLivePreflight,
    promoteLive: store.promoteLive,
    resumeLive: store.resumeLive,
    loadEvents: store.loadEvents,
    checkPromotionReadiness: store.checkPromotionReadiness,
    toggleStrategyFavorite: store.toggleStrategyFavorite,
    toggleStrategyLock: store.toggleStrategyLock,
    importStrategyFromJson: store.importStrategyFromJson,
    exportStrategyConfig: store.exportStrategyConfig,
  }
}
