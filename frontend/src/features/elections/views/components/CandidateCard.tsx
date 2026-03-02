// ── CandidateCard ──────────────────────────────────────────────────────────────
// Displays a single candidate's information + optional vote action.
// Pure presentational — receives props from the ViewModel via ElectionDetailsPage.
// No hooks, no direct contract calls.

import type { Candidate } from '../../models/candidate.types'

// Vote action props are optional so the card is reusable in read-only contexts.
export interface VoteActionProps {
  onVote: () => void
  isProofLoading: boolean
  isPending: boolean
  isSuccess: boolean
  error: string | null
}

interface CandidateCardProps {
  candidate: Candidate
  rank?: number
  voteAction?: VoteActionProps
}

export default function CandidateCard({ candidate, rank, voteAction }: CandidateCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-700 bg-zinc-800 p-5 transition hover:border-zinc-500">

      {/* Header row: rank + party + id */}
      <div className="flex items-center justify-between gap-2">
        {rank !== undefined && (
          <span className="text-xs font-bold text-zinc-500">#{rank}</span>
        )}
        <span className="rounded-full bg-sky-900/50 border border-sky-700 px-2.5 py-0.5 text-xs font-semibold text-sky-300 truncate">
          {candidate.party || 'Unknown Party'}
        </span>
        <span className="ml-auto text-xs text-zinc-400">
          ID <span className="font-mono text-zinc-200">{candidate.id}</span>
        </span>
      </div>

      {/* Candidate names list */}
      {candidate.names.length > 0 ? (
        <ul className="space-y-1">
          {candidate.names.map((name, i) => (
            <li key={i} className="text-sm text-zinc-200 leading-snug">
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500 italic">No names registered</p>
      )}

      {/* Votes */}
      <div className="flex items-center justify-between border-t border-zinc-700 pt-3">
        <span className="text-xs text-zinc-400">Votes</span>
        <span className="text-lg font-bold text-emerald-400">
          {candidate.totalVotes.toLocaleString()}
        </span>
      </div>

      {/* Vote action (optional) */}
      {voteAction && (
        <div className="space-y-2 border-t border-zinc-700 pt-3">
          {/* Success state */}
          {voteAction.isSuccess ? (
            <p className="rounded-lg bg-emerald-900/40 border border-emerald-700 px-3 py-2 text-xs text-emerald-300">
              ✓ Vote submitted successfully
            </p>
          ) : (
            <button
              onClick={voteAction.onVote}
              disabled={voteAction.isPending || voteAction.isProofLoading}
              className="w-full rounded-lg bg-violet-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {voteAction.isProofLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-violet-400 border-t-white" />
                  Generating proof…
                </span>
              ) : voteAction.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-violet-400 border-t-white" />
                  Transaction pending…
                </span>
              ) : (
                'Vote'
              )}
            </button>
          )}

          {/* Error state */}
          {voteAction.error && !voteAction.isPending && !voteAction.isProofLoading && !voteAction.isSuccess && (
            <p className="rounded-lg bg-red-900/30 border border-red-800 px-3 py-2 text-xs text-red-400 break-all">
              {voteAction.error}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
