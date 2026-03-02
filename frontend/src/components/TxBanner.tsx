import type { TxState } from '@/types/tx.types'

interface TxBannerProps {
  txState: TxState
  className?: string
  pendingLabel?: string
  successLabel?: string
  errorPrefix?: string
  onReset?: () => void
  resetLabel?: string
}

export default function TxBanner({
  txState,
  className = '',
  pendingLabel = 'Transaction submitted — waiting for confirmation…',
  successLabel = 'Success',
  errorPrefix,
  onReset,
  resetLabel = 'New action',
}: TxBannerProps) {
  if (!txState.isPending && !txState.isSuccess && !txState.error) return null

  return (
    <div className={className}>
      {txState.isPending && (
        <div className="flex items-center gap-2 rounded-lg border border-violet-700 bg-violet-900/30 px-4 py-3 text-sm text-violet-300">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-white flex-shrink-0" />
          {pendingLabel}
        </div>
      )}

      {txState.isSuccess && txState.txHash && (
        <div className="rounded-lg border border-emerald-700 bg-emerald-900/30 px-4 py-3 text-xs text-emerald-300 break-all">
          ✓ {successLabel} — <span className="font-mono">{txState.txHash}</span>
          {onReset && (
            <button onClick={onReset} className="ml-3 underline hover:text-emerald-200">
              {resetLabel}
            </button>
          )}
        </div>
      )}

      {txState.error && !txState.isPending && !txState.isSuccess && (
        <div className="rounded-lg border border-red-800 bg-red-900/20 px-4 py-3 text-xs text-red-400 break-all">
          {errorPrefix ? `${errorPrefix}: ` : ''}
          {txState.error}
        </div>
      )}
    </div>
  )
}
