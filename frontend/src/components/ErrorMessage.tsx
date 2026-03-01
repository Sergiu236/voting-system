// ── ErrorMessage ───────────────────────────────────────────────────────────────
// Reusable styled error message block. No logic, pure presentational.

interface ErrorMessageProps {
  message: string
  className?: string
}

export default function ErrorMessage({ message, className = '' }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className={`rounded-lg border border-red-700 bg-red-900/40 px-4 py-3 text-sm text-red-300 break-all ${className}`}
    >
      <span className="mr-2 font-semibold text-red-400">Error:</span>
      {message}
    </div>
  )
}
