import { useEffect, useRef, useState } from 'react'
import { IconCurrentLocation, IconLoader2, IconSearch } from '@tabler/icons-react'
import { placeLabel, reverseGeocode, searchPlaces } from './geocoding'
import type { LocationState, NominatimResult } from '../types'
import { t } from '../i18n'
import { tRich } from '../i18n/rich'

interface LocationPickerProps {
  value: LocationState | null
  onChange: (location: LocationState) => void
}

/** Choosing the mosque's location: search on request, or use the device's position. */
export function LocationPicker({ value, onChange }: LocationPickerProps) {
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
          className="field min-w-0 flex-1 py-2.5"
        />
        <button type="button" onClick={search} disabled={busy !== null} aria-label={t('Search')} title={t('Search')} className="btn-icon px-3">
          {busy === 'search' ? <IconLoader2 size={18} className="animate-spin" /> : <IconSearch size={18} />}
        </button>
        <button type="button" onClick={detect} disabled={busy !== null} aria-label={t('Use my location')} title={t('Use my location')} className="btn-icon px-3">
          {busy === 'detect' ? <IconLoader2 size={18} className="animate-spin" /> : <IconCurrentLocation size={18} />}
        </button>
      </div>

      {results && results.length > 0 && (
        <ul className="card absolute z-20 mt-1 w-full max-h-64 overflow-y-auto border-line-strong shadow-lg">
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" onClick={() => choose(r)}
                className="w-full truncate px-3 py-2 text-left text-sm text-ink hover:bg-tint">
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && <p role="status" className="mt-1.5 text-xs text-warn-ink">{message}</p>}
      {value && (
        <p className="mt-1.5 text-xs text-accent-ink">
          {t('Selected: {place}', { place: value.label })} <span dir="ltr">({value.lat.toFixed(4)}, {value.lng.toFixed(4)})</span>
        </p>
      )}
      <p className="mt-1 text-[11px] text-muted">
        {tRich('Search by Nominatim. Map data © {osm}.', { osm: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a> })}
      </p>
    </div>
  )
}
