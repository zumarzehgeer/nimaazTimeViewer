import test from 'node:test'
import assert from 'node:assert/strict'
import { hijriDate, hijriWithOffset } from '../../src/prayer-times/calculate.ts'
import { upgradeSettings } from '../../src/settings/settings.ts'

test('no offset shows the Umm al-Qura date', () => {
  assert.deepEqual(hijriWithOffset(new Date(2027, 0, 1), 0), hijriDate(new Date(2027, 0, 1)))
  assert.equal(hijriWithOffset(new Date(2027, 0, 1), 0)?.date, '23-07-1448')
})

test('an offset moves the date across month ends but keeps the real weekday', () => {
  // 8 February 2027 is 1 Ramadan 1448 by Umm al-Qura, a Monday.
  const firstOfRamadan = new Date(2027, 1, 8)
  assert.equal(hijriWithOffset(firstOfRamadan, 0)?.date, '01-09-1448')
  const behind = hijriWithOffset(firstOfRamadan, -1)!
  assert.equal(behind.date, '30-08-1448')
  assert.equal(behind.month.en, 'Shaʿbān')
  assert.equal(behind.weekday.en, 'Al Athnayn')
  assert.equal(hijriWithOffset(firstOfRamadan, 2)?.date, '03-09-1448')
})

test('stored offsets are whole days from −2 to +2', () => {
  assert.equal(upgradeSettings({}).hijriOffset, 0)
  assert.equal(upgradeSettings({ hijriOffset: -1 }).hijriOffset, -1)
  assert.equal(upgradeSettings({ hijriOffset: 7 }).hijriOffset, 2)
  assert.equal(upgradeSettings({ hijriOffset: '1' }).hijriOffset, 0)
})
