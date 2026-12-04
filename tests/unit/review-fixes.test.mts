// Faults found in the review of 4 December 2026.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ramadanDisplay } from '../../src/announcements/ramadan.ts'
import { buildPrayerList } from '../../src/prayer-times/prayers.ts'
import { startingAt, storedDays } from '../../src/prayer-times/monthCache.ts'
import { createDemoSettings, demoSchedule } from '../../src/demo/fixtures.ts'
import { mergeEdits } from '../../src/settings/mergeEdits.ts'
import { newAccountSettings, upgradeSettings } from '../../src/settings/settings.ts'
import { fetchJson } from '../../src/shared/fetchJson.ts'
import { watchForNewVersion } from '../../src/shared/updates.ts'
import type { MonthCache } from '../../src/types/index.ts'

const date = new Date(2027, 1, 10)
function sehriWith(typedFajr: string, calculatedFajr = '05:30') {
  const settings = createDemoSettings()
  settings.manualTimes = { Fajr: { adhan: typedFajr } }
  const prayers = buildPrayerList({ ...demoSchedule, timings: { ...demoSchedule.timings, Fajr: calculatedFajr } }, settings)
  return ramadanDisplay({
    settings: { mode: 'on', sehriMarginMinutes: 10 }, now: new Date(2027, 1, 10, 3, 0), date, tomorrow: new Date(2027, 1, 11),
    hijri: null, tomorrowHijri: null, prayers, tomorrowPrayers: prayers,
  })!.sehriEnds
}

test('sehri never ends later than dawn, however late the typed Fajr adhan', () => {
  assert.equal(sehriWith('06:15'), '05:20')
  assert.equal(sehriWith('05:25'), '05:15') // an earlier timetable time is followed
  assert.equal(sehriWith('00:10', '23:55'), '23:45') // dawn just before midnight
})

test('a first install is not a new version; every later one is', () => {
  for (const alreadyInstalled of [false, true]) {
    let change = () => {}
    let updates = 0
    const watch = watchForNewVersion(
      { controller: null, addEventListener: (_: string, listener: unknown) => { change = listener as () => void } },
      () => { updates += 1 },
    )
    if (alreadyInstalled) watch.installed()
    change()
    change()
    assert.equal(updates, alreadyInstalled ? 2 : 1)
  }
})

test('stored months show whatever their age, but only for the same place and method', () => {
  const inputs = { lat: 1, lng: 2, methodId: null, asrMethod: 'standard' as const }
  const month: MonthCache = { ...inputs, fetchedAt: 0, days: [{ date: '10-02-2027', timings: demoSchedule.timings, hijri: null, method: 'Saved' }] }
  assert.deepEqual(Object.keys(storedDays([null, month], inputs)), ['10-02-2027'])
  assert.deepEqual(storedDays([{ ...month, lat: 9 }], inputs), {})
  assert.deepEqual(startingAt([1, 2, 3, 4], 2), [3, 4, 1, 2])
})

test('a request that never answers gives up', async (t) => {
  t.mock.method(globalThis, 'fetch', (_url: string, init: RequestInit) => new Promise((_, reject) => {
    init.signal!.addEventListener('abort', () => reject(new Error('aborted')))
  }))
  await assert.rejects(fetchJson('https://example.invalid', 10), /did not answer in time/)
})

test('saving a form keeps what changed elsewhere while it was open', () => {
  const base = newAccountSettings({ mosqueName: 'Before' })
  const edited = { ...base, mosqueName: 'Edited here', iqamahOffsets: { ...base.iqamahOffsets, Fajr: 25 } }
  const latest = { ...base, announcements: ['Added elsewhere'], iqamahOffsets: { ...base.iqamahOffsets, Isha: 40 } }
  const saved = mergeEdits(base, edited, latest)
  assert.equal(saved.mosqueName, 'Edited here')
  assert.deepEqual(saved.announcements, ['Added elsewhere'])
  assert.deepEqual([saved.iqamahOffsets.Fajr, saved.iqamahOffsets.Isha], [25, 40])
})

test('a form that clears a value clears it, and one that changes nothing changes nothing', () => {
  const base = { ...newAccountSettings(), manualTimes: { Fajr: { adhan: '05:00' } } }
  assert.deepEqual(mergeEdits(base, { ...base, manualTimes: {} }, base).manualTimes, {})
  const latest = { ...base, mosqueName: 'Elsewhere' }
  assert.deepEqual(mergeEdits(base, structuredClone(base), latest), latest)
})

test('damaged stored settings are replaced by safe values', () => {
  const settings = upgradeSettings({
    mosqueName: 5, location: { lat: 'x', lng: 1 }, methodId: 'two', jumuahAdhan: '9pm',
    iqamahOffsets: { Fajr: 999, Isha: 'soon' }, manualTimes: { Fajr: { adhan: 'dawn', iqamah: '06:00' }, Asr: 7 },
    announcements: ['ok', 4, null], hadith: { enabledCollections: 'all', rotationIntervalMinutes: 0, pinnedHadith: { collection: 'none' } },
  })
  assert.equal(settings.mosqueName, 'Masjid')
  assert.equal(settings.location, null)
  assert.equal(settings.methodId, null)
  assert.equal(settings.jumuahAdhan, '')
  assert.deepEqual([settings.iqamahOffsets.Fajr, settings.iqamahOffsets.Isha], [120, 15])
  assert.deepEqual(settings.manualTimes, { Fajr: { iqamah: '06:00' } })
  assert.deepEqual(settings.announcements, ['ok'])
  assert.ok(Array.isArray(settings.hadith.enabledCollections))
  assert.equal(settings.hadith.rotationIntervalMinutes, 30)
  assert.equal(settings.hadith.pinnedHadith, null)
})
