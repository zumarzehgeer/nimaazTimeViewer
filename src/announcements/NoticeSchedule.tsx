import { useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { cleanNotices, MAX_NOTICE_LENGTH, MAX_NOTICES, noticeStatus } from './notices'
import { dayKey } from '../prayer-times/prayers'
import type { ScheduledNotice } from '../types'
import { formatDay, twelveHour } from '../shared/format'
import { t } from '../i18n'
import { newId } from '../shared/id'
import { useEntry } from '../settings/entries'

interface NoticeScheduleProps {
  notices: ScheduledNotice[]
  onChange: (notices: ScheduledNotice[]) => void
  /** Now on the mosque's clock. */
  now: Date
  inputCls: string
  rowBg: string
  mutedText: string
  subLabelCls: string
}

const STATUS = { upcoming: t('Upcoming'), showing: t('Showing'), expired: t('Expired') }

/** Settings → Notices: announcements with a start and end date, and janazah notices. */
export function NoticeSchedule({ notices, onChange, now, inputCls, rowBg, mutedText, subLabelCls }: NoticeScheduleProps) {
  const today = dayKey(now)
  const form = useEntry('notice', { kind: 'notice' as ScheduledNotice['kind'], text: '', from: today, until: today, time: '', place: '' },
    (v) => (v.text.trim() || v.time || v.place.trim() ? (v.kind === 'janazah' ? t('Janazah notice') : t('Announcement')) : null))
  const { kind, text, from, until, time, place } = form.value
  const [error, setError] = useState<string | null>(null)
  const janazah = kind === 'janazah'

  const add = () => {
    if (!text.trim()) { setError(janazah ? t('Enter whose janazah it is.') : t('Enter the announcement.')); return }
    const start = janazah ? today : from
    if (!start || !until) { setError(t('Choose the dates.')); return }
    if (until < today) { setError(t('That date has passed.')); return }
    if (start > until) { setError(t('The last day is before the first day.')); return }
    const notice = { id: newId(), kind, text, from: start, until, time, place }
    // Making room: expired notices are dropped when a new one is added. A current one never is.
    const kept = notices.filter((n) => noticeStatus(n, now) !== 'expired')
    if (kept.length >= MAX_NOTICES) { setError(t('There is room for {max} notices. Remove one first.', { max: MAX_NOTICES })); return }
    onChange(cleanNotices([...kept, notice]))
    setError(null)
    form.set({ text: '', time: '', place: '' })
  }

  return (
    <>
      <p className={`text-xs -mt-1 mb-3 ${mutedText}`}>
        {t("Announcements that start and end on their own, and janazah notices, which show prominently until an hour after the prayer. Publish a name only with the family's agreement.")}
      </p>
      {notices.length > 0 && (
        <ul className="flex flex-col gap-2 mb-4" aria-label={t('Scheduled notices')}>
          {notices.map((n) => {
            const status = noticeStatus(n, now)
            return (
              <li key={n.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 border text-xs ${rowBg} ${status === 'expired' ? 'opacity-50' : ''}`}>
                <span className="flex-1 min-w-0">
                  <span className="block break-words">{n.kind === 'janazah' && <strong className="text-[#11999e]">{t('Janazah:')} </strong>}{n.text}</span>
                  <span className={mutedText}>
                    {n.kind === 'janazah'
                      ? `${formatDay(n.until)}${n.time ? ` ${t('at {time}', { time: twelveHour(n.time) })}` : ''}`
                      : t('{from} to {until}', { from: formatDay(n.from), until: formatDay(n.until) })}
                  </span>
                </span>
                <span className={`font-semibold ${status === 'showing' ? 'text-emerald-600' : mutedText}`}>{STATUS[status]}</span>
                <button type="button" aria-label={t('Remove notice: {text}', { text: n.text })} onClick={() => onChange(notices.filter((x) => x.id !== n.id))} className={`p-1 rounded ${mutedText} hover:text-red-500`}>
                  <IconX size={13} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col col-span-2">
          <span className={subLabelCls}>{t('Type')}</span>
          <select aria-label={t('Notice type')} value={kind} onChange={(e) => form.set({ kind: e.target.value as ScheduledNotice['kind'] })} className={`${inputCls} cursor-pointer`}>
            <option value="notice">{t('Announcement')}</option>
            <option value="janazah">{t('Janazah notice')}</option>
          </select>
        </label>
        <label className="flex flex-col col-span-2">
          <span className={subLabelCls}>{janazah ? t('Whose janazah') : t('Text')}</span>
          <input aria-label={t('Notice text')} dir="auto" value={text} maxLength={MAX_NOTICE_LENGTH} onChange={(e) => form.set({ text: e.target.value })} className={inputCls} />
        </label>
        {!janazah && (
          <label className="flex flex-col">
            <span className={subLabelCls}>{t('First day')}</span>
            <input type="date" aria-label={t('Notice first day')} value={from} onChange={(e) => form.set({ from: e.target.value })} className={inputCls} />
          </label>
        )}
        <label className="flex flex-col">
          <span className={subLabelCls}>{janazah ? t('Date of prayer') : t('Last day')}</span>
          <input type="date" aria-label={janazah ? t('Janazah date') : t('Notice last day')} value={until} min={today} onChange={(e) => form.set({ until: e.target.value })} className={inputCls} />
        </label>
        {janazah && (
          <>
            <label className="flex flex-col">
              <span className={subLabelCls}>{t('Time')}</span>
              <input type="time" aria-label={t('Janazah time')} value={time} onChange={(e) => form.set({ time: e.target.value })} className={inputCls} />
            </label>
            <label className="flex flex-col col-span-2">
              <span className={subLabelCls}>{t('Place (optional)')}</span>
              <input aria-label={t('Janazah place')} dir="auto" value={place} maxLength={MAX_NOTICE_LENGTH} onChange={(e) => form.set({ place: e.target.value })} className={inputCls} />
            </label>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
      <button type="button" onClick={add} className="mt-3 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10">
        {t('Add notice')}
      </button>
    </>
  )
}
