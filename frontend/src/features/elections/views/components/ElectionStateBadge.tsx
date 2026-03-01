// ── ElectionStateBadge ─────────────────────────────────────────────────────────
// Small pill badge that renders the election state with matching colour.
// Pure presentational — receives the string label from the ViewModel.

import type { ElectionState } from '../../models/election.types'

interface ElectionStateBadgeProps {
  state: ElectionState
}

const STATE_STYLES: Record<ElectionState, string> = {
  Created:   'bg-zinc-700 text-zinc-300',
  Active:    'bg-emerald-800/60 text-emerald-300 border border-emerald-600',
  Finalized: 'bg-sky-900/60 text-sky-300 border border-sky-600',
  Unknown:   'bg-red-900/40 text-red-400 border border-red-700',
}

export default function ElectionStateBadge({ state }: ElectionStateBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATE_STYLES[state]}`}
    >
      {state}
    </span>
  )
}
