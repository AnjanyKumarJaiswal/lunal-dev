/** One line per event on stderr: time, level, message, then any details as JSON. */
const write = (level: 'info' | 'warn' | 'error', message: string, details?: Record<string, unknown>) => {
  const extra = details && Object.keys(details).length ? ` ${JSON.stringify(details)}` : ''
  process.stderr.write(`${new Date().toISOString()} ${level} ${message}${extra}\n`)
}

export const log = {
  info: (message: string, details?: Record<string, unknown>) => write('info', message, details),
  warn: (message: string, details?: Record<string, unknown>) => write('warn', message, details),
  error: (message: string, details?: Record<string, unknown>) => write('error', message, details),
}
