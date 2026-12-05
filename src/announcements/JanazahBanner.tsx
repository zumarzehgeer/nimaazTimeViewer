import { dayKey } from '../prayer-times/prayers'
import type { ScheduledNotice } from '../types'
import { formatDay, twelveHour } from '../shared/format'
import { t } from '../i18n'

function dayLabel(key: string, now: Date) {
  if (key === dayKey(now)) return t('Today')
  if (key === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return t('Tomorrow')
  return formatDay(key)
}

const TURN_MS = 15_000

/** The screen has room for two at once; more take turns. */
function inTurn(notices: ScheduledNotice[], now: Date) {
  if (notices.length <= 2) return notices
  const first = Math.floor(now.getTime() / TURN_MS) % notices.length
  return [notices[first], notices[(first + 1) % notices.length]]
}

/** Janazah (funeral prayer) notices, shown prominently until the prayer has passed. */
export function JanazahBanner({ notices, now }: { notices: ScheduledNotice[]; now: Date }) {
  return (
    <>
      {inTurn(notices, now).map((notice) => (
        <section
          key={notice.id}
          data-full-row={notices.length === 1 || undefined}
          aria-label={t('Janazah prayer')}
          className="w-full rounded-2xl border-2 border-muted bg-surface px-[clamp(1rem,1.5vw,1.75rem)] py-[clamp(0.4rem,min(1.2vw,1.4vh),1.25rem)]"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-screen-heading font-bold text-ink">{t('Janazah prayer')}</p>
            <p className="text-screen-heading font-bold tabular-nums text-iqamah">
              {dayLabel(notice.until, now)}{notice.time ? ` · ${twelveHour(notice.time)}` : ''}
            </p>
          </div>
          <p dir="auto" className="mt-1 text-screen-heading text-ink">{notice.text}</p>
          {notice.place && <p dir="auto" className="mt-0.5 text-screen-small text-muted">{notice.place}</p>}
        </section>
      ))}
    </>
  )
}
