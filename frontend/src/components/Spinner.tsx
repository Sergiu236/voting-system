// ── Spinner ────────────────────────────────────────────────────────────────────
// Reusable loading spinner. No logic, pure presentational.

interface SpinnerProps {
  /** Optional extra Tailwind classes */
  className?: string
  /** Optional accessible label */
  label?: string
}

export default function Spinner({ className = '', label = 'Loading…' }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`flex items-center justify-center gap-2 text-zinc-400 text-sm ${className}`}
    >
      <span
        className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-zinc-600 border-t-sky-400"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  )
}
