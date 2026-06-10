export type ElectionState = 'Created' | 'Active' | 'Finalized' | 'Unknown'

export interface Election {
  id: number
  state: ElectionState
  stateRaw: number
}
