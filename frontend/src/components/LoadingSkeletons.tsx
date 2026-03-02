interface SkeletonBlockProps {
  className?: string
}

function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return <div className={`animate-pulse rounded bg-zinc-800/80 ${className}`} />
}

export function ElectionLookupSkeleton() {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
      <SkeletonBlock className="h-4 w-28" />
      <SkeletonBlock className="h-7 w-full" />
      <SkeletonBlock className="h-9 w-28" />
    </div>
  )
}

export function CandidateCardSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-800 p-5 space-y-3">
      <SkeletonBlock className="h-4 w-20" />
      <SkeletonBlock className="h-4 w-32" />
      <SkeletonBlock className="h-4 w-24" />
      <SkeletonBlock className="h-9 w-full mt-3" />
    </div>
  )
}

export function ElectionDetailsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-700 bg-zinc-800 p-5 space-y-3">
        <SkeletonBlock className="h-4 w-24" />
        <SkeletonBlock className="h-8 w-40" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CandidateCardSkeleton />
        <CandidateCardSkeleton />
        <CandidateCardSkeleton />
      </div>
    </div>
  )
}
