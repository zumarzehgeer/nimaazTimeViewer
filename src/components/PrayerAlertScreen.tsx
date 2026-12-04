import { useState } from 'react'
import { IconDeviceMobileOff } from '@tabler/icons-react'
import type { PrayerAlert } from '../lib/alerts'
import { twelveHour } from './EidSchedule'
import { prayerLabel, t } from '../i18n'

function minutesSeconds(total: number) {
  const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

/** Covers the display around each prayer. Anyone can put it away until the next prayer. */
export function PrayerAlertScreen({ alert, isDark }: { alert: PrayerAlert | null; isDark: boolean }) {
  const [dismissed, setDismissed] = useState<string | null>(null)
  const id = alert ? `${alert.prayer.key}@${alert.prayer.time}` : null
  // Forget a dismissal once its prayer has passed, so it applies again tomorrow.
  if (dismissed && dismissed !== id) setDismissed(null)
  if (!alert || dismissed === id) return null
  const d = isDark
  const big = `font-bold leading-tight ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`
  const accent = d ? 'text-[#e8c97e]' : 'text-[#9b6f1a]'
  return (
    <section
      aria-label={t('Prayer alert')}
      className={`fixed inset-0 z-[45] flex flex-col items-center justify-center gap-[clamp(1rem,3vh,2.5rem)] px-6 text-center ${d ? 'bg-[#0f1c1e] islamic-pattern-dark' : 'bg-[#f2f8f8] islamic-pattern-light'}`}
    >
      {alert.phase === 'adhan' && (
        <>
          <p className={`text-[clamp(1.2rem,3vw,3rem)] uppercase tracking-widest font-semibold ${accent}`}>{t('Adhan')}</p>
          <h2 className={`script-hero ${big} text-[clamp(3rem,12vw,12rem)]`}>{prayerLabel(alert.prayer.name)}</h2>
          <p className={`${big} text-[clamp(1.5rem,4vw,4rem)] tabular-nums`}>{twelveHour(alert.prayer.time)}</p>
        </>
      )}
      {alert.phase === 'iqamah' && (
        <>
          <p className={`text-[clamp(1.2rem,3vw,3rem)] uppercase tracking-widest font-semibold ${accent}`}>{t('{prayer} iqamah in', { prayer: prayerLabel(alert.prayer.name) })}</p>
          <h2 className={`${big} text-[clamp(4rem,18vw,18rem)] tabular-nums`}>{minutesSeconds(alert.toIqamah)}</h2>
          {alert.prayer.iqamahTime && <p className={`${big} text-[clamp(1.2rem,3vw,3rem)] tabular-nums`}>{t('at {time}', { time: twelveHour(alert.prayer.iqamahTime) })}</p>}
        </>
      )}
      {alert.phase === 'silence' && (
        <>
          <IconDeviceMobileOff className={`w-[clamp(5rem,16vw,16rem)] h-auto ${accent}`} strokeWidth={1.25} aria-hidden="true" />
          <h2 className={`${big} text-[clamp(2rem,6vw,6rem)]`}>{t('Please silence your phone')}</h2>
          <p className={`text-[clamp(1.2rem,3vw,3rem)] ${accent}`}>{t('{name} prayer', { name: prayerLabel(alert.prayer.name) })}</p>
        </>
      )}
      <button
        type="button"
        onClick={() => setDismissed(id)}
        className={`rounded-lg border px-4 py-2 text-sm ${d ? 'border-[#11999e]/30 text-[#7ba8ac]' : 'border-[#11999e]/30 text-[#5a8a8e]'}`}
      >
        {t('Show prayer times')}
      </button>
    </section>
  )
}
