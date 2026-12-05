import type { PrayerTimesData } from '../types/index.ts'
import { minutesOf } from '../shared/clock.ts'

type TimeOfDay = 'night' | 'dawn' | 'morning' | 'day' | 'afternoon' | 'sunset' | 'evening'

function nowMinutes(d: Date): number {
  return d.getHours() * 60 + d.getMinutes()
}

function byClock(minutes: number): TimeOfDay {
  if (minutes < 5 * 60) return 'night'
  if (minutes < 7 * 60) return 'dawn'
  if (minutes < 12 * 60) return 'morning'
  if (minutes < 16 * 60) return 'day'
  if (minutes < 18 * 60) return 'afternoon'
  if (minutes < 20 * 60) return 'sunset'
  return 'evening'
}

/** now: the mosque's wall clock (see prayer-times/time.ts). */
export function getTimeOfDay(timings: PrayerTimesData | null, now: Date): TimeOfDay {
  if (!timings) return 'night'

  const minutes = nowMinutes(now)
  const { Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha } = timings
  // Inside the polar circles some of these do not occur for part of the year: go by the clock.
  if (!(Fajr && Sunrise && Dhuhr && Asr && Maghrib && Isha)) return byClock(minutes)
  const fajr = minutesOf(Fajr)
  const sunrise = minutesOf(Sunrise)
  const dhuhr = minutesOf(Dhuhr)
  const asr = minutesOf(Asr)
  // Far north in summer these two can fall after midnight.
  const evening = (time: string) => minutesOf(time) + (minutesOf(time) < 720 ? 1440 : 0)
  const maghrib = evening(Maghrib)
  const isha = evening(Isha)

  if (minutes < fajr) return 'night'
  if (minutes < sunrise) return 'dawn'
  if (minutes < dhuhr) return 'morning'
  if (minutes < asr) return 'day'
  if (minutes < maghrib) return 'afternoon'
  if (minutes < isha) return 'sunset'
  return 'evening'
}

export const BACKGROUNDS: Record<TimeOfDay, string> = {
  night:     'from-[#0f1c1e] via-[#1a3035] to-[#0f1c1e]',
  dawn:      'from-[#1a3035] via-[#11999e] to-[#6decb9]',
  morning:   'from-[#11999e] via-[#6decb9] to-[#f2f8f8]',
  day:       'from-[#f2f8f8] via-[#e0faf4] to-[#f2f8f8]',
  afternoon: 'from-[#f2f8f8] via-[#6decb9] to-[#11999e]',
  sunset:    'from-[#11999e] via-[#1a3035] to-[#0f1c1e]',
  evening:   'from-[#0f1c1e] via-[#11999e] to-[#1a3035]',
}