// Cloudflare Workers counterpart of api/hadith.js. Static assets are served from dist/;
// wrangler.jsonc sends only /api/* requests here.
const UPSTREAM = 'https://hadithapi.com/public/api/hadiths'

export default {
  async fetch(request) {
    const url = new URL(request.url)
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
