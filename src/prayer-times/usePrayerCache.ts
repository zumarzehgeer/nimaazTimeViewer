import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { readMonth, writeMonth } from '../cloud/monthStore'
import { fetchMonthCalendar } from './aladhan'
import { estimateFromPreviousYear, matchesInputs, sameZone, startingAt, storedDays } from './monthCache'
import type { CalculationInputs, DayCache, MonthCache } from '../types'
import type { PrayerTimesResult } from './aladhan'

const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

interface UsePrayerCacheReturn {
  getTimingsForDate: (date: Date) => PrayerTimesResult | null
  syncing: boolean
  syncProgress: number
  syncTotal: number
}

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

export function usePrayerCache(
  uid: string | null,
  inputs: CalculationInputs | null,
): UsePrayerCacheReturn {
  const inputsKey = `${uid}|${inputs?.lat}|${inputs?.lng}|${inputs?.methodId}|${inputs?.asrMethod}|${inputs?.timeZone}`
  const [cache, setCache] = useState<{ key: string; days: Record<string, DayCache> }>({ key: '', days: {} })
  const [syncing, setSyncing] = useState(false)
  const [syncProgress, setSyncProgress] = useState(0)
  // Screens stay open for weeks: sync again each new day and whenever the network returns.
  const today = format(new Date(), 'yyyy-MM-dd')
  const [reconnects, setReconnects] = useState(0)
  useEffect(() => {
    const onOnline = () => setReconnects((n) => n + 1)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])
  const syncTotal = (new Date().getMonth() + 1 >= 11 ? 2 : 1) * 12

  useEffect(() => {
    // Also when nothing is to be downloaded any more, so the progress bar never stays behind.
    setSyncing(false)
    setSyncProgress(0)
    if (!uid || !inputs) return

    let aborted = false
    const { lat, lng, methodId, asrMethod } = inputs
    const request = inputs
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() + 1

    // Always sync current year; also pre-fetch next year in November/December
    const years = [currentYear]
    if (currentMonth >= 11) years.push(currentYear + 1)

    // The current year comes first in the list; download from this month on.
    const allMonths = startingAt(years.flatMap((year) =>
      Array.from({ length: 12 }, (_, i) => ({ year, month: i + 1, key: monthKey(year, i + 1) })),
    ), currentMonth - 1)

    /** Adds days to what is shown, keeping those already loaded for these inputs. */
    const show = (days: Record<string, DayCache>) =>
      setCache((prev) => ({ key: inputsKey, days: prev.key === inputsKey ? { ...prev.days, ...days } : days }))

    async function ensureYears() {
      // Read all months in parallel — hits the browser's copy instantly when offline
      const storedMonths = await Promise.all(allMonths.map(({ key }) => readMonth(uid!, key)))
      if (aborted) return

      // Whatever is stored shows before any download, which may be slow or stall.
      show(storedDays(storedMonths, inputs!))

      for (let i = 0; i < allMonths.length; i++) {
        const { year, month, key } = allMonths[i]
        const stored = storedMonths[i]
        const usable = stored && matchesInputs(stored, inputs!) ? stored : null

        if (!usable || !sameZone(usable, inputs!) || Date.now() - usable.fetchedAt >= CACHE_TTL_MS) {
          setSyncing(true)
          try {
            const days = await fetchMonthCalendar(year, month, request)
            if (aborted) return
            const fetched: MonthCache = { days, fetchedAt: Date.now(), lat, lng, methodId, asrMethod }
            writeMonth(uid!, key, fetched)
            show(storedDays([fetched], inputs!))
          } catch {
            // Stale times are already shown. With none, try the same month from the previous year:
            // prayer times shift ~1-4 min/year, far better than a blank screen after a year offline.
            if (!usable?.days?.length) {
              const previous = await readMonth(uid!, monthKey(year - 1, month))
              if (aborted) return
              if (previous?.days?.length && matchesInputs(previous, inputs!)) show(storedDays([estimateFromPreviousYear(previous, year)], inputs!))
            }
          }
        }
        if (aborted) return
        setSyncProgress(i + 1)
      }

      setSyncing(false)
    }

    ensureYears()

    return () => { aborted = true }
  // inputsKey covers every field of inputs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputsKey, today, reconnects])

  const getTimingsForDate = useCallback(
    (date: Date): PrayerTimesResult | null => {
      const key = format(date, 'dd-MM-yyyy')
      const entry = cache.key === inputsKey ? cache.days[key] : undefined
      if (!entry) return null
      return { timings: entry.timings, hijri: entry.hijri, method: entry.method }
    },
    [cache, inputsKey],
  )

  return { getTimingsForDate, syncing, syncProgress, syncTotal }
}
