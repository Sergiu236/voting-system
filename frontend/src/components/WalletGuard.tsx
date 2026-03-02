import type { ReactNode } from 'react'

interface WalletGuardProps {
  isConnected: boolean
  children: ReactNode
  message?: string
  className?: string
}

export default function WalletGuard({
  isConnected,
  children,
  message = 'Connect your wallet to continue.',
  className = '',
}: WalletGuardProps) {
  if (!isConnected) {
    return (
      <div className={`rounded-xl border border-yellow-700 bg-yellow-900/20 px-5 py-4 text-sm text-yellow-300 ${className}`}>
        ⚠ {message}
      </div>
    )
  }

  return <>{children}</>
}
