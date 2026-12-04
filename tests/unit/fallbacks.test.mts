import test from 'node:test'
import assert from 'node:assert/strict'
import { setManualTime, withoutUndefined } from '../../src/settings/settings.ts'
import { estimateFromPreviousYear, matchesInputs } from '../../src/prayer-times/monthCache.ts'
import type { MonthCache } from '../../src/types/index.ts'

const month: MonthCache = {
  lat: 34.08, lng: 74.8, methodId: null, fetchedAt: 0,
  days: [{ date: '15-01-2026', timings: { Fajr: '06:00', Sunrise: '07:30', Dhuhr: '12:30', Asr: '15:15', Maghrib: '17:45', Isha: '19:10' },
    hijri: { date: '', day: '26', weekday: { en: '', ar: '' }, month: { number: 7, en: 'Rajab', ar: '' }, year: '1447' }, method: 'Karachi' }],
}

test('clearing a manual time removes the field and then the empty prayer', () => {
  const both = { Fajr: { adhan: '05:40', iqamah: '06:10' } }
  const one = setManualTime(both, 'Fajr', 'adhan', '')
  assert.deepStrictEqual(one, { Fajr: { iqamah: '06:10' } })
  assert.deepStrictEqual(setManualTime(one, 'Fajr', 'iqamah', ''), {})
  assert.deepStrictEqual(both, { Fajr: { adhan: '05:40', iqamah: '06:10' } })
})
test('documents are cleaned of undefined before saving', () => {
  assert.deepStrictEqual(withoutUndefined({ manualTimes: { Fajr: { adhan: undefined, iqamah: '06:10' } }, methodId: null }),
    { manualTimes: { Fajr: { iqamah: '06:10' } }, methodId: null })
})
test('cached months are rejected after a location, method or Asr change', () => {
  const inputs = { lat: 34.08, lng: 74.8, methodId: null, asrMethod: 'standard' as const }
  assert.equal(matchesInputs(month, inputs), true, 'months cached before the Asr setting are standard')
  assert.equal(matchesInputs(month, { ...inputs, lat: 31.5 }), false)
  assert.equal(matchesInputs(month, { ...inputs, methodId: 1 }), false)
  assert.equal(matchesInputs(month, { ...inputs, asrMethod: 'hanafi' }), false)
  assert.equal(matchesInputs({ ...month, asrMethod: 'hanafi' }, { ...inputs, asrMethod: 'hanafi' }), true)
})
test('a previous-year estimate is labelled and carries no Hijri date', () => {
  const [day] = estimateFromPreviousYear(month, 2027).days
  assert.equal(day.date, '15-01-2027')
  assert.equal(day.hijri, null)
  assert.match(day.method, /estimated from last year/)
})
