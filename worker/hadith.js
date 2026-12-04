// What the hadith proxy passes on, shared by worker/index.js and api/hadith.js.
export const UPSTREAM = 'https://hadithapi.com/public/api/hadiths'
const PARAMETERS = ['apiKey', 'book', 'hadithNumber', 'paginate']

/** Only the parameters the app sends. */
export function upstreamQuery(search) {
  const wanted = [...new URLSearchParams(search)].filter(([name]) => PARAMETERS.includes(name))
  const query = new URLSearchParams(wanted).toString()
  return query ? `?${query}` : ''
}

/** The reply is always served as data: nothing from the provider can run as a page of this site. */
export const SAFE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Cache-Control': 'no-store',
}
