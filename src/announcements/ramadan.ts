import type { HijriDate, PrayerEntry, RamadanSettings } from '../types/index.ts'
import { addIqamahTime } from '../prayer-times/prayers.ts'

export const MAX_SEHRI_MARGIN_MINUTES = 30
export const MAX_TARAWEEH_AFTER_ISHA_MINUTES = 120

/** Cleans stored Ramadan settings; anything missing or invalid takes the default. */
export function cleanRamadan(stored: unknown): RamadanSettings {
  const data = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>
  const mode = data.mode === 'on' || data.mode === 'off' ? data.mode : 'auto'
  const margin = typeof data.sehriMarginMinutes === 'number' && Number.isInteger(data.sehriMarginMinutes)
    ? Math.max(0, Math.min(MAX_SEHRI_MARGIN_MINUTES, data.sehriMarginMinutes)) : 0
  const result: RamadanSettings = { mode, sehriMarginMinutes: margin }
  if (typeof data.taraweehTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(data.taraweehTime)) result.taraweehTime = data.taraweehTime
  else if (typeof data.taraweehAfterIsha === 'number' && Number.isInteger(data.taraweehAfterIsha)
    && data.taraweehAfterIsha >= 0 && data.taraweehAfterIsha <= MAX_TARAWEEH_AFTER_ISHA_MINUTES) result.taraweehAfterIsha = data.taraweehAfterIsha
  return result
}

export interface RamadanDisplay {
  /** Day of Ramadan, or null when it is shown outside Ramadan (mode on) or on the eve of the first day. */
  day: number | null
  sehriEnds: string
  iftar: string
  taraweeh: string | null
  next: { label: 'Sehri ends' | 'Iftar'; at: Date; isTomorrow: boolean } | null
}

const find = (prayers: PrayerEntry[], key: string) => prayers.find((p) => p.key === key)

const minutesOf = (time: string) => {
  const [h, m] = time.split(' ')[0].split(':').map(Number)
  return h * 60 + m
}

/**
 * Dawn, for ending sehri: the calculated Fajr, or the mosque's typed adhan time where that is earlier.
 * Many mosques call the adhan well after dawn; counting from that would end sehri too late.
 */
function dawn({ time, calculatedTime }: PrayerEntry) {
  if (!calculatedTime) return time
  const later = ((minutesOf(time) - minutesOf(calculatedTime) + 2160) % 1440) - 720
  return later > 0 ? calculatedTime : time
}

function at(date: Date, time: string) {
  const [h, m] = time.split(' ')[0].split(':').map(Number)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m)
}

/**
 * What the Ramadan panel shows, or null. Times come from the display's own prayer lists, so
 * adjustments and manual times apply; sehri follows dawn (see above). All dates are on the mosque's clock (prayer-times/time.ts).
 *
 * The panel appears on Ramadan days and from Maghrib on the eve of the first day (for the
 * first sehri). After iftar on the last day the next sehri is not shown.
 */
export function ramadanDisplay(input: {
  settings: RamadanSettings
  now: Date
  date: Date
  tomorrow: Date
  hijri: HijriDate | null
  tomorrowHijri: HijriDate | null
  prayers: PrayerEntry[]
  tomorrowPrayers: PrayerEntry[]
}): RamadanDisplay | null {
  const { settings, now, date, tomorrow, hijri, tomorrowHijri, prayers, tomorrowPrayers } = input
  if (settings.mode === 'off') return null
  const fajr = find(prayers, 'Fajr'), maghrib = find(prayers, 'Maghrib'), isha = find(prayers, 'Isha')
  if (!fajr || !maghrib) return null

  const todayIsRamadan = hijri?.month.number === 9
  const tomorrowIsRamadan = tomorrowHijri?.month.number === 9
  const iftarAt = at(date, maghrib.time)
  const forced = settings.mode === 'on'
  if (!forced && !todayIsRamadan && !(tomorrowIsRamadan && now >= iftarAt)) return null

  const sehri = (prayerList: PrayerEntry[]) => {
    const f = find(prayerList, 'Fajr')
    return f ? addIqamahTime(dawn(f), -settings.sehriMarginMinutes) : null
  }
  const sehriToday = sehri(prayers)!
  const sehriTomorrow = sehri(tomorrowPrayers)
  const showTomorrowSehri = forced || tomorrowIsRamadan

  let next: RamadanDisplay['next'] = null
  if ((forced || todayIsRamadan) && now < at(date, sehriToday)) next = { label: 'Sehri ends', at: at(date, sehriToday), isTomorrow: false }
  else if ((forced || todayIsRamadan) && now < iftarAt) next = { label: 'Iftar', at: iftarAt, isTomorrow: false }
  else if (showTomorrowSehri && sehriTomorrow) next = { label: 'Sehri ends', at: at(tomorrow, sehriTomorrow), isTomorrow: true }

  // After iftar, the sehri that matters is tomorrow's.
  const afterIftar = now >= iftarAt
  const taraweeh = settings.taraweehTime
    ?? (settings.taraweehAfterIsha !== undefined && isha ? addIqamahTime(isha.iqamahTime ?? isha.time, settings.taraweehAfterIsha) : null)
  return {
    day: todayIsRamadan && hijri ? Number(hijri.day) : null,
    sehriEnds: afterIftar && sehriTomorrow && showTomorrowSehri ? sehriTomorrow : sehriToday,
    iftar: maghrib.time.split(' ')[0],
    // Taraweeh is prayed on the night before a fast, so not after the last one.
    taraweeh: forced || tomorrowIsRamadan ? taraweeh : null,
    next,
  }
}

/** "HH:MM:SS" until a moment. */
export function countdownTo(target: Date, now: Date, milliseconds = target.getTime() - now.getTime()) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
