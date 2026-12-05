import { hijriWithOffset } from './calculate.ts'
import type { NextHijriHoliday } from '../types/index.ts'

/**
 * The days shown on the display, as [Hijri month, day, name]: the widely marked ones only. They are
 * worked out here, so they follow the mosque's own Hijri date and need no network.
 */
export const SPECIAL_DAYS: readonly (readonly [number, number, string])[] = [
  [1, 1, 'Islamic New Year'],
  [1, 10, 'Ashura'],
  [3, 12, 'Mawlid (Birth) al-Nabi ﷺ'],
  [7, 27, 'Lailat-ul-Miraj'],
  [8, 15, 'Lailat-ul-Bara\'at'],
  [9, 1, '1st Day of Ramadan'],
  [9, 21, 'Lailat-ul-Qadr'],
  [9, 23, 'Lailat-ul-Qadr'],
  [9, 25, 'Lailat-ul-Qadr'],
  [9, 27, 'Lailat-ul-Qadr'],
  [9, 29, 'Lailat-ul-Qadr'],
  [10, 1, 'Eid-ul-Fitr'],
  [12, 9, 'Arafa'],
  [12, 10, 'Eid-ul-Adha'],
]

/** Nights: each begins at Maghrib on the evening before its Hijri date. */
const NIGHTS = new Set(['Lailat-ul-Miraj', 'Lailat-ul-Bara\'at', 'Lailat-ul-Qadr'])

const names = new Map(SPECIAL_DAYS.map(([month, day, name]) => [`${month}-${day}`, name]))

const SEARCH_DAYS = 400

/**
 * Today's or the next special day or night (counted to the day on whose evening a night begins), counted from `date` (today on the mosque's clock) with the mosque's
 * Hijri offset. null where the browser has no Islamic calendar.
 */
export function nextHoliday(date: Date, offset: number): NextHijriHoliday | null {
  for (let daysUntil = 0; daysUntil <= SEARCH_DAYS; daysUntil++) {
    const on = (later: number) => {
      const hijri = hijriWithOffset(new Date(date.getFullYear(), date.getMonth(), date.getDate() + daysUntil + later), offset)
      return hijri ? names.get(`${hijri.month.number}-${Number(hijri.day)}`) ?? '' : null
    }
    const day = on(0)
    const next = on(1)
    if (day === null || next === null) return null
    if (day && !NIGHTS.has(day)) return { name: day, daysUntil }
    if (NIGHTS.has(next)) return { name: next, daysUntil, night: true }
  }
  return null
}
