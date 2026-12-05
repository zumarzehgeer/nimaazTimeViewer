import type { IqamahPrayer, MosqueSettings } from '../types/index.ts'
import { calculationInputs } from './settings.ts'
import { calculateDay, deviceTimeZone } from '../prayer-times/calculate.ts'
import { buildPrayerList, dayKey, prayerKind, settingsOn } from '../prayer-times/prayers.ts'
import { wallClock } from '../prayer-times/time.ts'
import { prayerLabel, t } from '../i18n/index.ts'
import { twelveHour } from '../shared/format.ts'

const LONGEST_WAIT = 180
/** A calculated adhan can differ from the displayed one by a minute or two. */
const CALCULATED_LEEWAY = 2

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/**
 * Typed iqamah times that cannot be right: before their adhan, or hours after it. Checked today and
 * on the first day of each scheduled change. Minutes after adhan cannot be wrong in this way.
 */
export function iqamahWarnings(settings: MosqueSettings, now = new Date()): string[] {
  const inputs = calculationInputs(settings)
  if (!inputs) return []
  const timeZone = settings.timeZone ?? deviceTimeZone()
  const today = wallClock(now, timeZone)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const later = (settings.iqamahChanges ?? [])
    .filter((change) => change.time && change.from > dayKey(start))
    .map((change) => { const [y, m, d] = change.from.split('-').map(Number); return new Date(y, m - 1, d) })
  const warnings = new Set<string>()
  for (const date of [start, ...later]) {
    const effective = settingsOn(settings, date)
    for (const prayer of buildPrayerList(calculateDay(date, inputs, timeZone), settings, date)) {
      const kind = prayerKind(prayer.key) as IqamahPrayer
      const typed = prayer.key.includes(':') || effective.manualTimes?.[kind]?.iqamah
      if (!typed || !prayer.iqamahTime) continue
      const exact = prayer.key.includes(':') || effective.manualTimes?.[kind]?.adhan || (kind === 'Jumuah' && effective.jumuahAdhan)
      const wait = (minutes(prayer.iqamahTime) - minutes(prayer.time) + 1440) % 1440
      if (wait <= LONGEST_WAIT || wait >= 1440 - (exact ? 0 : CALCULATED_LEEWAY)) continue
      warnings.add(t('{prayer} iqamah ({iqamah}) is before its adhan ({adhan}), or more than 3 hours after it.', {
        prayer: prayerLabel(prayer.name), iqamah: twelveHour(prayer.iqamahTime), adhan: twelveHour(prayer.time.split(' ')[0]),
      }))
    }
  }
  return [...warnings]
}
