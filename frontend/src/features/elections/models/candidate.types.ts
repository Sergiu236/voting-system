// ── Domain model: Candidate ───────────────────────────────────────────────────
// No ethers types, no React. Pure domain shape.

export interface Candidate {
  /** On-chain candidate ID */
  id: number
  /** Political party name */
  party: string
  /** Array of candidate names on the list (ordered) */
  names: string[]
  /** Aggregated vote total for this candidate in a given election */
  totalVotes: number
}
