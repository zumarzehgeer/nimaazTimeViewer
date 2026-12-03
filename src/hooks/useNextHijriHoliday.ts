import { useState, useEffect } from 'react'
import { differenceInCalendarDays, format } from 'date-fns'
import { fetchNextHijriHoliday } from '../services/aladhan'
import type { NextHijriHoliday } from '../types'

export function useNextHijriHoliday(): NextHijriHoliday | null {
  const [holiday, setHoliday] = useState<{ name: string; date: Date } | null>(null)
  // The app re-renders with the clock, so this changes at midnight on an open screen.
  const today = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    let cancelled = false
    fetchNextHijriHoliday()
      .then((next) => { if (!cancelled) setHoliday(next) })
      .catch(() => { /* keep the known date; its countdown is still recomputed */ })
    return () => { cancelled = true }
  }, [today])

  return holiday && { name: holiday.name, daysUntil: differenceInCalendarDays(holiday.date, new Date()) }
}
