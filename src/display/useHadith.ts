import { useState, useEffect, useRef, useCallback } from 'react'
import { cacheHadith, cachedHadith, hadithKey } from './hadithCache'
import { keepCurrent } from './keepCurrent'
import type { DisplayHadith, HadithCollection, PinnedHadith } from '../types'
import { getRotationSlot, pickHadithTarget, fetchHadith } from './hadith'

interface UseHadithOptions {
  enabled: boolean
  rotationIntervalMinutes: number
  enabledCollections: HadithCollection[]
  apiKey: string
  pinnedHadith: PinnedHadith | null
}

interface UseHadithReturn {
  hadith: DisplayHadith | null
  loading: boolean
  isTransitioning: boolean
}

export function useHadith(options: UseHadithOptions): UseHadithReturn {
  const { enabled, rotationIntervalMinutes, enabledCollections, apiKey, pinnedHadith } = options

  const [hadith, setHadith] = useState<DisplayHadith | null>(null)
  const [loading, setLoading] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const fade = useRef<ReturnType<typeof setTimeout>>()
  const collectionsKey = [...enabledCollections].sort().join(',')
  const pinnedKey = pinnedHadith ? hadithKey(pinnedHadith.collection, pinnedHadith.hadithNumber) : null

  const apply = useCallback((next: DisplayHadith | null) => {
    if (!next) return
    clearTimeout(fade.current)
    setIsTransitioning(true)
    fade.current = setTimeout(() => {
      setHadith(next)
      setIsTransitioning(false)
    }, 300)
  }, [])

  useEffect(() => {
    if (!enabled || !apiKey) return
    const stop = keepCurrent({
      // The pinned hadith, or the one for this rotation slot.
      target: () => {
        if (pinnedHadith) return pinnedHadith
        const now = new Date()
        return pickHadithTarget(now, getRotationSlot(now, rotationIntervalMinutes), enabledCollections)
      },
      key: ({ collection, hadithNumber }) => hadithKey(collection, hadithNumber),
      load: async ({ collection, hadithNumber }) => {
        const key = hadithKey(collection, hadithNumber)
        const cached = cachedHadith(sessionStorage, key)
        if (cached) return cached
        setLoading(true)
        try {
          const result = await fetchHadith(collection, hadithNumber, apiKey)
          if (!result.english) return null // nothing to show for this number
          cacheHadith(sessionStorage, key, result)
          return result
        } finally {
          setLoading(false)
        }
      },
      show: apply,
    })
    return () => { stop(); setLoading(false) }
    // pinnedKey and collectionsKey stand for the objects, which are new on every settings change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, apiKey, pinnedKey, rotationIntervalMinutes, collectionsKey, apply])

  useEffect(() => {
    if (!enabled) {
      clearTimeout(fade.current)
      setHadith(null)
      setIsTransitioning(false)
    }
  }, [enabled])

  return { hadith, loading, isTransitioning }
}
