export type TxStatus = 'idle' | 'pending' | 'success' | 'error'

export interface TxReceipt {
  hash: string
  blockNumber: number
  status: number
}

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
