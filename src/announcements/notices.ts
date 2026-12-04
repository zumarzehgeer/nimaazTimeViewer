import type { ScheduledNotice } from '../types/index.ts'
import { dayKey } from '../prayer-times/prayers.ts'

export const MAX_NOTICES = 30
export const MAX_NOTICE_LENGTH = 200
/** A janazah notice with a time stays this long after it, then disappears. */
export const JANAZAH_LINGER_MINUTES = 60

const DAY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export function cleanNotices(stored: unknown): ScheduledNotice[] {
  if (!Array.isArray(stored)) return []
  const result: ScheduledNotice[] = []
  for (const item of stored) {
    if (!item || typeof item !== 'object') continue
    const { id, kind, text, from, until, time, place } = item as Record<string, unknown>
    if (typeof id !== 'string' || (kind !== 'notice' && kind !== 'janazah') || typeof text !== 'string' || !text.trim()) continue
    if (typeof from !== 'string' || !DAY.test(from) || typeof until !== 'string' || !DAY.test(until) || from > until) continue
    const notice: ScheduledNotice = { id, kind, text: text.trim().slice(0, MAX_NOTICE_LENGTH), from, until }
    if (kind === 'janazah') {
      if (typeof time === 'string' && TIME.test(time)) notice.time = time
      if (typeof place === 'string' && place.trim()) notice.place = place.trim().slice(0, MAX_NOTICE_LENGTH)
    }
    result.push(notice)
  }
  return result.sort((a, b) => a.from.localeCompare(b.from)).slice(-MAX_NOTICES)
}

export type NoticeStatus = 'upcoming' | 'showing' | 'expired'

/** Where a notice stands on the mosque's clock. */
export function noticeStatus(notice: ScheduledNotice, now: Date): NoticeStatus {
  const today = dayKey(now)
  if (today < notice.from) return 'upcoming'
  if (today > notice.until) return 'expired'
  if (notice.kind === 'janazah' && notice.time && today === notice.until) {
    const [h, m] = notice.time.split(':').map(Number)
    if (now.getHours() * 60 + now.getMinutes() >= h * 60 + m + JANAZAH_LINGER_MINUTES) return 'expired'
  }
  return 'showing'
}

export function activeNotices(notices: ScheduledNotice[] | undefined, now: Date) {
  const showing = (notices ?? []).filter((n) => noticeStatus(n, now) === 'showing')
  return { ticker: showing.filter((n) => n.kind === 'notice').map((n) => n.text), janazah: showing.filter((n) => n.kind === 'janazah') }
}
