import { SAFE_HEADERS, UPSTREAM, upstreamQuery } from '../worker/hadith.js'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

export default async function handler(req, res) {
  const send = (status, body) => {
    res.statusCode = status
    for (const [name, value] of Object.entries(SAFE_HEADERS)) res.setHeader(name, value)
    res.end(body)
  }
  if (req.method !== 'GET') return send(405, JSON.stringify({ error: 'Method not allowed' }))
  const at = req.url.indexOf('?')
  try {
    const upstream = await fetch(UPSTREAM + upstreamQuery(at >= 0 ? req.url.slice(at) : ''), {
      headers: {
        'User-Agent': UA,
        'Accept': 'application/json, */*;q=0.5',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://hadithapi.com/',
      },
    })
    send(upstream.status, await upstream.text())
  } catch {
    // The query string carries the caller's API key, so neither it nor the error is logged or echoed.
    send(502, JSON.stringify({ error: 'Upstream request failed' }))
  }
}
