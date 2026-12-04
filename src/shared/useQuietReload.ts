import { useEffect } from 'react'
import type { PrayerEntry } from '../types'
import { isQuietMoment } from './updates'
import { useUpdateReady } from './useUpdateReady'

/** Loads a new version once it is allowed and no adhan or iqamah is near. */
export function useQuietReload(allowed: boolean, instant: Date, now: Date, prayers: PrayerEntry[]) {
  const updateReady = useUpdateReady()
  const minute = Math.floor(instant.getTime() / 60_000)
  useEffect(() => {
    if (updateReady && allowed && isQuietMoment(now, prayers)) window.location.reload()
  }, [updateReady, allowed, minute]) // eslint-disable-line react-hooks/exhaustive-deps
}
