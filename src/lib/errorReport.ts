// Anonymous error reports to this app's own server, so a failing screen can be noticed.
export const MAX_REPORTS = 10
const MAX_MESSAGE = 300
const MAX_STACK = 1500

/** Removes what could identify a person or an account from error text. */
export function scrub(text: string) {
  return text
    .replace(/(https?:\/\/[^\s?#)'"]+)[?#][^\s)'"]*?(?=(?::\d+:\d+)?(?:[\s)'"]|$))/g, '$1')
    .replace(/[^\s/@'"<>()]+@[^\s/@'"<>()]+\.[a-z]{2,}/gi, '[email]')
    .replace(/\b(api[_-]?key|key|token|password)=[^&\s'"]+/gi, '$1=[removed]')
    .replace(/\busers\/[^/\s'"]+/g, 'users/[id]')
}

export interface ErrorReport {
  message: string
  stack: string
  path: string
}

export function buildReport(error: unknown, path: string): ErrorReport {
  const err = error as { message?: unknown; stack?: unknown; name?: unknown } | null | undefined
  const message = typeof err?.message === 'string' ? `${typeof err.name === 'string' ? err.name : 'Error'}: ${err.message}` : String(error)
  return {
    message: scrub(message).slice(0, MAX_MESSAGE),
    stack: typeof err?.stack === 'string' ? scrub(err.stack).slice(0, MAX_STACK) : '',
    path,
  }
}

/** Sends each different error once, and only a few per page load. */
export function createReporter(send: (report: ErrorReport) => void, path: () => string) {
  const sent = new Set<string>()
  return (error: unknown) => {
    const report = buildReport(error, path())
    if (sent.size >= MAX_REPORTS || sent.has(report.message)) return
    sent.add(report.message)
    send(report)
  }
}
