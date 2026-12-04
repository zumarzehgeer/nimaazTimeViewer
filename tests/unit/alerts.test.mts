import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanAlerts, prayerAlert } from '../../src/display/alerts.ts'

const on = { enabled: true, adhanMinutes: 2, silenceMinutes: 10 }
const prayers = [
  { key: 'Dhuhr', name: 'Dhuhr', time: '12:30', iqamahTime: '12:45' },
  { key: 'Maghrib', name: 'Maghrib', time: '17:45', iqamahTime: '17:46' },
  { key: 'Isha', name: 'Isha', time: '23:55', iqamahTime: '00:10' },
]
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 4, h, m, s)
const read = (d: Date) => { const a = prayerAlert(prayers, d, on); return a && `${a.prayer.key} ${a.phase} ${a.toIqamah}` }

test('adhan, then the wait for iqamah, then silence, then the normal display', () => {
  assert.equal(read(at(12, 29, 59)), null)
  assert.equal(read(at(12, 30)), 'Dhuhr adhan 900')
  assert.equal(read(at(12, 31, 59)), 'Dhuhr adhan 781')
  assert.equal(read(at(12, 32)), 'Dhuhr iqamah 780')
  assert.equal(read(at(12, 44, 59)), 'Dhuhr iqamah 1')
  assert.equal(read(at(12, 45)), 'Dhuhr silence 0')
  assert.equal(read(at(12, 54, 59)), 'Dhuhr silence 0')
  assert.equal(read(at(12, 55)), null)
})

test('a short wait cuts the adhan screen, and an iqamah after midnight is counted down to', () => {
  assert.equal(read(at(17, 45, 30)), 'Maghrib adhan 30')
  assert.equal(read(at(17, 46)), 'Maghrib silence 0')
  assert.equal(read(at(0, 5)), 'Isha iqamah 300')
  assert.equal(read(at(0, 15)), 'Isha silence 0')
})

test('off unless turned on; stored values are kept within limits', () => {
  assert.equal(prayerAlert(prayers, at(12, 30), cleanAlerts(undefined)), null)
  assert.deepEqual(cleanAlerts({ enabled: true, adhanMinutes: 99, silenceMinutes: -3 }), { enabled: true, adhanMinutes: 10, silenceMinutes: 0 })
  assert.equal(prayerAlert([{ key: 'x', name: 'x', time: '10:00', iqamahTime: null }], at(10, 2), on), null)
})
