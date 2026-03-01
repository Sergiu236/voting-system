// ── ElectionDetailsPage (View) ─────────────────────────────────────────────────
// Route: "/election/:id"
// Pure UI — consumes useElectionDetailsViewModel, no direct contract calls.

import { useParams, Link } from 'react-router-dom'
import { useElectionDetailsViewModel } from '../viewmodels/useElectionDetailsViewModel'
import ElectionStateBadge from './components/ElectionStateBadge'
import CandidateCard from './components/CandidateCard'
import Spinner from '@/components/Spinner'
import ErrorMessage from '@/components/ErrorMessage'
import EmptyState from '@/components/EmptyState'

export default function ElectionDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const electionId = parseInt(id ?? '', 10)
  const { election, candidates, isLoading, error } = useElectionDetailsViewModel(electionId)

  return (
    <div className="space-y-6">
      {/* ── Back nav ── */}
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-200 transition"
      >
        ← Back to Elections
      </Link>

      {/* ── Header ── */}
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-white">
          Election <span className="font-mono text-sky-400">#{isNaN(electionId) ? id : electionId}</span>
        </h1>
        {election && <ElectionStateBadge state={election.state} />}
      </div>

      {/* ── Loading ── */}
      {isLoading && (
        <Spinner label="Loading election details…" className="py-8" />
      )}

      {/* ── Error ── */}
      {error && !isLoading && (
        <ErrorMessage message={error} />
      )}

      {/* ── Content ── */}
      {!isLoading && !error && election && (
        <div className="space-y-6">

          {/* Election meta */}
          <div className="rounded-xl border border-zinc-700 bg-zinc-800 p-5 flex items-center justify-between flex-wrap gap-3">
            <div className="space-y-1">
              <p className="text-xs text-zinc-500 uppercase tracking-wide">Election ID</p>
              <p className="font-mono text-lg font-bold text-white">{election.id}</p>
            </div>
            <div className="space-y-1 text-right">
              <p className="text-xs text-zinc-500 uppercase tracking-wide">State</p>
              <ElectionStateBadge state={election.state} />
            </div>
          </div>

          {/* Candidates section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Candidates
                {candidates.length > 0 && (
                  <span className="ml-2 text-sm font-normal text-zinc-400">
                    ({candidates.length})
                  </span>
                )}
              </h2>
            </div>

            {candidates.length === 0 ? (
              <EmptyState
                title="No candidates registered"
                description="This election has no candidates on-chain yet."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {candidates
                  .slice()
                  .sort((a, b) => b.totalVotes - a.totalVotes)
                  .map((candidate, index) => (
                    <CandidateCard
                      key={candidate.id}
                      candidate={candidate}
                      rank={index + 1}
                    />
                  ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
