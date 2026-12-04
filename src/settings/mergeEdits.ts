import type { MosqueSettings } from '../types/index.ts'

// Settings forms are edited while the account may change on another device. Saving applies only
// what was edited in the form, on top of the settings as they are now.

/** Taken as one value: half of one choice and half of another would mean nothing. */
const WHOLE = new Set(['location', 'pinnedHadith', 'ramadan'])

type Plain = Record<string, unknown>
export const isPlain = (value: unknown): value is Plain => typeof value === 'object' && value !== null && !Array.isArray(value)

export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => same(item, b[i]))
  if (!isPlain(a) || !isPlain(b)) return false
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]))
}

function merge(base: unknown, edited: unknown, latest: unknown, key = ''): unknown {
  if (same(base, edited)) return latest
  if (same(base, latest) || WHOLE.has(key) || !isPlain(base) || !isPlain(edited) || !isPlain(latest)) return edited
  const result: Plain = {}
  for (const name of new Set([...Object.keys(edited), ...Object.keys(latest)])) {
    const value = merge(base[name], edited[name], latest[name], name)
    if (value !== undefined) result[name] = value
  }
  return result
}

/** base: the settings the form started from; edited: the form; latest: the account's settings now. */
export function mergeEdits(base: MosqueSettings, edited: MosqueSettings, latest: MosqueSettings): MosqueSettings {
  return merge(base, edited, latest) as MosqueSettings
}
