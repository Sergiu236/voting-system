import { Component, type ErrorInfo, type ReactNode } from 'react'
import logger from '@/logger'

const log = logger.withContext('ErrorBoundary')

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unexpected UI error',
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    log.error('Uncaught React error', {
      error,
      componentStack: errorInfo.componentStack,
    })
  }

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4">
        <div className="w-full max-w-xl rounded-xl border border-red-800 bg-red-950/30 p-6 space-y-3">
          <h1 className="text-lg font-semibold text-red-300">Something went wrong</h1>
          <p className="text-sm text-red-200 break-all">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600 transition"
          >
            Reload App
          </button>
        </div>
      </div>
    )
  }
}
