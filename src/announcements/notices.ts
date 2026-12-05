import type { ScheduledNotice } from '../types/index.ts'
import { dayKey } from '../prayer-times/prayers.ts'
import { CLOCK_TIME as TIME, DAY_KEY as DAY, minutesOf } from '../shared/clock.ts'

export const MAX_NOTICES = 30
export const MAX_NOTICE_LENGTH = 200
/** A janazah notice with a time stays this long after it, then disappears. */
export const JANAZAH_LINGER_MINUTES = 60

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

function dayAfter(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + 1))
}

export type NoticeStatus = 'upcoming' | 'showing' | 'expired'

/** Where a notice stands on the mosque's clock. */
export function noticeStatus(notice: ScheduledNotice, now: Date): NoticeStatus {
  const today = dayKey(now)
  if (today < notice.from) return 'upcoming'
  if (notice.kind === 'janazah' && notice.time && today >= notice.until) {
    // Counted from the start of the prayer's day: a late prayer lingers past midnight.
    const days = today === notice.until ? 0 : today === dayAfter(notice.until) ? 1 : 2
    return days * 1440 + now.getHours() * 60 + now.getMinutes() < minutesOf(notice.time) + JANAZAH_LINGER_MINUTES ? 'showing' : 'expired'
  }
  return today > notice.until ? 'expired' : 'showing'
}

export function activeNotices(notices: ScheduledNotice[] | undefined, now: Date) {
  const showing = (notices ?? []).filter((n) => noticeStatus(n, now) === 'showing')
  return { ticker: showing.filter((n) => n.kind === 'notice').map((n) => n.text), janazah: showing.filter((n) => n.kind === 'janazah') }
}
