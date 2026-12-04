import type { PrayerEntry } from '../types/index.ts'

export interface CountdownResult {
  nextPrayer: PrayerEntry | null
  countdown: string
  isTomorrow: boolean
}

/** Far north in summer, sunset and Isha can fall after midnight: an evening prayer with a morning hour. */
const runsPastMidnight = (prayer: PrayerEntry) => /^(Maghrib|Isha)$/.test(prayer.key) && prayer.time < '12'

function parseTime(value: string, date: Date, daysLater = 0): number {
  const match = /^(\d{2}):(\d{2})(?:\s.*)?$/.exec(value)
  if (!match) return NaN
  const hours = Number(match[1]), minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return NaN
  const result = new Date(date)
  result.setDate(result.getDate() + daysLater)
  result.setHours(hours, minutes, 0, 0)
  return result.getTime()
}

function nextAfter(prayers: PrayerEntry[], date: Date, until: (target: Date) => number) {
  // Such a prayer is the night after this date. The one early on the date itself belongs to the
  // night before, whose time is within a few minutes of the one listed.
  return prayers.flatMap((prayer) => (runsPastMidnight(prayer) ? [0, 1] : [0]).map((days) => ({ prayer, at: parseTime(prayer.time, date, days) })))
    .filter(({ at }) => Number.isFinite(at) && until(new Date(at)) > 0)
    .sort((a, b) => a.at - b.at)[0]
}

/**
 * Next adhan. Dates are wall-clock dates (prayer-times/time.ts); `until` gives the real time to one, where
 * that differs from subtracting `now`. At the exact adhan boundary, advance to the next one.
 */
export function getCountdown(
  prayers: PrayerEntry[], date: Date, now: Date,
  tomorrowPrayers: PrayerEntry[] = [], tomorrowDate?: Date,
  until: (target: Date) => number = (target) => target.getTime() - now.getTime(),
): CountdownResult {
  let next = nextAfter(prayers, date, until)
  let isTomorrow = false
  if (!next && tomorrowDate) {
    next = nextAfter(tomorrowPrayers, tomorrowDate, until)
    isTomorrow = next != null
  }
  if (!next) return { nextPrayer: null, countdown: '00:00:00', isTomorrow: false }
  const seconds = Math.max(0, Math.floor(until(new Date(next.at)) / 1000))
  const countdown = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60]
    .map((n) => String(n).padStart(2, '0')).join(':')
  return { nextPrayer: next.prayer, countdown, isTomorrow }
}
