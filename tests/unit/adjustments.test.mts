import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPrayerList } from '../../src/prayer-times/prayers.ts'
import { setAdjustment, upgradeSettings } from '../../src/settings/settings.ts'
import { createDemoSettings, demoSchedule } from '../../src/demo/fixtures.ts'

const entry = (settings: ReturnType<typeof createDemoSettings>, key: string) => buildPrayerList(demoSchedule, settings).find((p) => p.key === key)!

test('an adjustment moves the calculated adhan, and the iqamah offset follows it', () => {
  const base = createDemoSettings()
  const settings = setAdjustment(setAdjustment(base, 'Maghrib', 2), 'Fajr', -3)
  const maghrib = demoSchedule.timings.Maghrib
  assert.equal(entry(settings, 'Maghrib').time, addMinutes(maghrib, 2))
  assert.equal(entry(settings, 'Maghrib').iqamahTime, addMinutes(maghrib, 2 + base.iqamahOffsets.Maghrib))
  assert.equal(entry(settings, 'Fajr').time, addMinutes(demoSchedule.timings.Fajr, -3))
  assert.equal(entry(settings, 'Asr').time, demoSchedule.timings.Asr)
})

test("Jumu'ah without its own time follows the adjusted Dhuhr", () => {
  const settings = setAdjustment({ ...createDemoSettings(), jumuahAdhan: '' }, 'Dhuhr', 5)
  assert.equal(entry(settings, 'Jumuah').time, addMinutes(demoSchedule.timings.Dhuhr, 5))
})

test('a manual time replaces the calculated time, so the adjustment does not move it again', () => {
  const settings = setAdjustment(createDemoSettings(), 'Isha', 10)
  settings.manualTimes.Isha = { adhan: '20:00' }
  assert.equal(entry(settings, 'Isha').time, '20:00')
})

test('stored adjustments are whole minutes within an hour, and zero is not stored', () => {
  assert.deepEqual(upgradeSettings({ adjustments: { Fajr: 2.6, Asr: 0, Isha: -500, Maghrib: 'x', Midnight: 4 } }).adjustments, { Fajr: 3, Isha: -60 })
  assert.deepEqual(upgradeSettings({}).adjustments, {})
  assert.deepEqual(setAdjustment(setAdjustment(createDemoSettings(), 'Asr', 4), 'Asr', 0).adjustments, {})
})

function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(':').map(Number)
  const total = ((h * 60 + m + minutes) % 1440 + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
