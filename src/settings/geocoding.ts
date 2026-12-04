import type { NominatimResult } from '../types/index.ts'
import { t } from '../i18n/index.ts'

// Nominatim's public server allows at most one request per second, requires caching,
// and forbids search-as-you-type: https://operations.osmfoundation.org/policies/nominatim/
const NOMINATIM = 'https://nominatim.openstreetmap.org'
const MIN_INTERVAL_MS = 1000

const searches = new Map<string, Promise<NominatimResult[]>>()
const reverses = new Map<string, Promise<string>>()
let queue: Promise<unknown> = Promise.resolve()
let lastRequestAt = 0

function scheduled<T>(request: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now()
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
    lastRequestAt = Date.now()
    return request()
  })
  queue = run.catch(() => undefined)
  return run
}

function cached<T>(cache: Map<string, Promise<T>>, key: string, request: () => Promise<T>): Promise<T> {
  let result = cache.get(key)
  if (!result) {
    result = scheduled(request)
    cache.set(key, result)
    result.catch(() => cache.delete(key)) // failures may be retried
  }
  return result
}

async function getJson(url: string) {
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error(`Geocoding failed with status ${res.status}`)
  return res.json()
}

export function searchPlaces(query: string): Promise<NominatimResult[]> {
  const text = query.trim().replace(/\s+/g, ' ')
  return cached(searches, text.toLowerCase(), () =>
    getJson(`${NOMINATIM}/search?q=${encodeURIComponent(text)}&format=json&limit=5&addressdetails=1`))
}

export function reverseGeocode(lat: number, lng: number): Promise<string> {
  return cached(reverses, `${lat.toFixed(4)},${lng.toFixed(4)}`, async () => {
    const data = await getJson(`${NOMINATIM}/reverse?lat=${lat}&lon=${lng}&format=json`)
    const city = data.address?.city ?? data.address?.town ?? data.address?.village ?? data.address?.county ?? t('Unknown location')
    const country = data.address?.country ?? ''
    return country ? `${city}, ${country}` : city
  })
}

/** A short label: the place name and its country. */
export function placeLabel(result: NominatimResult): string {
  const parts = result.display_name.split(', ')
  return parts.length >= 2 ? `${parts[0]}, ${parts[parts.length - 1]}` : result.display_name
}
