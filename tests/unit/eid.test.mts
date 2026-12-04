import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activeEidAnnouncements, cleanEidAnnouncements, daysUntil } from '../../src/announcements/eid.ts'
import { upgradeSettings } from '../../src/settings/settings.ts'

const eid = { id: 'a', name: 'Eid al-Adha', date: '2027-05-16', times: ['09:00', '07:30'], showFrom: '2027-05-10' }

test('stored Eid announcements are cleaned: times sorted, invalid entries dropped', () => {
  const cleaned = cleanEidAnnouncements([
    eid,
    { ...eid, id: 'b', times: ['25:00'] },
    { ...eid, id: 'c', showFrom: '2027-05-17' },
    { ...eid, id: 'd', name: '  ' },
    { ...eid, id: 'e', date: '16/05/2027' },
    { ...eid, id: 'f', times: ['08:00', '08:00', 'x'], note: '  Main hall ' },
    'junk',
  ])
  assert.deepEqual(cleaned.map((e) => e.id), ['a', 'f'])
  assert.deepEqual(cleaned[0].times, ['07:30', '09:00'])
  assert.deepEqual(cleaned[1].times, ['08:00'])
  assert.equal(cleaned[1].note, 'Main hall')
  assert.deepEqual(cleanEidAnnouncements(undefined), [])
})

test('an Eid announcement shows from its first day through Eid day', () => {
  const at = (d: number) => activeEidAnnouncements([eid], new Date(2027, 4, d, 23, 59)).length
  assert.equal(at(9), 0)
  assert.equal(at(10), 1)
  assert.equal(at(16), 1)
  assert.equal(at(17), 0)
  assert.equal(daysUntil(eid, new Date(2027, 4, 15, 22)), 1)
  assert.equal(daysUntil(eid, new Date(2027, 4, 16, 6)), 0)
})

test('older settings get an empty Eid list', () => {
  assert.deepEqual(upgradeSettings({ mosqueName: 'Old' }).eidAnnouncements, [])
})
