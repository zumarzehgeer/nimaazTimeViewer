import { readFileSync } from 'node:fs'

/** The headers in public/_headers, which Cloudflare applies to every page and file. */
export function securityHeaders(file = 'public/_headers'): Record<string, string> {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => /^\s+\S/.test(line))
  return Object.fromEntries(lines.map((line) => {
    const at = line.indexOf(':')
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()]
  }))
}

/** The same headers for `vite preview`, so browser tests run under them; they may also reach local emulators. */
export function previewHeaders() {
  const headers = securityHeaders()
  headers['Content-Security-Policy'] = headers['Content-Security-Policy']
    .replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:8080 http://127.0.0.1:9099")
  return headers
}
