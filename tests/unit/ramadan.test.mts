import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanRamadan, countdownTo, ramadanDisplay } from '../../src/announcements/ramadan.ts'
import type { HijriDate, PrayerEntry, RamadanSettings } from '../../src/types/index.ts'

const hijri = (month: number, day: number): HijriDate => ({ date: '', day: String(day), weekday: { en: '', ar: '' }, month: { number: month, en: '', ar: '' }, year: '1448' })
const list = (fajr: string, maghrib: string): PrayerEntry[] => [
  { key: 'Fajr', name: 'Fajr', time: fajr, iqamahTime: null },
  { key: 'Maghrib', name: 'Maghrib', time: maghrib, iqamahTime: null },
  { key: 'Isha', name: 'Isha', time: '19:30', iqamahTime: '19:45' },
]
const date = new Date(2027, 1, 10)
const tomorrow = new Date(2027, 1, 11)
const base = (settings: Partial<RamadanSettings>, now: Date, today: HijriDate | null, next: HijriDate | null) => ramadanDisplay({
  settings: { mode: 'auto', sehriMarginMinutes: 0, ...settings }, now, date, tomorrow,
  hijri: today, tomorrowHijri: next, prayers: list('05:40', '18:05'), tomorrowPrayers: list('05:39', '18:06'),
})
const at = (h: number, m: number) => new Date(2027, 1, 10, h, m)

test('outside Ramadan nothing is shown unless the mode is on', () => {
  assert.equal(base({}, at(12, 0), hijri(8, 10), hijri(8, 11)), null)
  assert.equal(base({ mode: 'off' }, at(12, 0), hijri(9, 3), hijri(9, 4)), null)
  assert.equal(base({ mode: 'on' }, at(12, 0), hijri(8, 10), hijri(8, 11))?.day, null)
})

test('during a Ramadan day: sehri, then iftar, then tomorrow\'s sehri', () => {
  const before = base({ sehriMarginMinutes: 10 }, at(4, 0), hijri(9, 3), hijri(9, 4))!
  assert.equal(before.day, 3)
  assert.equal(before.sehriEnds, '05:30')
  assert.deepEqual([before.next?.label, before.next?.isTomorrow], ['Sehri ends', false])
  assert.equal(countdownTo(before.next!.at, at(4, 0)), '01:30:00')

  const day = base({}, at(12, 0), hijri(9, 3), hijri(9, 4))!
  assert.deepEqual([day.next?.label, day.iftar, countdownTo(day.next!.at, at(12, 0))], ['Iftar', '18:05', '06:05:00'])

  const evening = base({}, at(19, 0), hijri(9, 3), hijri(9, 4))!
  assert.deepEqual([evening.next?.label, evening.next?.isTomorrow, evening.sehriEnds], ['Sehri ends', true, '05:39'])
})

test('the eve of the first day shows the first sehri from Maghrib', () => {
  assert.equal(base({}, at(17, 0), hijri(8, 29), hijri(9, 1)), null)
  const eve = base({ taraweehTime: '20:30' }, at(18, 30), hijri(8, 29), hijri(9, 1))!
  assert.deepEqual([eve.day, eve.next?.label, eve.sehriEnds, eve.taraweeh], [null, 'Sehri ends', '05:39', '20:30'])
})

test('after iftar on the last day there is no next sehri and no taraweeh', () => {
  const last = base({ taraweehAfterIsha: 15 }, at(19, 0), hijri(9, 30), hijri(10, 1))!
  assert.equal(last.next, null)
  assert.equal(last.taraweeh, null)
  assert.equal(base({ taraweehAfterIsha: 15 }, at(19, 0), hijri(9, 29), hijri(9, 30))!.taraweeh, '20:00')
})

test('stored Ramadan settings are cleaned', () => {
  assert.deepEqual(cleanRamadan(undefined), { mode: 'auto', sehriMarginMinutes: 0 })
  assert.deepEqual(cleanRamadan({ mode: 'on', sehriMarginMinutes: 99, taraweehTime: '20:30', taraweehAfterIsha: 10 }), { mode: 'on', sehriMarginMinutes: 30, taraweehTime: '20:30' })
  assert.deepEqual(cleanRamadan({ mode: 'x', sehriMarginMinutes: 2.5, taraweehAfterIsha: 15 }), { mode: 'auto', sehriMarginMinutes: 0, taraweehAfterIsha: 15 })
})
