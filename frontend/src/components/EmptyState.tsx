// ── EmptyState ─────────────────────────────────────────────────────────────────
// Reusable empty-state placeholder. No logic, pure presentational.

interface EmptyStateProps {
  title?: string
  description?: string
  className?: string
}

export default function EmptyState({
  title = 'Nothing here yet',
  description,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-900/50 py-10 text-center ${className}`}
    >
      <p className="text-zinc-400 font-medium">{title}</p>
      {description && (
        <p className="text-xs text-zinc-600">{description}</p>
      )}
    </div>
  )
}
