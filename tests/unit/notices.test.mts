import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activeNotices, cleanNotices, noticeStatus } from '../../src/announcements/notices.ts'
import { upgradeSettings } from '../../src/settings/settings.ts'
import type { ScheduledNotice } from '../../src/types/index.ts'

const notice: ScheduledNotice = { id: 'a', kind: 'notice', text: 'Class', from: '2026-12-05', until: '2026-12-07' }
const janazah: ScheduledNotice = { id: 'b', kind: 'janazah', text: 'Brother A', from: '2026-12-04', until: '2026-12-05', time: '14:00' }
const at = (d: number, h = 12, m = 0) => new Date(2026, 11, d, h, m)

test('a notice shows from its first day to the end of its last day', () => {
  assert.deepEqual([4, 5, 7, 8].map((d) => noticeStatus(notice, at(d, d === 7 ? 23 : 12))), ['upcoming', 'showing', 'showing', 'expired'])
})

test('a janazah notice disappears an hour after the prayer', () => {
  assert.equal(noticeStatus(janazah, at(4, 23)), 'showing')
  assert.equal(noticeStatus(janazah, at(5, 14, 59)), 'showing')
  assert.equal(noticeStatus(janazah, at(5, 15, 0)), 'expired')
  assert.equal(noticeStatus({ ...janazah, time: undefined }, at(5, 23)), 'showing')
  assert.deepEqual(activeNotices([notice, janazah], at(5)), { ticker: ['Class'], janazah: [janazah] })
})

test('stored notices are cleaned and older settings have none', () => {
  assert.deepEqual(cleanNotices([notice, { ...notice, id: 'x', until: '2026-12-01' }, { ...notice, text: ' ' }, { ...janazah, time: 'soon' }, null]).map((n) => [n.id, n.time]), [['b', undefined], ['a', undefined]])
  assert.deepEqual(upgradeSettings({}).scheduledNotices, [])
})
