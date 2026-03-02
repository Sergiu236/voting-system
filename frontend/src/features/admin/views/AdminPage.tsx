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

        <TxBanner txState={vm.createTx} onReset={vm.resetCreate} className="mt-3" />
      </section>

      {/* ── 2. Start Election ──────────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Start Election</h2>

        <div className="space-y-1">
          <label className="block text-xs text-zinc-400">Election ID</label>
          <input
            type="number"
            min={0}
            value={vm.startForm.electionId}
            onChange={e => vm.setStartForm({ electionId: e.target.value })}
            placeholder="0"
            className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
          />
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

      {/* ── 3. Finalize Election ───────────────────────────────────────────── */}
      <section className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Finalize Election</h2>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs text-zinc-400">Election ID</label>
            <input
              type="number"
              min={0}
              value={vm.finalizeForm.electionId}
              onChange={e => vm.setFinalizeForm({ electionId: e.target.value })}
              placeholder="0"
              className="w-full rounded-lg border border-zinc-600 bg-zinc-700 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            />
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
      </WalletGuard>
    </div>
  )
}
