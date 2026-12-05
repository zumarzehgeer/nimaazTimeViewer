import { useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { EID_NAMES, MAX_EID_TIMES, cleanEidAnnouncements } from './eid'
import { dayKey } from '../prayer-times/prayers'
import type { EidAnnouncement } from '../types'
import { t } from '../i18n'
import { formatDay, twelveHour } from '../shared/format'
import { DAY_KEY } from '../shared/clock'
import { newId } from '../shared/id'
import { useEntry } from '../settings/entries'

interface EidScheduleProps {
  announcements: EidAnnouncement[]
  onChange: (announcements: EidAnnouncement[]) => void
  /** Today on the mosque's clock. */
  today: Date
  inputCls: string
  rowBg: string
  mutedText: string
  subLabelCls: string
}

function addDays(key: string, days: number) {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + days))
}

/** Settings → Notices: Eid prayer times, shown on the display in the days before Eid. */
export function EidSchedule({ announcements, onChange, today, inputCls, rowBg, mutedText, subLabelCls }: EidScheduleProps) {
  const todayKey = dayKey(today)
  const form = useEntry('eid', { name: EID_NAMES[0] as string, date: '', times: ['', ''], showDays: '7', note: '' },
    (v) => (v.date || v.times.some(Boolean) || v.note.trim() ? t('Eid announcement') : null))
  const { name, date, times, showDays, note } = form.value
  const [error, setError] = useState<string | null>(null)

  const add = () => {
    if (!name.trim()) { setError(t('Enter a name, for example Eid al-Fitr.')); return }
    if (!DAY_KEY.test(date)) { setError(t('Choose the date of Eid.')); return }
    const filled = times.filter(Boolean)
    if (filled.length === 0) { setError(t('Enter at least one jamaat time.')); return }
    const days = Number(showDays)
    if (!(Number.isInteger(days) && days >= 0 && days <= 30)) { setError(t('Show it from 0 to 30 days before.')); return }
    const announcement: EidAnnouncement = {
      id: newId(),
      name: name.trim(), date, times: filled, showFrom: addDays(date, -days), ...(note.trim() ? { note: note.trim() } : {}),
    }
    onChange(cleanEidAnnouncements([...announcements.filter((a) => !(a.name === announcement.name && a.date === date)), announcement]))
    setError(null)
    form.set({ date: '', times: ['', ''], note: '' })
  }

  return (
    <>
      <p className={`text-xs -mt-1 mb-3 ${mutedText}`}>
        {t('Announce the Eid prayer with one or more jamaat times. The display shows it from the day you choose until the end of Eid day.')}
      </p>

      {announcements.length > 0 && (
        <ul className="flex flex-col gap-2 mb-4" aria-label={t('Eid announcements')}>
          {announcements.map((eid) => (
            <li key={eid.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 border text-xs ${rowBg} ${eid.date < todayKey ? 'opacity-50' : ''}`}>
              <span className="flex-1">
                <span className="font-semibold text-[#11999e]">{t(eid.name)}</span> {formatDay(eid.date)}
                <span className="block">{eid.times.map(twelveHour).join(' · ')}</span>
                <span className={mutedText}>{eid.date < todayKey ? t('Past') : t('Shown from {date}', { date: formatDay(eid.showFrom) })}</span>
              </span>
              <button
                type="button"
                onClick={() => onChange(announcements.filter((a) => a.id !== eid.id))}
                aria-label={t('Remove {name} on {date}', { name: t(eid.name), date: formatDay(eid.date) })}
                className={`p-1 rounded ${mutedText} hover:text-red-500`}
              >
                <IconX size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col">
          <span className={subLabelCls}>{t('Eid')}</span>
          <input list="eid-names" value={name} onChange={(e) => form.set({ name: e.target.value })} className={inputCls} aria-label={t('Eid name')} />
          <datalist id="eid-names">{EID_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
        </label>
        <label className="flex flex-col">
          <span className={subLabelCls}>{t('Date')}</span>
          <input type="date" value={date} min={todayKey} onChange={(e) => form.set({ date: e.target.value })} className={inputCls} aria-label={t('Eid date')} />
        </label>
        {times.map((time, i) => (
          <label key={i} className="flex flex-col">
            <span className={subLabelCls}>{t('Jamaat {number}', { number: i + 1 })}</span>
            <input
              type="time"
              value={time}
              onChange={(e) => form.set({ times: times.map((old, j) => (j === i ? e.target.value : old)) })}
              className={inputCls}
              aria-label={t('Jamaat {number} time', { number: i + 1 })}
            />
          </label>
        ))}
        <label className="flex flex-col">
          <span className={subLabelCls}>{t('Show days before')}</span>
          <input type="number" min={0} max={30} value={showDays} onChange={(e) => form.set({ showDays: e.target.value })} className={inputCls} aria-label={t('Days before Eid to show it')} />
        </label>
        <label className="flex flex-col">
          <span className={subLabelCls}>{t('Note (optional)')}</span>
          <input type="text" value={note} maxLength={120} onChange={(e) => form.set({ note: e.target.value })} placeholder={t('e.g. In the main hall')} className={inputCls} aria-label={t('Eid note')} />
        </label>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {times.length < MAX_EID_TIMES && (
          <button type="button" onClick={() => form.set({ times: [...times, ''] })} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${rowBg}`}>
            {t('Add another jamaat')}
          </button>
        )}
        <button
          type="button"
          onClick={add}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10"
        >
          {t('Add Eid announcement')}
        </button>
      </div>
    </>
  )
}
