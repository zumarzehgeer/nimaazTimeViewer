import type { EidAnnouncement } from '../types/index.ts'
import { dayKey } from '../prayer-times/prayers.ts'

export const EID_NAMES = ['Eid al-Fitr', 'Eid al-Adha'] as const
export const MAX_EID_TIMES = 6
const DAY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** Valid announcements only: a name, an Eid date, 1–6 jamaat times in order, a start no later than Eid. */
export function cleanEidAnnouncements(stored: unknown): EidAnnouncement[] {
  if (!Array.isArray(stored)) return []
  const result: EidAnnouncement[] = []
  for (const item of stored) {
    if (!item || typeof item !== 'object') continue
    const { id, name, date, times, note, showFrom } = item as Record<string, unknown>
    if (typeof id !== 'string' || typeof name !== 'string' || !name.trim()) continue
    if (typeof date !== 'string' || !DAY.test(date) || typeof showFrom !== 'string' || !DAY.test(showFrom) || showFrom > date) continue
    const valid = Array.isArray(times) ? [...new Set(times.filter((t): t is string => typeof t === 'string' && TIME.test(t)))].sort() : []
    if (valid.length === 0) continue
    const announcement: EidAnnouncement = { id, name: name.trim(), date, times: valid.slice(0, MAX_EID_TIMES), showFrom }
    if (typeof note === 'string' && note.trim()) announcement.note = note.trim()
    result.push(announcement)
  }
  return result.sort((a, b) => a.date.localeCompare(b.date))
}

/** Announcements to show on a date (the mosque's clock): from showFrom through the Eid day. */
export function activeEidAnnouncements(list: EidAnnouncement[] | undefined, date: Date): EidAnnouncement[] {
  const today = dayKey(date)
  return (list ?? []).filter((eid) => eid.showFrom <= today && today <= eid.date)
}

/** Whole days from a date to the Eid day (0 on the day). */
export function daysUntil(eid: EidAnnouncement, date: Date) {
  const [y, m, d] = eid.date.split('-').map(Number)
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86_400_000)
}
