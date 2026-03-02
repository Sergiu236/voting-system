// ── ElectionsPage (View) ────────────────────────────────────────────────────────
// Route: "/"
// Pure UI — consumes useElectionListViewModel, no direct contract calls.

import { Link } from 'react-router-dom'
import { useElectionListViewModel } from '../viewmodels/useElectionListViewModel'
import ElectionStateBadge from './components/ElectionStateBadge'
import ErrorMessage from '@/components/ErrorMessage'
import { ElectionLookupSkeleton } from '@/components/LoadingSkeletons'

export default function ElectionsPage() {
  const {
    electionIdInput,
    setElectionIdInput,
    load,
    election,
    isLoading,
    error,
  } = useElectionListViewModel()

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Elections</h1>
        <p className="mt-1 text-sm text-zinc-400">Look up an election by its on-chain ID.</p>
      </div>

      {/* ── Lookup form ── */}
      <div className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Find Election</h2>

        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor="election-id" className="text-sm text-zinc-300 whitespace-nowrap">
            Election ID
          </label>
          <input
            id="election-id"
            type="number"
            min={0}
            value={electionIdInput}
            onChange={(e) => setElectionIdInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            className="w-28 rounded-lg border border-zinc-600 bg-zinc-900 px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
            placeholder="e.g. 1"
          />
          <button
            onClick={load}
            disabled={isLoading}
            className="rounded-lg bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
          >
            {isLoading ? 'Loading…' : 'Load'}
          </button>
        </div>

        {/* ── States ── */}
        {isLoading && <ElectionLookupSkeleton />}

        {error && !isLoading && <ErrorMessage message={error} />}

        {election && !isLoading && (
          <div className="rounded-lg border border-zinc-700 bg-zinc-900 p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="text-sm text-zinc-400">Election</span>
                <span className="font-mono text-sm font-semibold text-white">
                  #{election.id}
                </span>
              </div>
              <ElectionStateBadge state={election.state} />
            </div>

            <Link
              to={`/election/${election.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-700 bg-sky-900/30 px-3 py-1.5 text-sm font-medium text-sky-300 transition hover:bg-sky-800/50 hover:text-sky-200"
            >
              View Details →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
