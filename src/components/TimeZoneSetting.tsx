import { useMemo, useState } from 'react'
import { deviceTimeZone } from '../lib/calculate'
import { isValidTimeZone, timeZoneNames } from '../lib/time'
import { fetchTimeZone } from '../services/aladhan'
import type { LocationState } from '../types'

interface TimeZoneSettingProps {
  value: string | null
  location: LocationState | null
  onChange: (timeZone: string | null) => void
  inputCls: string
  subLabelCls: string
  mutedText: string
}

/** The mosque's time zone: this screen's own, chosen from the list, or looked up from the location. */
export function TimeZoneSetting({ value, location, onChange, inputCls, subLabelCls, mutedText }: TimeZoneSettingProps) {
  const device = deviceTimeZone()
  const names = useMemo(() => {
    const list = timeZoneNames()
    return value && !list.includes(value) ? [value, ...list] : list
  }, [value])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const detect = async () => {
    if (!location) return
    setBusy(true)
    setMessage(null)
    try {
      const found = await fetchTimeZone(location.lat, location.lng)
      if (!isValidTimeZone(found)) throw new Error('unknown time zone')
      onChange(found)
      setMessage(`Set to ${found}, the time zone of ${location.label}.`)
    } catch {
      setMessage('The time zone could not be looked up. Check the connection, or choose it from the list.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <label htmlFor="settings-time-zone" className={subLabelCls}>Mosque time zone</label>
      <select
        id="settings-time-zone"
        value={value ?? ''}
        onChange={(e) => { onChange(e.target.value || null); setMessage(null) }}
        className={`${inputCls} cursor-pointer`}
      >
        <option value="">This screen's time zone ({device})</option>
        {names.map((name) => <option key={name} value={name}>{name.replace(/_/g, ' ')}</option>)}
      </select>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={detect}
          disabled={!location || busy}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10 disabled:opacity-50"
        >
          {busy ? 'Looking up…' : 'Use the location’s time zone'}
        </button>
      </div>
      {message && <p role="status" className={`mt-1.5 text-xs ${mutedText}`}>{message}</p>}
      <p className={`mt-1.5 text-xs ${mutedText}`}>
        {value && value !== device
          ? `This screen is set to ${device}. The clock, times and countdown will follow ${value} instead.`
          : 'Set this when the screen, or the person setting it up, may be in another time zone.'}
      </p>
    </>
  )
}
