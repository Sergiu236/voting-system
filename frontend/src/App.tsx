// ── App — Layout shell ──────────────────────────────────────────────────────────
// Renders the top-level Chrome: wallet bar + nav.
// Child routes render inside <Outlet />.
// No direct contract calls here — wallet state only for the connection bar.

import { Outlet, NavLink } from 'react-router-dom'
import { useWallet } from '@/web3/useWallet'
import logger from '@/logger'
import NetworkMismatchWarning from '@/components/NetworkMismatchWarning'

const log = logger.withContext('App')

function truncate(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

const NAV_LINK_BASE =
  'px-3 py-1.5 rounded-md text-sm font-medium transition'
const NAV_LINK_ACTIVE =
  'bg-zinc-700 text-white'
const NAV_LINK_INACTIVE =
  'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'

// ── Layout shell ─────────────────────────────────────────────────────────────
export default function App() {
  const { account, chainId, isConnecting, error, connect, disconnect } = useWallet()
  const connected = !!account
  const expectedChainIdRaw = Number(import.meta.env.VITE_EXPECTED_CHAIN_ID ?? 31337)
  const expectedChainId = Number.isFinite(expectedChainIdRaw) ? expectedChainIdRaw : 31337

  log.info('App shell rendered', { connected, chainId })

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">

      {/* ── Top nav bar ── */}
      <header className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">

          {/* Brand */}
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight">🗳 VotingSystem</span>
            <span className="text-xs text-zinc-500 font-mono">
              {import.meta.env.VITE_NETWORK ?? 'local'}
            </span>
          </div>

          {/* Nav links */}
          <nav className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `${NAV_LINK_BASE} ${isActive ? NAV_LINK_ACTIVE : NAV_LINK_INACTIVE}`
              }
            >
              Elections
            </NavLink>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `${NAV_LINK_BASE} ${isActive ? NAV_LINK_ACTIVE : NAV_LINK_INACTIVE}`
              }
            >
              Admin
            </NavLink>
          </nav>

          {/* Wallet section */}
          <div className="flex items-center gap-3">
            {connected ? (
              <>
                <div className="hidden sm:flex items-center gap-2 text-xs">
                  <span
                    title={account}
                    className="font-mono text-emerald-400 cursor-default"
                  >
                    {truncate(account)}
                  </span>
                  <span className="text-zinc-600">·</span>
                  <span className="font-mono text-sky-400">{chainId}</span>
                </div>
                <button
                  onClick={disconnect}
                  className="rounded-md border border-zinc-700 px-3 py-1 text-xs text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-200"
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                onClick={connect}
                disabled={isConnecting}
                className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
              >
                {isConnecting ? 'Connecting…' : 'Connect Wallet'}
              </button>
            )}
          </div>
        </div>

        {/* Wallet error banner */}
        {error && (
          <div className="border-t border-red-800 bg-red-900/30 px-4 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        {connected && (
          <NetworkMismatchWarning
            currentChainId={chainId}
            expectedChainId={expectedChainId}
          />
        )}
      </header>

      {/* ── Page content (child routes) ── */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-zinc-900 py-4 text-center text-xs text-zinc-700">
        Voting System · On-chain · Read-only view
      </footer>
    </div>
  )
}
