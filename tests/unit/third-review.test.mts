// Faults found by the review of the whole application.
import test from 'node:test'
import assert from 'node:assert/strict'
import { clockText } from '../../src/shared/format.ts'
import { noticeStatus } from '../../src/announcements/notices.ts'
import { nextHoliday } from '../../src/prayer-times/holidays.ts'
import type { ScheduledNotice } from '../../src/types/index.ts'

test('the running clock reads the wall clock given to it, also for an hour the device skips', () => {
  const wall = new Date(2027, 2, 14, 3, 30, 5)
  wall.getHours = () => 2 // as wallClock does where the device's own clocks have sprung forward
  assert.deepEqual(clockText(wall), { time: '02:30:05', period: 'AM' })
  assert.deepEqual(clockText(new Date(2027, 0, 1, 0, 5, 9)), { time: '12:05:09', period: 'AM' })
  assert.deepEqual(clockText(new Date(2027, 0, 1, 13, 0, 0)), { time: '01:00:00', period: 'PM' })
})

test('a late janazah stays an hour after the prayer, across midnight', () => {
  const notice: ScheduledNotice = { id: 'a', kind: 'janazah', text: 'A', from: '2026-12-31', until: '2026-12-31', time: '23:30' }
  assert.equal(noticeStatus(notice, new Date(2026, 11, 31, 23, 59)), 'showing')
  assert.equal(noticeStatus(notice, new Date(2027, 0, 1, 0, 29)), 'showing')
  assert.equal(noticeStatus(notice, new Date(2027, 0, 1, 0, 30)), 'expired')
  assert.equal(noticeStatus(notice, new Date(2027, 0, 2, 0, 0)), 'expired')
  assert.equal(noticeStatus({ ...notice, time: '12:00' }, new Date(2027, 0, 1, 0, 0)), 'expired')
})

test('a night is announced for the evening it begins on', () => {
  // 27 Rajab 1448 is 5 January 2027, so its night begins at Maghrib on the 4th.
  assert.deepEqual(nextHoliday(new Date(2027, 0, 3), 0), { name: 'Lailat-ul-Miraj', daysUntil: 1, night: true })
  assert.deepEqual(nextHoliday(new Date(2027, 0, 4), 0), { name: 'Lailat-ul-Miraj', daysUntil: 0, night: true })
  assert.notEqual(nextHoliday(new Date(2027, 0, 5), 0)?.name, 'Lailat-ul-Miraj')
})
