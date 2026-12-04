import type { MosqueSettings } from '../types/index.ts'
import { isPlain, same } from './mergeEdits.ts'

// A save sends only what changed. A screen that was offline for weeks must not put back the rest
// as it last saw it, over changes made from a phone meanwhile.

/** Maps whose entries are independent of each other, so they are sent one entry at a time. */
const BY_ENTRY = new Set(['adjustments', 'iqamahOffsets', 'manualTimes'])

export interface SettingsChange {
  path: string[]
  /** undefined: remove it */
  value: unknown
}

export function settingsChanges(before: MosqueSettings, after: MosqueSettings): SettingsChange[] {
  const compare = (base: unknown, next: unknown, path: string[]): SettingsChange[] => {
    if (same(base, next)) return []
    if (path.length === 1 && BY_ENTRY.has(path[0]) && isPlain(base) && isPlain(next)) return entries(base, next, path)
    return [{ path, value: next }]
  }
  const entries = (base: object, next: object, path: string[]) => [...new Set([...Object.keys(base), ...Object.keys(next)])]
    .flatMap((key) => compare((base as Record<string, unknown>)[key], (next as Record<string, unknown>)[key], [...path, key]))
  return entries(before, after, [])
}
