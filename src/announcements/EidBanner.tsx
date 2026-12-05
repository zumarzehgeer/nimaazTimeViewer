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
export function EidBanner({ announcements, now }: { announcements: EidAnnouncement[]; now: Date }) {
  return (
    <>
      {announcements.map((eid) => (
        <section
          key={eid.id}
          aria-label={t('{name} prayer', { name: t(eid.name) })}
          className="w-full rounded-2xl border border-heritage-line bg-surface px-[clamp(1rem,1.5vw,1.75rem)] py-[clamp(0.4rem,min(1.2vw,1.4vh),1.25rem)]"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-screen-heading font-bold text-heritage">
              {t('{name} prayer', { name: t(eid.name) })}
            </p>
            <p className="text-screen-body font-semibold text-iqamah">
              {when(daysUntil(eid, now))} · {formatDay(eid.date)}
            </p>
          </div>
          <div className="mt-[clamp(0.15rem,0.9vh,0.5rem)] flex flex-wrap gap-x-6 gap-y-2">
            {eid.times.map((time, i) => (
              <div key={time} className="flex flex-col">
                <span className="text-screen-label uppercase tracking-widest font-semibold text-muted">
                  {eid.times.length > 1 ? t('Jamaat {number}', { number: i + 1 }) : t('Jamaat')}
                </span>
                <span className="text-screen-time font-bold tabular-nums text-ink">{twelveHour(time)}</span>
              </div>
            ))}
          </div>
          {eid.note && <p dir="auto" className="mt-[clamp(0.15rem,0.9vh,0.5rem)] text-screen-small text-muted">{eid.note}</p>}
        </section>
      ))}
    </>
  )
}
