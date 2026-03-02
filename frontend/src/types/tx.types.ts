// ── Transaction domain types ────────────────────────────────────────────────────
// Minimal domain wrapper around ethers transaction results.
// No ethers types exposed beyond this file. Used by all write-layer ViewModels.

/** Lifecycle of a blockchain write operation */
export type TxStatus = 'idle' | 'pending' | 'success' | 'error'

/** Minimal receipt returned after a confirmed transaction */
export interface TxReceipt {
  /** Transaction hash */
  hash: string
  /** Block number where the tx was confirmed */
  blockNumber: number
  /** 1 = success, 0 = reverted */
  status: number
}

/** Shape exposed by every write-layer ViewModel for a single operation */
export interface TxState {
  status: TxStatus
  isPending: boolean
  isSuccess: boolean
  txHash: string | null
  error: string | null
}

export const INITIAL_TX_STATE: TxState = {
  status: 'idle',
  isPending: false,
  isSuccess: false,
  txHash: null,
  error: null,
}
