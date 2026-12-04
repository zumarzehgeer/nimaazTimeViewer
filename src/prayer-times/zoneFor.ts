import { fetchTimeZone } from './aladhan.ts'
import { isValidTimeZone } from './time.ts'
import type { LocationState } from '../types/index.ts'

/** The IANA time zone of a place, or null if it cannot be found out now. */
export async function zoneFor({ lat, lng }: LocationState, timeoutMs?: number): Promise<string | null> {
  try {
    const found = await fetchTimeZone(lat, lng, timeoutMs)
    return isValidTimeZone(found) ? found : null
  } catch {
    return null
  }
}
