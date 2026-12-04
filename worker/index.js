// Cloudflare Workers counterpart of api/hadith.js, api/time.js and api/errors.js. Static assets are served from dist/;
// wrangler.jsonc sends only /api/* requests here.
import { SAFE_HEADERS, UPSTREAM, upstreamQuery } from './hadith.js'

const MAX_REPORT_BYTES = 4096

/** The request body as text, or null once it passes the limit, whatever length it claimed. */
async function readLimited(request, limit) {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return new Blob(chunks).text()
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
}

/** Writes an anonymous error report from the app to the Worker log (see src/shared/errorReport.ts). */
async function logError(request) {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } })
  }
  const text = await readLimited(request, MAX_REPORT_BYTES)
  let report = null
  try { if (text !== null) report = JSON.parse(text) } catch { /* refused below */ }
  if (typeof report?.message !== 'string') return new Response(null, { status: 400 })
  const { message, stack = '', path = '' } = report
  console.error('[app-error]', JSON.stringify({ message, stack: String(stack), path: String(path) }))
  return new Response(null, { status: 204 })
}

export default {
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/api/time') {
      // The server's clock, so the display can warn when a screen's clock is wrong.
      return Response.json({ now: Date.now() }, { headers: { 'Cache-Control': 'no-store' } })
    }
    if (url.pathname === '/api/errors') return logError(request)
    if (url.pathname !== '/api/hadith') {
      return Response.json({ error: 'Not found' }, { status: 404 })
    }
    if (request.method !== 'GET') {
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'GET' } })
    }

    try {
      const upstream = await fetch(UPSTREAM + upstreamQuery(url.search), {
        headers: { Accept: 'application/json', Referer: 'https://hadithapi.com/' },
      })
      return new Response(upstream.body, { status: upstream.status, headers: SAFE_HEADERS })
    } catch {
      // The query string carries the caller's API key, so neither it nor the error is logged or echoed.
      return Response.json({ error: 'Upstream request failed' }, { status: 502 })
    }
  },
}
