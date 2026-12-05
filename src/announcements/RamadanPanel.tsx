import { countdownTo, type RamadanDisplay } from './ramadan'
import { ltr, t } from '../i18n'
import { twelveHour } from '../shared/format'

/** Sehri end, iftar and taraweeh, with a countdown to the next of sehri or iftar. */
export function RamadanPanel({ ramadan, now, isDark, until }: { ramadan: RamadanDisplay; now: Date; isDark: boolean; until?: (target: Date) => number }) {
  const d = isDark
  const item = (label: string, time: string) => (
    <div className="flex flex-col">
      <span className={`text-[clamp(0.6rem,0.75vw,0.8rem)] uppercase tracking-widest font-semibold ${d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`}>{label}</span>
      <span className={`text-[clamp(1.05rem,min(1.8vw,3.2vh),2rem)] font-bold tabular-nums ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}>{twelveHour(time)}</span>
    </div>
  )
  return (
    <section
      aria-label={t('Ramadan times')}
      className={`w-full rounded-2xl border px-[clamp(1rem,1.5vw,1.75rem)] py-[clamp(0.4rem,min(1.2vw,1.4vh),1.25rem)] ${d ? 'bg-[#132628]/80 border-[#e8c97e]/25' : 'bg-white/80 border-[#9b6f1a]/20'}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={`text-[clamp(0.9rem,1.2vw,1.4rem)] font-bold ${d ? 'text-[#e8c97e]' : 'text-[#9b6f1a]'}`}>
          ☾ {ramadan.day ? t('Ramadan · Day {day}', { day: ramadan.day }) : t('Ramadan')}
        </p>
        {ramadan.next && (
          <p className={`text-[clamp(0.8rem,1.1vw,1.25rem)] font-semibold tabular-nums ${d ? 'text-[#6decb9]' : 'text-[#11999e]'}`}>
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
