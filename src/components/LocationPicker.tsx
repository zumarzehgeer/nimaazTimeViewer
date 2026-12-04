import { useEffect, useRef, useState } from 'react'
import { IconCurrentLocation, IconLoader2, IconSearch } from '@tabler/icons-react'
import { placeLabel, reverseGeocode, searchPlaces } from '../services/geocoding'
import type { LocationState, NominatimResult } from '../types'
import { t } from '../i18n'
import { tRich } from '../i18n/rich'

interface LocationPickerProps {
  value: LocationState | null
  onChange: (location: LocationState) => void
  tone?: 'light' | 'dark'
}

/** Choosing the mosque's location: search on request, or use the device's position. */
export function LocationPicker({ value, onChange, tone = 'light' }: LocationPickerProps) {
  const [query, setQuery] = useState(value?.label ?? '')
  const [results, setResults] = useState<NominatimResult[] | null>(null)
  const [busy, setBusy] = useState<'search' | 'detect' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const latestRequest = useRef(0) // responses to older requests are ignored
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!container.current?.contains(e.target as Node)) setResults(null) }
    document.addEventListener('mousedown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      latestRequest.current++ // eslint-disable-line react-hooks/exhaustive-deps
    }
  }, [])

  const search = async () => {
    const text = query.trim()
    if (text.length < 2) { setMessage(t('Type at least two letters, then search.')); return }
    const id = ++latestRequest.current
    setBusy('search')
    setMessage(null)
    try {
      const found = await searchPlaces(text)
      if (id !== latestRequest.current) return
      setResults(found)
      if (found.length === 0) setMessage(t('No places found. Try another spelling.'))
    } catch {
      if (id === latestRequest.current) setMessage(t('Search failed. Check the connection and try again.'))
    } finally {
      if (id === latestRequest.current) setBusy(null)
    }
  }

  const choose = (result: NominatimResult) => {
    latestRequest.current++
    const label = placeLabel(result)
    setQuery(label)
    setResults(null)
    setMessage(null)
    setBusy(null)
    onChange({ label, lat: parseFloat(result.lat), lng: parseFloat(result.lon) })
  }

  const detect = () => {
    if (!navigator.geolocation) { setMessage(t('This device cannot share its location. Search instead.')); return }
    const id = ++latestRequest.current
    setBusy('detect')
    setMessage(null)
    setResults(null)
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const { latitude: lat, longitude: lng } = coords
      let label = t('My location')
      try { label = await reverseGeocode(lat, lng) } catch { /* keep the generic label */ }
      if (id !== latestRequest.current) return
      setQuery(label)
      setBusy(null)
      onChange({ label, lat, lng })
    }, () => {
      if (id !== latestRequest.current) return
      setBusy(null)
      setMessage(t('Location access was denied or is unavailable. Search instead.'))
    }, { timeout: 15000 })
  }

  const dark = tone === 'dark'
  const field = dark
    ? 'border-[#11999e]/25 bg-[#0d1e20]/80 text-[#f0ebe0] placeholder-[#7ba8ac]'
    : 'border-gray-200 bg-white text-gray-800 placeholder-gray-400'
  const button = `px-3 rounded-lg border transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 ${
    dark ? 'border-[#11999e]/25 bg-[#0d1e20]/80 text-[#11999e] hover:bg-[#11999e]/10' : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'}`
  const muted = dark ? 'text-[#7ba8ac]' : 'text-gray-500'

  return (
    <div ref={container} className="relative w-full text-left">
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setMessage(null) }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search() } }}
          placeholder={t('Search city...')}
          aria-label={t('City or town')}
          className={`min-w-0 flex-1 px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 ${field}`}
        />
        <button type="button" onClick={search} disabled={busy !== null} aria-label={t('Search')} title={t('Search')} className={button}>
          {busy === 'search' ? <IconLoader2 size={18} className="animate-spin" /> : <IconSearch size={18} />}
        </button>
        <button type="button" onClick={detect} disabled={busy !== null} aria-label={t('Use my location')} title={t('Use my location')} className={button}>
          {busy === 'detect' ? <IconLoader2 size={18} className="animate-spin" /> : <IconCurrentLocation size={18} />}
        </button>
      </div>

      {results && results.length > 0 && (
        <ul className={`absolute z-20 mt-1 w-full max-h-64 overflow-y-auto rounded-lg border shadow-lg ${dark ? 'bg-[#0d1e20] border-[#11999e]/25' : 'bg-white border-gray-200'}`}>
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" onClick={() => choose(r)}
                className={`w-full truncate px-3 py-2 text-left text-sm ${dark ? 'text-[#f0ebe0] hover:bg-[#11999e]/15' : 'text-gray-700 hover:bg-gray-50'}`}>
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && <p role="status" className={`mt-1.5 text-xs ${dark ? 'text-amber-300' : 'text-amber-700'}`}>{message}</p>}
      {value && (
        <p className="mt-1.5 text-xs text-[#11999e]">
          {t('Selected: {place}', { place: value.label })} <span dir="ltr">({value.lat.toFixed(4)}, {value.lng.toFixed(4)})</span>
        </p>
      )}
      <p className={`mt-1 text-[11px] ${muted}`}>
        {tRich('Search by Nominatim. Map data © {osm}.', { osm: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a> })}
      </p>
    </div>
  )
}
