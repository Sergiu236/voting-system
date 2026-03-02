// ── ElectionDetailsPage (View) ─────────────────────────────────────────────────
// Route: "/election/:id"
// Pure UI — consumes useElectionDetailsViewModel + useVoteViewModel.
// No direct contract calls.

import { useParams, Link } from 'react-router-dom'
import { useElectionDetailsViewModel } from '../viewmodels/useElectionDetailsViewModel'
import { useVoteViewModel } from '../viewmodels/useVoteViewModel'
import ElectionStateBadge from './components/ElectionStateBadge'
import CandidateCard from './components/CandidateCard'
import ErrorMessage from '@/components/ErrorMessage'
import EmptyState from '@/components/EmptyState'
import TxBanner from '@/components/TxBanner'
import WalletGuard from '@/components/WalletGuard'
import { ElectionDetailsSkeleton } from '@/components/LoadingSkeletons'
import { useWallet } from '@/web3/useWallet'

export default function ElectionDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const electionId = parseInt(id ?? '', 10)

  const { election, candidates, isLoading, error, ballotAddress } =
    useElectionDetailsViewModel(electionId)

  const voteVM = useVoteViewModel(electionId, ballotAddress)
  const { account } = useWallet()

  const isActive = election?.state === 'Active'
  const canVote = isActive && !!ballotAddress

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
          Election{' '}
          <span className="font-mono text-sky-400">
            #{isNaN(electionId) ? id : electionId}
          </span>
        </h1>
        {election && <ElectionStateBadge state={election.state} />}
      </div>

      {/* ── Loading ── */}
      {isLoading && <ElectionDetailsSkeleton />}

      {/* ── Error ── */}
      {error && !isLoading && <ErrorMessage message={error} />}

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

          {/* ── Voting status section (Active elections only) ── */}
          {isActive && (
            <section className="rounded-xl border border-violet-800/60 bg-violet-950/30 p-5 space-y-4">
              <h2 className="text-sm font-semibold text-violet-300 uppercase tracking-wide">
                Voting
              </h2>

              {!ballotAddress && (
                <p className="text-xs text-zinc-400 italic">
                  Ballot address not available — cannot vote on this shard.
                </p>
              )}

              {ballotAddress && (
                <p className="text-xs text-zinc-300">
                  Merkle proof is generated automatically from the backend before casting your vote.
                </p>
              )}

              <WalletGuard
                isConnected={!!account}
                message="Connect your wallet to cast votes in this election."
              >
                {voteVM.proofError && (
                  <div className="rounded-lg border border-red-800 bg-red-900/30 px-4 py-3 text-xs text-red-400 break-all">
                    Proof generation failed: {voteVM.proofError}
                  </div>
                )}

                <TxBanner
                  txState={voteVM.txState}
                  successLabel="Vote confirmed"
                  pendingLabel="Vote submitted — waiting for confirmation…"
                  resetLabel="Vote again"
                  onReset={voteVM.reset}
                  className="space-y-2"
                />
              </WalletGuard>
            </section>
          )}

          {/* ── Candidates section ── */}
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
                      voteAction={
                        canVote && !!account
                          ? {
                              onVote: () => voteVM.vote(candidate.id),
                              isPending: voteVM.pendingCandidateId === candidate.id,
                              isProofLoading: voteVM.pendingProofCandidateId === candidate.id,
                              isSuccess: voteVM.successCandidateId === candidate.id,
                              error: voteVM.proofError ?? voteVM.txState.error,
                            }
                          : undefined
                      }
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
