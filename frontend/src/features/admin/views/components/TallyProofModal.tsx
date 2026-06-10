
import type { TallyProofResponse } from '../../services/admin.service'
import type { TxState } from '@/types/tx.types'
import TxBanner from '@/components/TxBanner'

interface TallyProofModalProps {
  data: TallyProofResponse
  finalizeTx: TxState
  onConfirm: () => void
  onClose: () => void
  onReset: () => void
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">{label}</p>
      <p className="break-all rounded bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-200 select-all">
        {value}
      </p>
    </div>
  )
}

export default function TallyProofModal({
  data,
  finalizeTx,
  onConfirm,
  onClose,
  onReset,
}: TallyProofModalProps) {
  const { proof, publicInputs, inputs } = data
  const isFinalized = finalizeTx.isSuccess

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-zinc-700 bg-zinc-900 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Review &amp; Confirm Finalization</h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Inspect the computed proof before submitting on-chain. This data cannot be changed
              manually.
            </p>
          </div>
          {!finalizeTx.isPending && (
            <button
              onClick={onClose}
              className="ml-4 rounded-md border border-zinc-600 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 shrink-0"
            >
              {isFinalized ? 'Close' : 'Cancel'}
            </button>
          )}
        </div>


        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-white border-b border-zinc-700 pb-1">
            Tally Inputs
          </h4>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
              Election ID
            </p>
            <p className="rounded bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-200">
              {inputs.electionId}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
              Candidate IDs &amp; Vote Totals
            </p>
            <div className="rounded bg-zinc-950 px-3 py-2 divide-y divide-zinc-800">
              {inputs.candidateIds.map((id: number, idx: number) => (
                <div key={id} className="flex items-center justify-between py-1.5">
                  <span className="text-xs font-mono text-zinc-400">Candidate #{id}</span>
                  <span className="text-xs font-semibold text-white">
                    {inputs.votes[idx].toLocaleString()} vote{inputs.votes[idx] !== 1 ? 's' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>


        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-white border-b border-zinc-700 pb-1">
            Computed Proof Data
          </h4>
          <DataRow label="Proof" value={proof} />
          <DataRow label="Public Inputs" value={publicInputs} />
        </section>

        {!isFinalized && (
          <button
            onClick={onConfirm}
            disabled={finalizeTx.isPending}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {finalizeTx.isPending ? 'Finalizing…' : 'Confirm Finalization'}
          </button>
        )}

        <TxBanner txState={finalizeTx} onReset={onReset} />
      </div>
    </div>
  )
}
