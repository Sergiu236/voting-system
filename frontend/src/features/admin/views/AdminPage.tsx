// ── AdminPage (View) ───────────────────────────────────────────────────────────
// Route: "/admin"
// Pure UI — consumes useAdminViewModel. No direct contract calls.
// Three independent action panels: Create Election, Start Election, Finalize Election.

import { useAdminViewModel } from '../viewmodels/useAdminViewModel'
import TxBanner from '@/components/TxBanner'
import WalletGuard from '@/components/WalletGuard'

// ── Main view ─────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const vm = useAdminViewModel()

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Manage elections on-chain. All write actions require a connected wallet with admin
          privileges.
        </p>
      </div>

      <WalletGuard isConnected={vm.isWalletConnected} message="Connect your wallet to use admin actions.">
      {/* ── 1. Create Election ─────────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Create Election</h2>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Election Name</label>
            <input
              type="text"
              value={vm.createForm.name}
              onChange={e => vm.setCreateForm({ name: e.target.value })}
              placeholder="General Election 2025"
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Shard Count</label>
            <input
              type="number"
              min={1}
              value={vm.createForm.shardCount}
              onChange={e => vm.setCreateForm({ shardCount: e.target.value })}
              placeholder="1"
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          onClick={vm.submitCreate}
          disabled={vm.createTx.isPending || !vm.isWalletConnected}
          className="w-full rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {vm.createTx.isPending ? 'Creating…' : 'Create Election'}
        </button>

        {vm.createTx.isSuccess && vm.createdElectionId !== null && (
          <p className="text-xs text-emerald-400">
            New election ID:{' '}
            <span className="font-mono font-bold">{vm.createdElectionId}</span>
          </p>
        )}

        <p className="text-xs text-zinc-400">
          Stored elections (local browser): <span className="font-semibold">{vm.storedElections.length}</span>
        </p>

        <TxBanner txState={vm.createTx} onReset={vm.resetCreate} className="mt-3" />
      </section>

      {/* ── 2. Voter Registry ──────────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Voter Registry</h2>

        <div className="space-y-1">
          <label className="block text-xs text-zinc-400">Election (for Merkle root + snapshot)</label>
          <select
            value={vm.selectedElectionForRoot}
            onChange={e => vm.setSelectedElectionForRoot(e.target.value)}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          >
            <option value="">Select election</option>
            {vm.storedElections.map(election => (
              <option key={election.id} value={election.id}>{`#${election.id} — ${election.name}`}</option>
            ))}
          </select>
        </div>

        <button
          onClick={vm.loadMerkleRoot}
          className="w-full rounded-lg bg-zinc-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-600"
        >
          Fetch Merkle Root from Backend
        </button>

        {vm.backendMerkleRoot && (
          <div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-300 space-y-1">
            <p>Voters in dataset: {vm.backendRootVoterCount}</p>
            <p className="break-all">Merkle root: <span className="font-mono">{vm.backendMerkleRoot}</span></p>
          </div>
        )}

        {vm.backendRootError && (
          <p className="text-xs text-red-400">{vm.backendRootError}</p>
        )}

        <button
          onClick={vm.submitSnapshot}
          disabled={vm.snapshotTx.isPending || !vm.backendMerkleRoot || !vm.isWalletConnected}
          className="w-full rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {vm.snapshotTx.isPending ? 'Snapshotting…' : 'Snapshot to Blockchain'}
        </button>

        <TxBanner txState={vm.snapshotTx} onReset={vm.resetSnapshot} className="mt-3" />

        <div className="border-t border-zinc-700 pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Check Snapshot on Blockchain</h3>
          <select
            value={vm.selectedElectionForSnapshotView}
            onChange={e => vm.setSelectedElectionForSnapshotView(e.target.value)}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          >
            <option value="">Select election</option>
            {vm.storedElections.map(election => (
              <option key={election.id} value={election.id}>{`#${election.id} — ${election.name}`}</option>
            ))}
          </select>

          <button
            onClick={vm.loadOnChainSnapshot}
            className="w-full rounded-lg bg-zinc-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-600"
          >
            Get Snapshot from Blockchain
          </button>

          {vm.onChainSnapshotRoot && (
            <p className="text-xs text-zinc-300 break-all">
              Snapshot root: <span className="font-mono">{vm.onChainSnapshotRoot}</span>
            </p>
          )}

          {vm.onChainSnapshotError && (
            <p className="text-xs text-red-400">{vm.onChainSnapshotError}</p>
          )}
        </div>
      </section>

      {/* ── 3. Register Candidates ─────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Register Candidates</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Fetch candidates from the backend dataset and register them on-chain so they appear when querying the blockchain.
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-zinc-400">Election</label>
          <select
            value={vm.selectedElectionForRegisterCandidates}
            onChange={e => {
              vm.setSelectedElectionForRegisterCandidates(e.target.value)
              vm.resetRegisterCandidates()
            }}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          >
            <option value="">Select election</option>
            {vm.storedElections.map(election => (
              <option key={election.id} value={election.id}>{`#${election.id} — ${election.name}`}</option>
            ))}
          </select>
        </div>

        <button
          onClick={vm.loadBackendCandidatesPreview}
          className="w-full rounded-lg bg-zinc-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-600"
        >
          Fetch Candidates from Backend
        </button>

        {vm.backendCandidatesPreviewError && (
          <p className="text-xs text-red-400">{vm.backendCandidatesPreviewError}</p>
        )}

        {vm.backendCandidatesPreview.length > 0 && (
          <div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3 space-y-2">
            <p className="text-xs text-zinc-400 font-semibold">{vm.backendCandidatesPreview.length} candidate(s) found in backend:</p>
            {vm.backendCandidatesPreview.map(c => (
              <div key={c.candidateId} className="text-xs text-zinc-300 border-t border-zinc-800 pt-2">
                <span className="font-semibold text-white">#{c.candidateId}</span> · {c.party} · {c.names.join(', ')}
              </div>
            ))}
          </div>
        )}

        <button
          onClick={vm.submitRegisterCandidates}
          disabled={vm.registerCandidatesTx.isPending || vm.backendCandidatesPreview.length === 0 || !vm.isWalletConnected}
          className="w-full rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {vm.registerCandidatesTx.isPending ? 'Registering…' : 'Register Candidates on Blockchain'}
        </button>

        <TxBanner txState={vm.registerCandidatesTx} onReset={vm.resetRegisterCandidates} className="mt-3" />
      </section>

      {/* ── 4. Candidates Viewer ───────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">View Candidates</h2>

        <div className="space-y-1">
          <label className="block text-xs text-zinc-400">Election</label>
          <select
            value={vm.selectedElectionForCandidates}
            onChange={e => vm.setSelectedElectionForCandidates(e.target.value)}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          >
            <option value="">Select election</option>
            {vm.storedElections.map(election => (
              <option key={election.id} value={election.id}>{`#${election.id} — ${election.name}`}</option>
            ))}
          </select>
        </div>

        <button
          onClick={vm.loadCandidates}
          className="w-full rounded-lg bg-zinc-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-600"
        >
          Open Candidates View
        </button>
      </section>

      {/* ── 5. Start Election ──────────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Start Election</h2>

        <div className="space-y-1">
          <label className="block text-xs text-zinc-400">Election ID</label>
          <select
            value={vm.startForm.electionId}
            onChange={e => vm.setStartForm({ electionId: e.target.value })}
            className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Select election</option>
            {vm.storedElections.map(election => (
              <option key={election.id} value={election.id}>{`#${election.id} — ${election.name}`}</option>
            ))}
          </select>
        </div>

        <button
          onClick={vm.submitStart}
          disabled={vm.startTx.isPending || !vm.isWalletConnected}
          className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {vm.startTx.isPending ? 'Starting…' : 'Start Election'}
        </button>

        <TxBanner txState={vm.startTx} onReset={vm.resetStart} className="mt-3" />
      </section>

      {/* ── 6. Finalize Election ───────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Finalize Election</h2>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Election ID</label>
            <select
              value={vm.finalizeForm.electionId}
              onChange={e => vm.setFinalizeForm({ electionId: e.target.value })}
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            >
              <option value="">Select election</option>
              {vm.storedElections.map(election => (
                <option key={election.id} value={election.id}>{`#${election.id} — ${election.name}`}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Proof (hex bytes)</label>
            <textarea
              rows={3}
              value={vm.finalizeForm.proof}
              onChange={e => vm.setFinalizeForm({ proof: e.target.value })}
              placeholder="0x…"
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm font-mono text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Public Inputs (hex bytes)</label>
            <textarea
              rows={3}
              value={vm.finalizeForm.publicInputs}
              onChange={e => vm.setFinalizeForm({ publicInputs: e.target.value })}
              placeholder="0x…"
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm font-mono text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </div>
        </div>

        <button
          onClick={vm.submitFinalize}
          disabled={vm.finalizeTx.isPending || !vm.isWalletConnected}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {vm.finalizeTx.isPending ? 'Finalizing…' : 'Finalize Election'}
        </button>

        <TxBanner txState={vm.finalizeTx} onReset={vm.resetFinalize} className="mt-3" />
      </section>

      {/* ── 7. Role Management ─────────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Role Management</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Grant or revoke roles on the RoleBasedAccessProxy for any address.
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Account Address</label>
            <input
              type="text"
              value={vm.roleAssignmentForm.address}
              onChange={e => vm.setRoleAssignmentForm({ address: e.target.value })}
              placeholder="0x…"
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm font-mono text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Role</label>
            <select
              value={vm.roleAssignmentForm.role}
              onChange={e => vm.setRoleAssignmentForm({ role: e.target.value })}
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {vm.availableRoles.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Action</label>
            <div className="flex gap-3">
              {(['grant', 'revoke'] as const).map(action => (
                <label
                  key={action}
                  className="flex items-center gap-2 cursor-pointer select-none"
                >
                  <input
                    type="radio"
                    name="roleAction"
                    value={action}
                    checked={vm.roleAssignmentForm.action === action}
                    onChange={() => vm.setRoleAssignmentForm({ action })}
                    className="accent-violet-500"
                  />
                  <span className={`text-sm font-medium ${action === 'grant' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {action.charAt(0).toUpperCase() + action.slice(1)}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={vm.submitRoleAssignment}
          disabled={vm.roleAssignmentTx.isPending || !vm.isWalletConnected}
          className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
            vm.roleAssignmentForm.action === 'grant'
              ? 'bg-emerald-700 hover:bg-emerald-600'
              : 'bg-red-700 hover:bg-red-600'
          }`}
        >
          {vm.roleAssignmentTx.isPending
            ? (vm.roleAssignmentForm.action === 'grant' ? 'Granting…' : 'Revoking…')
            : (vm.roleAssignmentForm.action === 'grant' ? 'Grant Role' : 'Revoke Role')}
        </button>

        <TxBanner txState={vm.roleAssignmentTx} onReset={vm.resetRoleAssignment} className="mt-3" />
      </section>
      </WalletGuard>

      {vm.candidateViewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-zinc-700 bg-zinc-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Candidates</h3>
              <button
                onClick={vm.closeCandidateView}
                className="rounded-md border border-zinc-600 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                Close
              </button>
            </div>

            {vm.candidateViewError && (
              <p className="text-sm text-red-400">{vm.candidateViewError}</p>
            )}

            {!vm.candidateViewError && vm.candidateItems.length === 0 && (
              <p className="text-sm text-zinc-400">No candidates found for this election.</p>
            )}

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {vm.candidateItems.map(candidate => (
                <div key={candidate.candidateId} className="rounded-lg border border-zinc-700 bg-zinc-800 p-4 space-y-1">
                  <p className="text-sm font-semibold text-white">
                    Candidate ID: <span className="font-mono">{candidate.candidateId}</span>
                  </p>
                  <p className="text-sm text-zinc-300">Party: <span className="font-semibold">{candidate.party}</span></p>
                  <p className="text-xs text-zinc-400">Names: {candidate.names.join(', ') || 'N/A'}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
