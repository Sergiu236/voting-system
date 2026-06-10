import type { Candidate } from '../../models/candidate.types'

export interface VoterCandidateCardProps {
  candidate: Candidate
  
  isVoted: boolean
  
  isDisabled: boolean
  
  isPending: boolean
  
  onVote: () => void
}

export default function VoterCandidateCard({
  candidate,
  isVoted,
  isDisabled,
  isPending,
  onVote,
}: VoterCandidateCardProps) {
  const clickable = !isDisabled && !isPending

  const containerClass = [
    'relative flex flex-col gap-4 rounded-2xl border p-5 transition-all duration-200 select-none',
    
    isVoted
      ? 'border-emerald-600 bg-gradient-to-br from-emerald-950/70 via-zinc-900 to-zinc-900 shadow-lg shadow-emerald-900/20'
      : isDisabled
        ? 'border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-900/80 opacity-50 cursor-not-allowed'
        : 'border-zinc-700 bg-gradient-to-br from-zinc-800 via-zinc-850 to-zinc-900 shadow-md cursor-pointer hover:-translate-y-1 hover:shadow-2xl hover:shadow-zinc-950/60 hover:border-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
  ]
    .filter(Boolean)
    .join(' ')

  const handleClick = () => {
    if (clickable) onVote()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && clickable) {
      e.preventDefault()
      onVote()
    }
  }

  return (
    <div
      className={containerClass}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : -1}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-disabled={isDisabled}
      aria-label={clickable ? `Vote for ${candidate.names[0] ?? candidate.party}` : undefined}
    >
      {}
      {isVoted && (
        <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
          <span aria-hidden="true">✓</span>
          <span>Your Vote</span>
        </div>
      )}

      {}
      <div className="flex items-start gap-2">
        <span className="rounded-full border border-sky-700/60 bg-sky-900/30 px-3 py-0.5 text-xs font-semibold text-sky-300 truncate max-w-full">
          {candidate.party || 'Independent'}
        </span>
      </div>

      {}
      <div className="flex-1">
        {candidate.names.length > 0 ? (
          <ul className="space-y-1.5">
            {candidate.names.map((name, i) => (
              <li key={i} className="text-sm font-medium text-zinc-100 leading-snug">
                {name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm italic text-zinc-500">No names registered</p>
        )}
      </div>

      {}
      {!isDisabled && (
        <button
          type="button"
          onClick={(e) => {
            
            e.stopPropagation()
            if (!isPending) onVote()
          }}
          disabled={isPending}
          className="mt-auto w-full rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-600 active:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-zinc-900"
        >
          {isPending ? (
            <span className="flex items-center justify-center gap-2">
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-sky-300 border-t-white" />
              Voting…
            </span>
          ) : (
            'Vote'
          )}
        </button>
      )}
    </div>
  )
}
