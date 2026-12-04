import { zoneFor } from '../prayer-times/zoneFor.ts'
import type { LocationState, MosqueSettings } from '../types/index.ts'

export type SettingsUpdate = (updater: (prev: MosqueSettings) => MosqueSettings) => void

const ZONE_WAIT_MS = 8000

// By value: stored settings come back from the account as new objects.
const samePlace = (a: LocationState | null, b: LocationState) => a?.lat === b.lat && a.lng === b.lng

/**
 * Takes a newly chosen location, then the time zone found for it, unless another location has been
 * chosen meanwhile. Until then, or if none is found, the zone stays as it was. Returns whether one was found.
 */
export async function chooseLocation(location: LocationState, update: SettingsUpdate, find = zoneFor) {
  update((prev) => ({ ...prev, location }))
  const timeZone = await find(location, ZONE_WAIT_MS)
  if (timeZone) update((prev) => (samePlace(prev.location, location) ? { ...prev, timeZone } : prev))
  return timeZone !== null
}
