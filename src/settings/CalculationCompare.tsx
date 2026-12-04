import { useState } from 'react'
import { calculateDay, deviceTimeZone } from '../prayer-times/calculate'
import { fetchPrayerTimes } from '../prayer-times/aladhan'
import { wallClock } from '../prayer-times/time'
import type { CalculationInputs } from '../types'
import { prayerLabel, t } from '../i18n'

const ROWS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const

function difference(online: string | undefined, device: string | undefined) {
  if (!online || !device) return null
  const [oh, om] = online.split(' ')[0].split(':').map(Number)
  const [dh, dm] = device.split(':').map(Number)
  return dh * 60 + dm - (oh * 60 + om)
}

/** Today's times from AlAdhan beside the on-device calculation, for the settings being edited. */
export function CalculationCompare({ inputs, timeZone, mutedText }: { inputs: CalculationInputs | null; timeZone: string | null; mutedText: string }) {
  const [result, setResult] = useState<{ online: Record<string, string>; device: Record<string, string> } | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')

  if (!inputs) return <p className={`text-xs ${mutedText}`}>{t('Choose a location to compare times.')}</p>

  const compare = async () => {
    setStatus('loading')
    const zone = timeZone ?? deviceTimeZone()
    const today = wallClock(new Date(), zone)
    try {
      const online = await fetchPrayerTimes(today, inputs)
      setResult({ online: online.timings, device: calculateDay(today, inputs, zone).timings })
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={compare}
        disabled={status === 'loading'}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10 disabled:opacity-50"
      >
        {status === 'loading' ? t('Comparing…') : t("Compare today's times")}
      </button>
      {status === 'error' && <p role="alert" className="mt-2 text-xs text-red-500">{t('The online times could not be loaded. Check the connection and try again.')}</p>}
      {result && (
        <table className="mt-3 w-full text-xs" aria-label={t("Today's times: online and on this device")}>
          <thead>
            <tr className={mutedText}>
              <th className="text-left font-semibold py-1">{t('Prayer')}</th>
              <th className="text-right font-semibold py-1">{t('Online')}</th>
              <th className="text-right font-semibold py-1">{t('This device')}</th>
              <th className="text-right font-semibold py-1">{t('Difference')}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((key) => {
              const diff = difference(result.online[key], result.device[key])
              return (
                <tr key={key}>
                  <th scope="row" className="text-left font-medium py-1">{prayerLabel(key)}</th>
                  <td className="text-right tabular-nums">{result.online[key]?.split(' ')[0] ?? '—'}</td>
                  <td className="text-right tabular-nums">{result.device[key] ?? '—'}</td>
                  <td className={`text-right tabular-nums ${diff !== null && Math.abs(diff) > 1 ? 'text-red-500 font-semibold' : ''}`}>
                    {diff === null ? '—' : diff === 0 ? t('same') : t('{count} min', { count: `${diff > 0 ? '+' : ''}${diff}` })}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
