type LogLevel = 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'

interface LogEntry {
  timestamp: string
  level: LogLevel
  context: string
  message: string
  data?: unknown
}

const IS_PRODUCTION = import.meta.env.PROD

const LEVEL_STYLES: Record<LogLevel, string> = {
  INFO: 'color: #60a5fa; font-weight: bold;',
  SUCCESS: 'color: #34d399; font-weight: bold;',
  WARN: 'color: #fbbf24; font-weight: bold;',
  ERROR: 'color: #f87171; font-weight: bold;',
}

const CONTEXT_STYLE = 'color: #a78bfa; font-style: italic;'
const TIMESTAMP_STYLE = 'color: #9ca3af;'
const RESET_STYLE = 'color: inherit; font-weight: normal;'

function normalizeLogData(data: unknown): unknown {
  if (data instanceof Error) {
    return {
      name: data.name,
      message: data.message,
      stack: data.stack,
    }
  }

  return data
}

function buildEntry(level: LogLevel, context: string, message: string, data?: unknown): LogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    context,
    message,
    ...(data !== undefined && { data: normalizeLogData(data) }),
  }
}

function emit(entry: LogEntry): void {
  if (IS_PRODUCTION) return

  const prefix = `%c${entry.timestamp}%c [%c${entry.level}%c] %c(${entry.context})%c`
  const styles = [
    TIMESTAMP_STYLE,
    RESET_STYLE,
    LEVEL_STYLES[entry.level],
    RESET_STYLE,
    CONTEXT_STYLE,
    RESET_STYLE,
  ]

  const consoleFn =
    entry.level === 'ERROR'
      ? console.error
      : entry.level === 'WARN'
        ? console.warn
        : console.log

  if (entry.data !== undefined) {
    consoleFn(`${prefix} — ${entry.message}`, ...styles, entry.data)
  } else {
    consoleFn(`${prefix} — ${entry.message}`, ...styles)
  }
}

const logger = {
  info(context: string, message: string, data?: unknown): void {
    emit(buildEntry('INFO', context, message, data))
  },

  success(context: string, message: string, data?: unknown): void {
    emit(buildEntry('SUCCESS', context, message, data))
  },

  warn(context: string, message: string, data?: unknown): void {
    emit(buildEntry('WARN', context, message, data))
  },

  error(context: string, message: string, data?: unknown): void {
    emit(buildEntry('ERROR', context, message, data))
  },

  withContext(context: string) {
    return {
      info: (message: string, data?: unknown) => logger.info(context, message, data),
      success: (message: string, data?: unknown) => logger.success(context, message, data),
      warn: (message: string, data?: unknown) => logger.warn(context, message, data),
      error: (message: string, data?: unknown) => logger.error(context, message, data),
    }
  },
} as const

export type { LogLevel, LogEntry }
export default logger
