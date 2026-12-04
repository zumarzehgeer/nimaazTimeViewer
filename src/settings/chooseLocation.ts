import { zoneFor } from '../prayer-times/zoneFor.ts'
import type { LocationState, MosqueSettings } from '../types/index.ts'

type Update = (updater: (prev: MosqueSettings) => MosqueSettings) => void

/**
 * Takes a newly chosen location, and then the time zone found for it. The old zone is dropped at once,
 * since it may belong to another country; a zone chosen meanwhile, or a later location, is left alone.
 */
export async function chooseLocation(location: LocationState, update: Update, find = zoneFor) {
  update((prev) => ({ ...prev, location, timeZone: null }))
  const timeZone = await find(location)
  if (timeZone) update((prev) => (prev.location === location && prev.timeZone === null ? { ...prev, timeZone } : prev))
}
