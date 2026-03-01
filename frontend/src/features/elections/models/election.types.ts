// ── Domain model: Election ────────────────────────────────────────────────────
// No ethers types, no React. Pure domain shape.

export type ElectionState = 'Created' | 'Active' | 'Finalized' | 'Unknown'

export interface Election {
  /** On-chain election ID */
  id: number
  /** Human-readable state label */
  state: ElectionState
  /** Raw uint8 value returned by the contract (0 / 1 / 2) */
  stateRaw: number
}
