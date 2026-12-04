import { useState, useEffect, useCallback } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { format } from 'date-fns'
import { db } from '../firebase'
import { fetchMonthCalendar } from '../services/aladhan'
import { estimateFromPreviousYear, matchesInputs } from '../lib/monthCache'
import type { CalculationInputs, DayCache, MonthCache } from '../types'
import type { PrayerTimesResult } from '../services/aladhan'

const FAILED_MONTHS_KEY = 'nimaaz-failed-months'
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

function loadFailedMonths(): Set<string> {
  try {
    const stored = localStorage.getItem(FAILED_MONTHS_KEY)
    return stored ? new Set(JSON.parse(stored)) : new Set()
  } catch {
    return new Set()
  }
}

function saveFailedMonths(failed: Set<string>) {
  localStorage.setItem(FAILED_MONTHS_KEY, JSON.stringify([...failed]))
}

export function usePrayerCache(
  uid: string | null,
  inputs: CalculationInputs | null,
): UsePrayerCacheReturn {
  const inputsKey = `${uid}|${inputs?.lat}|${inputs?.lng}|${inputs?.methodId}|${inputs?.asrMethod}`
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
    if (!uid || !inputs) return

    let aborted = false
    const { lat, lng, methodId, asrMethod } = inputs
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() + 1

    // Always sync current year; also pre-fetch next year in November/December
    const years = [currentYear]
    if (currentMonth >= 11) years.push(currentYear + 1)

    setSyncing(false)
    setSyncProgress(0)

    const failedMonths = loadFailedMonths()

    const allMonths = years.flatMap((year) =>
      Array.from({ length: 12 }, (_, i) => ({ year, month: i + 1, key: monthKey(year, i + 1) })),
    )
    const docRefs = allMonths.map(({ key }) => doc(db, 'users', uid, 'prayerCache', key))

    async function ensureYears() {
      const newCache: Record<string, DayCache> = {}
      let completed = 0

      // Fetch all Firestore docs in parallel — hits IndexedDB cache instantly when offline
      const snaps = await Promise.all(docRefs.map((ref) => getDoc(ref).catch(() => null)))

      if (aborted) return

      for (let i = 0; i < allMonths.length; i++) {
        if (aborted) return

        const { year, month, key } = allMonths[i]
        const snap = snaps[i]
        let monthData: MonthCache | null = null
        let staleData: MonthCache | null = null

        if (snap?.exists()) {
          const stored = snap.data() as MonthCache
          const fresh = Date.now() - stored.fetchedAt < CACHE_TTL_MS
          if (matchesInputs(stored, { lat, lng, methodId, asrMethod })) {
            if (fresh) {
              monthData = stored
              failedMonths.delete(key)
            } else if (stored.days?.length) {
              staleData = stored // keep as offline fallback if refresh fails
            }
          }
        }

        if (!monthData) {
          setSyncing(true)

          try {
            const days = await fetchMonthCalendar(year, month, { lat, lng, methodId, asrMethod })
            monthData = { days, fetchedAt: Date.now(), lat, lng, methodId, asrMethod }
            // Queues to IndexedDB if offline, syncs when back online
            setDoc(docRefs[i], monthData).catch(console.error)
            failedMonths.delete(key)
          } catch {
            if (staleData) {
              monthData = staleData // serve stale times rather than nothing
            } else {
              // Last resort: try the same month from the previous year.
              // Prayer times shift ~1-4 min/year — approximate but far better
              // than a blank screen after a full year offline.
              const prevYearRef = doc(db, 'users', uid!, 'prayerCache', monthKey(year - 1, month))
              try {
                const prevSnap = await getDoc(prevYearRef)
                if (prevSnap.exists()) {
                  const prevData = prevSnap.data() as MonthCache
                  if (prevData.days?.length && matchesInputs(prevData, { lat, lng, methodId, asrMethod })) {
                    monthData = estimateFromPreviousYear(prevData, year)
                  }
                }
              } catch { /* ignore — truly no data available */ }

              if (!monthData) {
                failedMonths.add(key)
                completed++
                setSyncProgress(completed)
                continue
              }
            }
          }
        }

        for (const day of monthData.days) {
          newCache[day.date] = day
        }
        completed++
        setSyncProgress(completed)
      }

      saveFailedMonths(failedMonths)

      if (!aborted) {
        // Keep days already loaded for these inputs if this pass could not replace them.
        setCache((prev) => ({ key: inputsKey, days: prev.key === inputsKey ? { ...prev.days, ...newCache } : newCache }))
        setSyncing(false)
      }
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
