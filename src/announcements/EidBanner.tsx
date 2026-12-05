import { daysUntil } from './eid'
import type { EidAnnouncement } from '../types'
import { formatDay, twelveHour } from '../shared/format'
import { t } from '../i18n'

function when(days: number) {
  if (days === 0) return t('Today')
  if (days === 1) return t('Tomorrow')
  return t('In {days} days', { days })
}

/** Eid prayer times on the display, from the chosen day until the end of Eid. */
export function EidBanner({ announcements, now, isDark }: { announcements: EidAnnouncement[]; now: Date; isDark: boolean }) {
  const d = isDark
  return (
    <>
      {announcements.map((eid) => (
        <section
          key={eid.id}
          aria-label={t('{name} prayer', { name: t(eid.name) })}
          className={`w-full rounded-2xl border px-[clamp(1rem,1.5vw,1.75rem)] py-[clamp(0.4rem,min(1.2vw,1.4vh),1.25rem)] ${d ? 'bg-[#132628]/80 border-[#e8c97e]/25' : 'bg-white/80 border-[#9b6f1a]/20'}`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className={`text-[clamp(0.9rem,1.2vw,1.4rem)] font-bold ${d ? 'text-[#e8c97e]' : 'text-[#9b6f1a]'}`}>
              {t('{name} prayer', { name: t(eid.name) })}
            </p>
            <p className={`text-[clamp(0.8rem,1.1vw,1.25rem)] font-semibold ${d ? 'text-[#6decb9]' : 'text-[#11999e]'}`}>
              {when(daysUntil(eid, now))} · {formatDay(eid.date)}
            </p>
          </div>
          <div className="mt-[clamp(0.15rem,0.9vh,0.5rem)] flex flex-wrap gap-x-6 gap-y-2">
            {eid.times.map((time, i) => (
              <div key={time} className="flex flex-col">
                <span className={`text-[clamp(0.6rem,0.75vw,0.8rem)] uppercase tracking-widest font-semibold ${d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`}>
                  {eid.times.length > 1 ? t('Jamaat {number}', { number: i + 1 }) : t('Jamaat')}
                </span>
                <span className={`text-[clamp(1.05rem,min(1.8vw,3.2vh),2rem)] font-bold tabular-nums ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}>{twelveHour(time)}</span>
              </div>
            ))}
          </div>
          {eid.note && <p className={`mt-[clamp(0.15rem,0.9vh,0.5rem)] text-[clamp(0.75rem,0.9vw,1rem)] ${d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`}>{eid.note}</p>}
        </section>
      ))}
    </>
  )
}
