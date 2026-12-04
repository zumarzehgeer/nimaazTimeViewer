// Cloudflare Workers counterpart of api/hadith.js, api/time.js and api/errors.js. Static assets are served from dist/;
// wrangler.jsonc sends only /api/* requests here.
const UPSTREAM = 'https://hadithapi.com/public/api/hadiths'

const MAX_REPORT_BYTES = 4096

/** Writes an anonymous error report from the app to the Worker log (see src/lib/errorReport.ts). */
async function logError(request) {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } })
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_REPORT_BYTES) return new Response(null, { status: 400 })
  const text = await request.text()
  let report = null
  try { if (text.length <= MAX_REPORT_BYTES) report = JSON.parse(text) } catch { /* refused below */ }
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
      const upstream = await fetch(UPSTREAM + url.search, {
        headers: { Accept: 'application/json', Referer: 'https://hadithapi.com/' },
      })
      return new Response(upstream.body, {
        status: upstream.status,
        headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' },
      })
    } catch {
      // The query string carries the caller's API key, so neither it nor the error is logged or echoed.
      return Response.json({ error: 'Upstream request failed' }, { status: 502 })
    }
  },
}
