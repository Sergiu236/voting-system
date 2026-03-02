interface NetworkMismatchWarningProps {
  currentChainId: number | null
  expectedChainId: number
}

export default function NetworkMismatchWarning({
  currentChainId,
  expectedChainId,
}: NetworkMismatchWarningProps) {
  if (currentChainId === null || currentChainId === expectedChainId) {
    return null
  }

  return (
    <div className="border-t border-yellow-800 bg-yellow-900/30 px-4 py-2 text-xs text-yellow-200">
      Network mismatch: connected to chain <span className="font-mono">{currentChainId}</span>, expected{' '}
      <span className="font-mono">{expectedChainId}</span>. Switch network in wallet.
    </div>
  )
}
