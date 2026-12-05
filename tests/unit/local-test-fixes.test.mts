// Faults found by testing the running app.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPrayerList, listedOn } from '../../src/prayer-times/prayers.ts'
import { calculationQuery } from '../../src/prayer-times/aladhan.ts'
import { matchesInputs, sameZone } from '../../src/prayer-times/monthCache.ts'
import { calculationInputs, upgradeSettings } from '../../src/settings/settings.ts'
import { iqamahWarnings } from '../../src/settings/problems.ts'
import { keepWatching, stopWatching } from '../../src/cloud/keepWatching.ts'
import { createDemoSettings, demoSchedule } from '../../src/demo/fixtures.ts'
import type { MonthCache } from '../../src/types/index.ts'

const place = { lat: 34.08, lng: 74.8, label: 'Srinagar' }
const settings = (extra: Record<string, unknown> = {}) => upgradeSettings({ location: place, timeZone: 'Asia/Kolkata', ...extra })
const now = new Date('2026-12-05T06:00:00Z')

test("Jumu'ah is listed on Friday only, with every further congregation", () => {
  const list = buildPrayerList(demoSchedule, { ...createDemoSettings(), extraJumuah: [{ id: 'a', adhan: '14:00', iqamah: '14:15' }] })
  assert.equal(listedOn(list, true).filter((p) => p.name.startsWith("Jumu'ah")).length, 2)
  assert.equal(listedOn(list, false).some((p) => p.name.startsWith("Jumu'ah")), false)
  assert.ok(listedOn(list, false).some((p) => p.key === 'Dhuhr'))
})

test('a typed iqamah before its adhan is questioned', () => {
  assert.deepEqual(iqamahWarnings(settings(), now), [])
  assert.deepEqual(iqamahWarnings(settings({ manualTimes: { Isha: { iqamah: '20:30' } } }), now), [])
  const early = iqamahWarnings(settings({ manualTimes: { Isha: { iqamah: '05:00' } } }), now)
  assert.equal(early.length, 1)
  assert.match(early[0], /^Isha iqamah \(5:00 AM\)/)
  assert.equal(iqamahWarnings(settings({ manualTimes: { Asr: { adhan: '16:00', iqamah: '15:59' } } }), now).length, 1)
  assert.deepEqual(iqamahWarnings(settings({ manualTimes: { Asr: { adhan: '16:00', iqamah: '16:00' } } }), now), [])
})

test("further Jumu'ah congregations and scheduled iqamah times are checked too", () => {
  assert.equal(iqamahWarnings(settings({ extraJumuah: [{ id: 'a', adhan: '14:00', iqamah: '13:45' }] }), now).length, 1)
  assert.equal(iqamahWarnings(settings({ iqamahChanges: [{ id: 'c', prayer: 'Isha', from: '2027-01-01', time: '06:00' }] }), now).length, 1)
  assert.deepEqual(iqamahWarnings(settings({ iqamahChanges: [{ id: 'c', prayer: 'Isha', from: '2027-01-01', offset: 30 }] }), now), [])
})

test('online times are asked for in the chosen time zone', () => {
  const inputs = calculationInputs(settings())!
  assert.match(calculationQuery(inputs), /timezonestring=Asia%2FKolkata/)
  assert.doesNotMatch(calculationQuery(calculationInputs(settings({ timeZone: null }))!), /timezonestring/)
})

test('a month stored for another time zone is not used', () => {
  const inputs = calculationInputs(settings())!
  const month = (timeZone?: string): MonthCache => ({ lat: place.lat, lng: place.lng, methodId: null, asrMethod: 'standard', fetchedAt: 0, days: [{ date: '05-12-2026', timings: demoSchedule.timings, hijri: null, method: 'x', ...(timeZone ? { timeZone } : {}) }] })
  assert.equal(matchesInputs(month('Asia/Kolkata'), inputs), true)
  assert.equal(matchesInputs(month('Asia/Riyadh'), inputs), false)
  // Stored before zones were recorded: shown while offline, and downloaded again when possible.
  assert.equal(matchesInputs(month(), inputs), true)
  assert.equal(sameZone(month(), inputs), false)
  assert.equal(matchesInputs(month('Asia/Riyadh'), calculationInputs(settings({ timeZone: null }))!), false)
})

test('ending every subscription before shutting the database down leaves nothing to retry', () => {
  let stopped = 0
  let failed: (error: Error) => void = () => {}
  let errors = 0
  const end = keepWatching((_working, fail) => { failed = fail; return () => { stopped++ } }, () => { errors++ }, undefined)
  stopWatching()
  failed(new Error('Firestore shutting down'))
  end()
  assert.equal(errors, 0)
  assert.equal(stopped, 1)
})
