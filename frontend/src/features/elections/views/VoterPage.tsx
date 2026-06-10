import { useVoterPageViewModel } from '../viewmodels/useVoterPageViewModel'
import VoterCandidateCard from './components/VoterCandidateCard'
import ErrorMessage from '@/components/ErrorMessage'
import EmptyState from '@/components/EmptyState'
import TxBanner from '@/components/TxBanner'
import WalletGuard from '@/components/WalletGuard'
import { useWallet } from '@/web3/useWallet'
import { ElectionLookupSkeleton } from '@/components/LoadingSkeletons'

export default function VoterPage() {
  const vm = useVoterPageViewModel()
  const { account } = useWallet()

  return (
    <div className="space-y-8">
      {}
      <div>
        <h1 className="text-2xl font-bold text-white">Elections</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Active elections are shown below. Click a candidate card to cast your vote.
        </p>
      </div>

      {}
      {vm.isLoading && <ElectionLookupSkeleton />}

      {}
      {vm.error && !vm.isLoading && <ErrorMessage message={vm.error} />}

      {}
      {!vm.isLoading && !vm.error && vm.electionsWithCandidates.length === 0 && (
        <EmptyState
          title="No elections available"
          description="There are no elections available at this moment."
        />
      )}

      {}
      {(vm.txState.isSuccess || (vm.txState.status === 'error' && vm.txState.error)) && (
        <div className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-4">
          <TxBanner
            txState={vm.txState}
            successLabel="Vote submitted successfully"
            pendingLabel="Submitting vote…"
            resetLabel="Dismiss"
            onReset={vm.resetVoteState}
          />
        </div>
      )}

      {}
      {!vm.isLoading &&
        vm.electionsWithCandidates.map(({ election, electionName, candidates }) => (
          <section key={election.id} className="space-y-4" aria-label={electionName}>
            {}
            <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
              <h2 className="text-lg font-semibold text-white">
                Election:{' '}
                <span className="text-sky-300">{electionName || `#${election.id}`}</span>
              </h2>
              <span className="rounded-full border border-emerald-700/70 bg-emerald-900/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                Live
              </span>
            </div>

            {candidates.length === 0 ? (
              <EmptyState
                title="No candidates yet"
                description="This election has no registered candidates on-chain."
              />
            ) : (
              <WalletGuard
                isConnected={!!account}
                message="Connect your wallet to cast a vote in this election."
              >
                {}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {candidates.map((candidate) => {
                    const isVoted = vm.votedElections[election.id] === candidate.id
                    const hasVotedInElection = election.id in vm.votedElections
                    const isPending = vm.pendingElectionId === election.id

                    return (
                      <VoterCandidateCard
                        key={candidate.id}
                        candidate={candidate}
                        isVoted={isVoted}
                        isDisabled={hasVotedInElection || isPending}
                        isPending={isPending && !hasVotedInElection}
                        onVote={() =>
                          vm.openVoteConfirmation(
                            election.id,
                            candidate.id,
                            candidate.names[0] ?? candidate.party,
                          )
                        }
                      />
                    )
                  })}
                </div>
              </WalletGuard>
            )}
          </section>
        ))}

      {}
      {vm.pendingVote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-vote-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl space-y-5">
            {}
            <div className="space-y-1.5">
              <h3
                id="confirm-vote-title"
                className="text-lg font-semibold text-white"
              >
                Confirm Vote
              </h3>
              <p className="text-sm text-zinc-300">
                Are you sure you want to vote for{' '}
                <span className="font-semibold text-sky-300">
                  {vm.pendingVote.candidateName}
                </span>
                ?
              </p>
              <p className="text-xs text-zinc-500">
                This action is permanent and cannot be undone.
              </p>
            </div>

            {}
            {vm.voteError && (
              <div className="rounded-lg border border-red-800 bg-red-900/30 px-3 py-2 text-xs text-red-400 break-all">
                {vm.voteError}
              </div>
            )}

            {}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={vm.cancelVote}
                disabled={vm.isVoting}
                className="flex-1 rounded-xl border border-zinc-600 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={vm.confirmVote}
                disabled={vm.isVoting}
                className="flex-1 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-600 active:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {vm.isVoting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-sky-300 border-t-white" />
                    Voting…
                  </span>
                ) : (
                  'Confirm Vote'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
