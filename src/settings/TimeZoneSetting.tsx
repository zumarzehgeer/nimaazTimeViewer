import { useMemo, useState } from 'react'
import { deviceTimeZone } from '../prayer-times/calculate'
import { timeZoneNames } from '../prayer-times/time'
import { zoneFor } from '../prayer-times/zoneFor'
import type { ZoneLookup } from './useLocationChoice'
import type { LocationState } from '../types'
import { t } from '../i18n'

const LOOKUP_FAILED = t('The time zone could not be looked up. Check the connection, or choose it from the list.')

interface TimeZoneSettingProps {
  /** The look-up that follows choosing a location. */
  lookup: ZoneLookup
  value: string | null
  location: LocationState | null
  onChange: (timeZone: string | null) => void
  inputCls: string
  subLabelCls: string
  mutedText: string
}

/** The mosque's time zone: this screen's own, chosen from the list, or looked up from the location. */
export function TimeZoneSetting({ lookup, value, location, onChange, inputCls, subLabelCls, mutedText }: TimeZoneSettingProps) {
  const device = deviceTimeZone()
  const names = useMemo(() => {
    const list = timeZoneNames()
    return value && !list.includes(value) ? [value, ...list] : list
  }, [value])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const note = lookup === 'finding' ? t('Looking up…') : lookup === 'failed' ? LOOKUP_FAILED : message

  const detect = async () => {
    if (!location) return
    setBusy(true)
    setMessage(null)
    try {
      const found = await zoneFor(location)
      if (found) onChange(found)
      setMessage(found ? t('Set to {zone}, the time zone of {place}.', { zone: found, place: location.label }) : LOOKUP_FAILED)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <label htmlFor="settings-time-zone" className={subLabelCls}>{t('Mosque time zone')}</label>
      <select
        id="settings-time-zone"
        value={value ?? ''}
        onChange={(e) => { onChange(e.target.value || null); setMessage(null) }}
        className={`${inputCls} cursor-pointer`}
      >
        <option value="">{t("This screen's time zone ({zone})", { zone: device })}</option>
        {names.map((name) => <option key={name} value={name}>{name.replace(/_/g, ' ')}</option>)}
      </select>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={detect}
          disabled={!location || busy}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10 disabled:opacity-50"
        >
          {busy ? t('Looking up…') : t('Use the location’s time zone')}
        </button>
      </div>
      {note && <p role="status" className={`mt-1.5 text-xs ${mutedText}`}>{note}</p>}
      <p className={`mt-1.5 text-xs ${mutedText}`}>
        {value && value !== device
          ? t('This screen is set to {zone}. The clock, times and countdown will follow {mosque} instead.', { zone: device, mosque: value })
          : t('Filled in when you choose the location. Change it here if it is wrong.')}
      </p>
    </>
  )
}
