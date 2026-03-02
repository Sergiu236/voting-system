// ── AdminPage (View) ───────────────────────────────────────────────────────────
// Route: "/admin"
// Pure UI — consumes useAdminViewModel. No direct contract calls.
// Three independent action panels: Create Election, Start Election, Finalize Election.

import { useAdminViewModel } from '../viewmodels/useAdminViewModel'

// ── Reusable inline-tx-status helper (local, no extra file) ──────────────────
interface TxBannerProps {
  isPending: boolean
  txHash: string | null
  isSuccess: boolean
  error: string | null
  onReset?: () => void
}

function TxBanner({ isPending, txHash, isSuccess, error, onReset }: TxBannerProps) {
  if (!isPending && !isSuccess && !error) return null

  return (
    <div className="mt-3">
      {isPending && (
        <div className="flex items-center gap-2 rounded-lg border border-violet-700 bg-violet-900/30 px-4 py-3 text-sm text-violet-300">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-white flex-shrink-0" />
          Transaction submitted — waiting for confirmation…
        </div>
      )}

      {isSuccess && txHash && (
        <div className="rounded-lg border border-emerald-700 bg-emerald-900/30 px-4 py-3 text-xs text-emerald-300 break-all">
          ✓ Success —{' '}
          <span className="font-mono">{txHash}</span>
          {onReset && (
            <button
              onClick={onReset}
              className="ml-3 underline hover:text-emerald-200"
            >
              New action
            </button>
          )}
        </div>
      )}

      {error && !isPending && !isSuccess && (
        <div className="rounded-lg border border-red-800 bg-red-900/20 px-4 py-3 text-xs text-red-400 break-all">
          {error}
        </div>
      )}
    </div>
  )
}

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

      {/* Wallet warning banner */}
      {!vm.isWalletConnected && (
        <div className="rounded-xl border border-yellow-700 bg-yellow-900/20 px-5 py-4 text-sm text-yellow-300">
          ⚠ Connect your wallet to use admin actions.
        </div>
      )}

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

        <TxBanner
          isPending={vm.createTx.isPending}
          txHash={vm.createTx.txHash}
          isSuccess={vm.createTx.isSuccess}
          error={vm.createTx.error}
          onReset={vm.resetCreate}
        />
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

        <TxBanner
          isPending={vm.startTx.isPending}
          txHash={vm.startTx.txHash}
          isSuccess={vm.startTx.isSuccess}
          error={vm.startTx.error}
          onReset={vm.resetStart}
        />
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

        <TxBanner
          isPending={vm.finalizeTx.isPending}
          txHash={vm.finalizeTx.txHash}
          isSuccess={vm.finalizeTx.isSuccess}
          error={vm.finalizeTx.error}
          onReset={vm.resetFinalize}
        />
      </section>
    </div>
  )
}
