// ── CandidateCard ──────────────────────────────────────────────────────────────
// Displays a single candidate's information.
// Pure presentational — receives a Candidate domain model from the ViewModel.

import type { Candidate } from '../../models/candidate.types'

interface CandidateCardProps {
  candidate: Candidate
  rank?: number
}

export default function CandidateCard({ candidate, rank }: CandidateCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-700 bg-zinc-800 p-5 transition hover:border-zinc-500">

      {/* Header row: rank + party */}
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
      <div className="mt-auto flex items-center justify-between border-t border-zinc-700 pt-3">
        <span className="text-xs text-zinc-400">Votes</span>
        <span className="text-lg font-bold text-emerald-400">
          {candidate.totalVotes.toLocaleString()}
        </span>
      </div>
    </div>
  )
}
