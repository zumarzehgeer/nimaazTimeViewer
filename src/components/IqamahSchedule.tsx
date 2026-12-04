import { useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { changesInEffect, dayKey } from '../lib/prayers'
import { MAX_IQAMAH_OFFSET_MINUTES } from '../lib/settings'
import type { IqamahChange, IqamahPrayer } from '../types'

const PRAYERS: [IqamahPrayer, string][] = [['Fajr', 'Fajr'], ['Dhuhr', 'Dhuhr'], ['Jumuah', "Jumu'ah"], ['Asr', 'Asr'], ['Maghrib', 'Maghrib'], ['Isha', 'Isha']]
const label = (prayer: IqamahPrayer) => PRAYERS.find(([key]) => key === prayer)?.[1] ?? prayer

interface IqamahScheduleProps {
  changes: IqamahChange[]
  onChange: (changes: IqamahChange[]) => void
  /** Today on the mosque's clock. */
  today: Date
  inputCls: string
  inlineInput: string
  rowBg: string
  mutedText: string
  subLabelCls: string
}

function formatDay(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function formatValue(change: IqamahChange) {
  if (!change.time) return `${change.offset} min after adhan`
  const [h, m] = change.time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

/** Settings → Prayers: iqamah times that change from a chosen date. */
export function IqamahSchedule({ changes, onChange, today, inputCls, inlineInput, rowBg, mutedText, subLabelCls }: IqamahScheduleProps) {
  const tomorrow = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1))
  const [prayer, setPrayer] = useState<IqamahPrayer>('Fajr')
  const [from, setFrom] = useState(tomorrow)
  const [mode, setMode] = useState<'time' | 'offset'>('time')
  const [time, setTime] = useState('')
  const [offset, setOffset] = useState('15')
  const [error, setError] = useState<string | null>(null)

  const inEffect = new Set(Object.values(changesInEffect(changes, today)).map((c) => c.id))
  const todayKey = dayKey(today)

  const add = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) { setError('Choose the first day of the new time.'); return }
    if (mode === 'time' && !time) { setError('Enter the new iqamah time.'); return }
    const minutes = Number(offset)
    if (mode === 'offset' && !(Number.isInteger(minutes) && minutes >= 0 && minutes <= MAX_IQAMAH_OFFSET_MINUTES)) {
      setError(`Enter whole minutes from 0 to ${MAX_IQAMAH_OFFSET_MINUTES}.`); return
    }
    const change: IqamahChange = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      prayer, from, ...(mode === 'time' ? { time } : { offset: minutes }),
    }
    // One change per prayer and day: a new one replaces the old.
    onChange([...changes.filter((c) => !(c.prayer === prayer && c.from === from)), change].sort((a, b) => a.from.localeCompare(b.from)))
    setError(null)
    setTime('')
  }

  return (
    <>
      <p className={`text-xs -mt-1 mb-3 ${mutedText}`}>
        Set an iqamah that changes from a date, for example when the season changes. From that day it replaces the usual
        iqamah for that prayer. The display announces it in the week before.
      </p>

      {changes.length > 0 && (
        <ul className="flex flex-col gap-2 mb-4" aria-label="Scheduled iqamah changes">
          {changes.map((change) => {
            const status = change.from > todayKey ? 'Upcoming' : inEffect.has(change.id) ? 'In effect' : 'Replaced'
            return (
              <li key={change.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 border text-xs ${rowBg} ${status === 'Replaced' ? 'opacity-50' : ''}`}>
                <span className="font-semibold text-[#11999e] w-16 flex-shrink-0">{label(change.prayer)}</span>
                <span className="flex-1">
                  {formatValue(change)} <span className={mutedText}>from {formatDay(change.from)}</span>
                </span>
                <span className={`font-semibold ${status === 'In effect' ? 'text-emerald-600' : mutedText}`}>{status}</span>
                <button
                  type="button"
                  onClick={() => onChange(changes.filter((c) => c.id !== change.id))}
                  aria-label={`Remove ${label(change.prayer)} change from ${formatDay(change.from)}`}
                  className={`p-1 rounded ${mutedText} hover:text-red-500`}
                >
                  <IconX size={13} />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col">
          <span className={subLabelCls}>Prayer</span>
          <select value={prayer} onChange={(e) => setPrayer(e.target.value as IqamahPrayer)} className={`${inputCls} cursor-pointer`}>
            {PRAYERS.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </label>
        <label className="flex flex-col">
          <span className={subLabelCls}>From</span>
          <input type="date" value={from} min={todayKey} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
        </label>
        <label className="flex flex-col">
          <span className={subLabelCls}>New iqamah</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as 'time' | 'offset')} className={`${inputCls} cursor-pointer`}>
            <option value="time">At a fixed time</option>
            <option value="offset">Minutes after adhan</option>
          </select>
        </label>
        <label className="flex flex-col">
          <span className={subLabelCls}>{mode === 'time' ? 'Time' : 'Minutes'}</span>
          {mode === 'time'
            ? <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} aria-label="New iqamah time" />
            : <input type="number" min={0} max={MAX_IQAMAH_OFFSET_MINUTES} value={offset} onChange={(e) => setOffset(e.target.value)} className={`${inlineInput} py-2`} aria-label="Minutes after adhan" />}
        </label>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
      <button
        type="button"
        onClick={add}
        className="mt-3 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10"
      >
        Schedule change
      </button>
    </>
  )
}
