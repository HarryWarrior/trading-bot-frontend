/** Public surface of the feature. Other features and pages import only from here. */
export { mt5Api } from './api/mt5Api'
export { mt5ErrorKey, MT5_ERROR_CODES } from './composables/mt5Errors'
export { resolveMt5View, formatStatusMoney, formatStatusTime } from './composables/mt5View'
export { mt5Messages } from './composables/messages'
export { useMt5ConnectionStore } from './stores/mt5Connection'
export { bridgeApi, toBridgeAccount, toBridgeSymbolSpec } from './api/bridge'
export { useMt5BridgeStore } from './stores/mt5Bridge'
export { useMt5Bridge } from './composables/useMt5Bridge'
export { bridgeErrorKey, resolveBridgeApiUrl } from './composables/bridgeView'
export { default as Mt5ConnectionPanel } from './components/Mt5ConnectionPanel.vue'
export { default as Mt5BridgePanel } from './components/Mt5BridgePanel.vue'
export type {
  Mt5Account,
  AccountStatus,
  SyncResult,
  IngestToken,
  CreatedIngestToken,
  BridgeAccount,
  BridgeAccountStatus,
  BridgeAccountSymbols,
  BridgeSymbolSpec,
  BridgePage,
  BridgePagination,
  EaFile,
} from './types'
