import { useState, useCallback } from 'react'
import { useWallet } from '@/web3/useWallet'
import { useContracts } from '@/web3/useContracts'
import logger from '@/logger'

const log = logger.withContext('HealthCheck')

// ── ElectionState enum mirrors the Solidity enum ────────────────────────────
const ELECTION_STATE: Record<number, string> = {
  0: 'Created',
  1: 'Active',
  2: 'Finalized',
}

// ── Tiny helper ──────────────────────────────────────────────────────────────
function truncate(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

// ── Health-check panel ───────────────────────────────────────────────────────
function HealthCheck() {
  const { electionManager } = useContracts()
  const [electionId, setElectionId] = useState('1')
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const run = useCallback(async () => {
    setLoading(true)
    setResult(null)
    setError(null)
    log.info(`Calling getElectionState`, { electionId })
    try {
      const raw: bigint = await electionManager.getElectionState(BigInt(electionId))
      const label = ELECTION_STATE[Number(raw)] ?? `Unknown (${raw})`
      const message = `Election #${electionId} state: ${label} (raw=${raw})`
      log.success('getElectionState responded', { electionId, label, raw: raw.toString() })
      setResult(message)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('getElectionState failed', { electionId, error: message })
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [electionManager, electionId])

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
      <h2 className="text-lg font-semibold text-white">Health Check</h2>
      <p className="text-sm text-zinc-400">
        Calls <code className="text-sky-400">ElectionManager.getElectionState(id)</code> — read-only.
      </p>

      <div className="flex items-center gap-3">
        <label className="text-sm text-zinc-300 whitespace-nowrap">Election ID</label>
        <input
          type="number"
          min={0}
          value={electionId}
          onChange={(e) => setElectionId(e.target.value)}
          className="w-24 rounded-lg border border-zinc-600 bg-zinc-900 px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          onClick={run}
          disabled={loading}
          className="rounded-lg bg-sky-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-sky-500 disabled:opacity-50"
        >
          {loading ? 'Calling…' : 'Call'}
        </button>
      </div>

      {result && (
        <p className="rounded-lg bg-emerald-900/40 border border-emerald-700 px-4 py-2 text-sm text-emerald-300">
          ✓ {result}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-900/40 border border-red-700 px-4 py-2 text-sm text-red-300 break-all">
          ✗ {error}
        </p>
      )}
    </div>
  )
}

// ── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const { account, chainId, isConnecting, error, connect, disconnect } = useWallet()
  const connected = !!account

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center py-16 px-4">
      <div className="w-full max-w-lg space-y-6">

        {/* ── Header ── */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">🗳 Voting System</h1>
          <p className="mt-1 text-sm text-zinc-400">Web3 foundation layer</p>
        </div>

        {/* ── Wallet card ── */}
        <div className="rounded-xl border border-zinc-700 bg-zinc-800 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Wallet</h2>

          {connected ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Address</span>
                <span
                  title={account}
                  className="font-mono text-emerald-400 cursor-default"
                >
                  {truncate(account)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Chain ID</span>
                <span className="font-mono text-sky-400">{chainId}</span>
              </div>
              <button
                onClick={disconnect}
                className="mt-2 w-full rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-zinc-400 hover:text-white"
              >
                Disconnect (clear state)
              </button>
            </div>
          ) : (
            <button
              onClick={connect}
              disabled={isConnecting}
              className="w-full rounded-lg bg-sky-600 px-4 py-2.5 font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
            >
              {isConnecting ? 'Connecting…' : 'Connect Wallet'}
            </button>
          )}

          {error && (
            <p className="rounded-lg bg-red-900/40 border border-red-700 px-4 py-2 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>

        {/* ── Health check ── */}
        <HealthCheck />

        {/* ── Network indicator ── */}
        <p className="text-center text-xs text-zinc-600">
          Network: <span className="text-zinc-400">{import.meta.env.VITE_NETWORK ?? 'local'}</span>
        </p>
      </div>
    </div>
  )
}
