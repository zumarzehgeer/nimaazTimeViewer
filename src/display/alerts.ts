import type { AlertSettings, PrayerEntry } from '../types/index.ts'

export const DEFAULT_ALERTS: AlertSettings = { enabled: false, adhanMinutes: 2, silenceMinutes: 10 }
export const MAX_ADHAN_MINUTES = 10
export const MAX_SILENCE_MINUTES = 30
/** An iqamah further than this after the adhan is taken as a mistake and not counted down to. */
const MAX_WAIT_SECONDS = 3 * 60 * 60

const whole = (value: unknown, fallback: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(max, Math.round(value))) : fallback

export function cleanAlerts(stored: unknown): AlertSettings {
  const data = (stored && typeof stored === 'object' ? stored : {}) as Partial<Record<keyof AlertSettings, unknown>>
  return {
    enabled: data.enabled === true,
    adhanMinutes: whole(data.adhanMinutes, DEFAULT_ALERTS.adhanMinutes, MAX_ADHAN_MINUTES),
    silenceMinutes: whole(data.silenceMinutes, DEFAULT_ALERTS.silenceMinutes, MAX_SILENCE_MINUTES),
  }
}

export interface PrayerAlert {
  phase: 'adhan' | 'iqamah' | 'silence'
  prayer: PrayerEntry
  /** Seconds until the iqamah; 0 once it has started. */
  toIqamah: number
}

const seconds = (time: string | null) => {
  const match = time && /^(\d{1,2}):(\d{2})/.exec(time)
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 : null
}

/**
 * What the full screen should say now, for the day's congregational prayers: the adhan, then the
 * wait for iqamah, then a request to silence phones. The latest adhan wins.
 */
export function prayerAlert(prayers: PrayerEntry[], now: Date, settings: AlertSettings): PrayerAlert | null {
  if (!settings.enabled) return null
  const current = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  let result: PrayerAlert | null = null
  let latest = Infinity
  for (const prayer of prayers) {
    const adhan = seconds(prayer.time)
    if (adhan === null) continue
    const elapsed = (current - adhan + 86400) % 86400
    if (elapsed >= latest) continue
    const iqamah = seconds(prayer.iqamahTime)
    let wait = iqamah === null ? null : (iqamah - adhan + 86400) % 86400
    if (wait !== null && wait > MAX_WAIT_SECONDS) wait = null
    const adhanFor = settings.adhanMinutes * 60
    let phase: PrayerAlert['phase'] | null = null
    if (elapsed < (wait === null ? adhanFor : Math.min(adhanFor, wait))) phase = 'adhan'
    else if (wait !== null && elapsed < wait) phase = 'iqamah'
    else if (wait !== null && elapsed < wait + settings.silenceMinutes * 60) phase = 'silence'
    if (phase) {
      latest = elapsed
      result = { phase, prayer, toIqamah: wait === null ? 0 : Math.max(0, wait - elapsed) }
    }
  }
  return result
}
