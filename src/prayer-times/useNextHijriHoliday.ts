import { useState, useEffect } from 'react'
import { differenceInCalendarDays, format } from 'date-fns'
import { fetchNextHijriHoliday } from './aladhan'
import type { NextHijriHoliday } from '../types'

/** `date` is today on the mosque's clock; the countdown is counted from it. */
export function useNextHijriHoliday(date: Date): NextHijriHoliday | null {
  const [holiday, setHoliday] = useState<{ name: string; date: Date } | null>(null)
  const today = format(date, 'yyyy-MM-dd')

  useEffect(() => {
    let cancelled = false
    fetchNextHijriHoliday()
      .then((next) => { if (!cancelled) setHoliday(next) })
      .catch(() => { /* keep the known date; its countdown is still recomputed */ })
    return () => { cancelled = true }
  }, [today])

  return holiday && { name: holiday.name, daysUntil: differenceInCalendarDays(holiday.date, date) }
}
