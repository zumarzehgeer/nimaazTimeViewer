import type { DisplayHadith } from '../types/index.ts'

const PREFIX = 'hadith-'
export const MAX_CACHED_HADITH = 40

export const hadithKey = (collection: string, number: number) => `${PREFIX}${collection}-${number}`

export function cachedHadith(storage: Storage, key: string): DisplayHadith | null {
  try {
    const stored = storage.getItem(key)
    return stored ? JSON.parse(stored) as DisplayHadith : null
  } catch {
    return null
  }
}

/** Keeps a limited number: a screen rotating hadith for months must not fill the browser's storage. */
export function cacheHadith(storage: Storage, key: string, hadith: DisplayHadith) {
  try {
    const kept = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((name): name is string => name !== null && name.startsWith(PREFIX))
    if (kept.length >= MAX_CACHED_HADITH) kept.forEach((name) => storage.removeItem(name))
    storage.setItem(key, JSON.stringify(hadith))
  } catch { /* shown without being kept */ }
}
