import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { automaticMethod, calculateDay, CALCULATION_METHODS, formatTime, hijriDate } from '../../src/prayer-times/calculate.ts'

// AlAdhan's published calendars, fetched by tests/unit/fixtures/fetch-aladhan-reference.mjs: a full year for
// Srinagar with both Asr methods, and a month or two for every other kind of method.
const reference = JSON.parse(readFileSync(new URL('./fixtures/aladhan-reference.json', import.meta.url), 'utf8')) as {
  keys: string[]
  cases: { name: string; lat: number; lng: number; methodId: number | null; asrMethod: 'standard' | 'hanafi'; timezone: string; methodName: string; days: Record<string, string> }[]
}
const minutes = (time: string) => { const [h, m] = time.split(':').map(Number); return h * 60 + m }
const difference = (a: string, b: string) => ((minutes(a) - minutes(b) + 720 + 1440) % 1440) - 720

function compare(c: (typeof reference.cases)[number]) {
  const exact: Record<string, number> = {}
  const offByMore: string[] = []
  let hijriMismatches = 0
  for (const [date, line] of Object.entries(c.days)) {
    const [d, m, y] = date.split('-').map(Number)
    const values = line.split(' ')
    const day = calculateDay(new Date(y, m - 1, d), c, c.timezone)
    reference.keys.forEach((key, i) => {
      const diff = difference(day.timings[key], values[i])
      if (diff === 0) exact[key] = (exact[key] ?? 0) + 1
      if (Math.abs(diff) > 1) offByMore.push(`${date} ${key}: ${day.timings[key]} vs ${values[i]}`)
    })
    if (day.hijri?.date !== values[reference.keys.length]) hijriMismatches++
  }
  return { exact, offByMore, hijriMismatches, days: Object.keys(c.days).length }
}

for (const c of reference.cases) {
  test(`${c.name}: every time within a minute of AlAdhan, with the same method and Hijri date`, () => {
    const { offByMore, hijriMismatches } = compare(c)
    assert.deepEqual(offByMore, [])
    assert.equal(hijriMismatches, 0)
    assert.equal(calculateDay(new Date(2027, 1, 10), c, c.timezone).method, c.methodName)
  })
}

test('a full Srinagar year matches AlAdhan to the minute on at least 85% of days for every time', () => {
  for (const name of ['srinagar-standard', 'srinagar-hanafi']) {
    const c = reference.cases.find((x) => x.name === name)!
    const { exact, days } = compare(c)
    assert.equal(days, 365)
    for (const key of reference.keys) assert.ok((exact[key] ?? 0) / days >= 0.85, `${name} ${key}: ${exact[key]}/${days} exact`)
  }
})

test('automatic method follows AlAdhan: the nearest reference location', () => {
  assert.equal(automaticMethod(34.08, 74.8).id, 1) // Srinagar → Karachi
  assert.equal(automaticMethod(51.5, -0.12).id, 3) // London → Muslim World League
  assert.equal(automaticMethod(40.7, -74).id, 2) // New York → ISNA
  assert.equal(automaticMethod(24.4, 54.4).id, 16) // Abu Dhabi → Dubai
  assert.equal(automaticMethod(32.6, 51.7).id, 0) // Isfahan → Qum
  assert.equal(CALCULATION_METHODS.some((m) => m.id === 6 || m.id === 99), false)
})

test('times are shown on the mosque clock whatever the device time zone', () => {
  const inputs = { lat: 34.08, lng: 74.8, methodId: 1, asrMethod: 'standard' as const }
  const kolkata = calculateDay(new Date(2027, 0, 1), inputs, 'Asia/Kolkata').timings
  assert.equal(kolkata.Fajr, '06:07')
  // The same instants on a London clock are five and a half hours earlier.
  assert.equal(calculateDay(new Date(2027, 0, 1), inputs, 'Europe/London').timings.Fajr, '00:37')
  assert.equal(formatTime(new Date(Date.UTC(2027, 0, 1, 18, 29, 31)), 'Asia/Kolkata'), '00:00')
})

test('Umm al-Qura Isha moves to two hours after Maghrib in Ramadan', () => {
  const makkah = { lat: 21.4225, lng: 39.8262, methodId: 4, asrMethod: 'standard' as const }
  const gap = (date: Date) => { const t = calculateDay(date, makkah, 'Asia/Riyadh').timings; return minutes(t.Isha) - minutes(t.Maghrib) }
  assert.equal(hijriDate(new Date(2027, 1, 20))?.month.number, 9)
  assert.equal(gap(new Date(2027, 1, 20)), 120)
  assert.equal(gap(new Date(2027, 3, 20)), 90)
})

test('times that do not occur near the poles are left out instead of shown wrongly', () => {
  const day = calculateDay(new Date(2027, 5, 21), { lat: 78.22, lng: 15.65, methodId: 3, asrMethod: 'standard' }, 'Arctic/Longyearbyen')
  assert.equal(day.timings.Sunrise, undefined)
  assert.equal(day.timings.Maghrib, undefined)
  for (const value of Object.values(day.timings)) assert.match(value, /^\d\d:\d\d$/)
})
