import { dayKey } from '../lib/prayers'
import type { ScheduledNotice } from '../types'
import { formatEidDay as formatDay, twelveHour } from './EidSchedule'
import { t } from '../i18n'

function dayLabel(key: string, now: Date) {
  if (key === dayKey(now)) return t('Today')
  if (key === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return t('Tomorrow')
  return formatDay(key)
}

/** Janazah (funeral prayer) notices, shown prominently until the prayer has passed. */
export function JanazahBanner({ notices, now, isDark }: { notices: ScheduledNotice[]; now: Date; isDark: boolean }) {
  const d = isDark
  return (
    <>
      {notices.map((notice) => (
        <section
          key={notice.id}
          aria-label={t('Janazah prayer')}
          className={`w-full mt-[clamp(0.75rem,1.5vw,1.5rem)] rounded-2xl border-2 px-[clamp(1rem,1.5vw,1.75rem)] py-[clamp(0.75rem,1.2vw,1.25rem)] ${d ? 'bg-[#132628] border-[#7ba8ac]/50' : 'bg-white border-[#5a8a8e]/50'}`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className={`text-[clamp(0.9rem,1.2vw,1.4rem)] font-bold ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}>{t('Janazah prayer')}</p>
            <p className={`text-[clamp(0.9rem,1.3vw,1.5rem)] font-bold tabular-nums ${d ? 'text-[#6decb9]' : 'text-[#0a7a6e]'}`}>
              {dayLabel(notice.until, now)}{notice.time ? ` · ${twelveHour(notice.time)}` : ''}
            </p>
          </div>
          <p dir="auto" className={`mt-1 text-[clamp(0.9rem,1.2vw,1.35rem)] ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}>{notice.text}</p>
          {notice.place && <p dir="auto" className={`mt-0.5 text-[clamp(0.75rem,0.9vw,1rem)] ${d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`}>{notice.place}</p>}
        </section>
      ))}
    </>
  )
}
