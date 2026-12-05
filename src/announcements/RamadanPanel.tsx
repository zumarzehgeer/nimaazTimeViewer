import { countdownTo, type RamadanDisplay } from './ramadan'
import { ltr, t } from '../i18n'
import { twelveHour } from '../shared/format'

/** Sehri end, iftar and taraweeh, with a countdown to the next of sehri or iftar. */
export function RamadanPanel({ ramadan, now, until }: { ramadan: RamadanDisplay; now: Date; until?: (target: Date) => number }) {
  const item = (label: string, time: string) => (
    <div className="flex flex-col">
      <span className="text-screen-label uppercase tracking-widest font-semibold text-muted">{label}</span>
      <span className="text-screen-time font-bold tabular-nums text-ink">{twelveHour(time)}</span>
    </div>
  )
  return (
    <section
      aria-label={t('Ramadan times')}
      className="w-full rounded-2xl border border-heritage-line bg-surface px-[clamp(1rem,1.5vw,1.75rem)] py-[clamp(0.4rem,min(1.2vw,1.4vh),1.25rem)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-screen-heading font-bold text-heritage">
          ☾ {ramadan.day ? t('Ramadan · Day {day}', { day: ramadan.day }) : t('Ramadan')}
        </p>
        {ramadan.next && (
          <p className="text-screen-body font-semibold tabular-nums text-iqamah">
            {t(ramadan.next.isTomorrow ? '{label} (tomorrow) in {time}' : '{label} in {time}', { label: t(ramadan.next.label), time: ltr(countdownTo(ramadan.next.at, now, until?.(ramadan.next.at))) })}
          </p>
        )}
      </div>
      <div className="mt-[clamp(0.15rem,0.9vh,0.5rem)] flex flex-wrap justify-between gap-x-4 gap-y-1">
        {item(t('Sehri ends'), ramadan.sehriEnds)}
        {item(t('Iftar'), ramadan.iftar)}
        {ramadan.taraweeh && item(t('Taraweeh'), ramadan.taraweeh)}
      </div>
    </section>
  )
}
