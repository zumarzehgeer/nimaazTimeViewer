import type { ManualPrayerTime } from '../types/index.ts'

/** Sets or clears one manual time. Cleared fields are removed, never stored as undefined. */
export function setManualTime(
  manualTimes: Record<string, ManualPrayerTime> | undefined,
  prayer: string,
  field: keyof ManualPrayerTime,
  value: string,
): Record<string, ManualPrayerTime> {
  const next = { ...manualTimes }
  const entry: ManualPrayerTime = { ...next[prayer] }
  if (value) entry[field] = value
  else delete entry[field]
  if (entry.adhan || entry.iqamah) next[prayer] = entry
  else delete next[prayer]
  return next
}

/** Firestore rejects undefined anywhere in a document. */
export function withoutUndefined<T extends object>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
