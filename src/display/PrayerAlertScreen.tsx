import { useEffect, useRef, useState } from 'react'
import { IconDeviceMobileOff } from '@tabler/icons-react'
import type { PrayerAlert } from './alerts'
import { twelveHour } from '../shared/format'
import { prayerLabel, t } from '../i18n'

function minutesSeconds(total: number) {
  const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

/**
 * Covers the display around each prayer. Anyone can put it away until the next prayer. What it covers
 * cannot be reached with Tab or a click meanwhile; an element beside it marked `data-not-covered`
 * (the demo's controls) stays usable.
 */
export function PrayerAlertScreen({ alert, suppressed = false }: {
  alert: PrayerAlert | null
  /** While Settings or setup is open: nothing shows, but an alert put away stays put away. */
  suppressed?: boolean
}) {
  const [dismissed, setDismissed] = useState<string | null>(null)
  const section = useRef<HTMLElement>(null)
  const putAway = useRef<HTMLButtonElement>(null)
  const id = alert ? `${alert.prayer.key}@${alert.prayer.time}` : null
  // Forget a dismissal once its prayer has passed, so it applies again tomorrow.
  if (dismissed && dismissed !== id) setDismissed(null)
  const shown = Boolean(alert) && dismissed !== id && !suppressed
  useEffect(() => {
    const covered = [...section.current?.parentElement?.children ?? []]
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== section.current && !element.inert && !element.hasAttribute('data-not-covered'))
    // Focus left in what is now covered (or nowhere) moves to the one control in view, for a remote.
    const active = document.activeElement
    const stranded = !active || active === document.body || covered.some((element) => element.contains(active))
    for (const element of covered) element.inert = true
    if (stranded) putAway.current?.focus()
    return () => { for (const element of covered) element.inert = false }
  }, [shown])
  if (!alert || !shown) return null
  const big = 'font-bold leading-tight text-ink'
  const accent = 'text-heritage'
  return (
    <section
      ref={section}
      data-prayer-alert
      aria-label={t('Prayer alert')}
      className='lattice fixed inset-0 z-[45] flex flex-col items-center justify-center gap-[clamp(1rem,3vh,2.5rem)] bg-ground px-6 text-center'
    >
      {alert.phase === 'adhan' && (
        <>
          <p className={`text-alert-text uppercase tracking-widest font-semibold ${accent}`}>{t('Adhan')}</p>
          <h2 className={`script-hero ${big} text-alert-name`}>{prayerLabel(alert.prayer.name)}</h2>
          <p className={`${big} text-alert-time tabular-nums`}>{twelveHour(alert.prayer.time)}</p>
        </>
      )}
      {alert.phase === 'iqamah' && (
        <>
          <p className={`text-alert-text uppercase tracking-widest font-semibold ${accent}`}>{t('{prayer} iqamah in', { prayer: prayerLabel(alert.prayer.name) })}</p>
          <h2 className={`${big} text-alert-countdown tabular-nums`}>{minutesSeconds(alert.toIqamah)}</h2>
          {alert.prayer.iqamahTime && <p className={`${big} text-alert-text tabular-nums`}>{t('at {time}', { time: twelveHour(alert.prayer.iqamahTime) })}</p>}
        </>
      )}
      {alert.phase === 'silence' && (
        <>
          <IconDeviceMobileOff className={`w-[clamp(5rem,16vw,16rem)] h-auto ${accent}`} strokeWidth={1.25} aria-hidden="true" />
          <h2 className={`${big} text-alert-title`}>{t('Please silence your phone')}</h2>
          <p className={`text-alert-text ${accent}`}>{t('{name} prayer', { name: prayerLabel(alert.prayer.name) })}</p>
        </>
      )}
      <button
        ref={putAway}
        type="button"
        onClick={() => setDismissed(id)}
        className='btn btn-secondary btn-sm'
      >
        {t('Show prayer times')}
      </button>
    </section>
  )
}
