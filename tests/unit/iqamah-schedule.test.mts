import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPrayerList, changesInEffect, upcomingIqamahNotices } from '../../src/prayer-times/prayers.ts'
import { cleanIqamahChanges, upgradeSettings } from '../../src/settings/settings.ts'
import { createDemoSettings, demoSchedule } from '../../src/demo/fixtures.ts'
import type { IqamahChange } from '../../src/types/index.ts'

const fajrOn = (changes: IqamahChange[], date: Date) =>
  buildPrayerList(demoSchedule, { ...createDemoSettings(), iqamahChanges: changes }, date).find((p) => p.key === 'Fajr')!.iqamahTime

const winter: IqamahChange = { id: 'a', prayer: 'Fajr', from: '2027-01-10', time: '06:45' }
const spring: IqamahChange = { id: 'b', prayer: 'Fajr', from: '2027-03-01', offset: 10 }

test('a change applies from its first day, not before', () => {
  const usual = fajrOn([], new Date(2027, 0, 9))
  assert.equal(fajrOn([winter], new Date(2027, 0, 9)), usual)
  assert.equal(fajrOn([winter], new Date(2027, 0, 10)), '06:45')
  assert.equal(fajrOn([winter], new Date(2027, 1, 20)), '06:45')
})

test('the latest started change wins, and an offset change replaces a fixed time', () => {
  const adhan = demoSchedule.timings.Fajr
  const [h, m] = adhan.split(':').map(Number)
  const plusTen = `${String(Math.floor((h * 60 + m + 10) / 60)).padStart(2, '0')}:${String((m + 10) % 60).padStart(2, '0')}`
  assert.equal(fajrOn([spring, winter], new Date(2027, 2, 1)), plusTen)
  assert.equal(changesInEffect([spring, winter], new Date(2027, 1, 1)).Fajr?.id, 'a')
})

test('a scheduled change also overrides a manual iqamah but keeps a manual adhan', () => {
  const settings = { ...createDemoSettings(), iqamahChanges: [winter] }
  settings.manualTimes.Fajr = { adhan: '05:10', iqamah: '05:30' }
  const fajr = buildPrayerList(demoSchedule, settings, new Date(2027, 0, 12)).find((p) => p.key === 'Fajr')!
  assert.deepEqual([fajr.time, fajr.iqamahTime], ['05:10', '06:45'])
  assert.equal(buildPrayerList(demoSchedule, settings, new Date(2027, 0, 1)).find((p) => p.key === 'Fajr')!.iqamahTime, '05:30')
})

test('changes starting within the next week are announced', () => {
  assert.deepEqual(upcomingIqamahNotices([winter, spring], new Date(2027, 0, 5)), ['From Sunday 10 January, Fajr iqamah will be at 6:45 AM.'])
  assert.deepEqual(upcomingIqamahNotices([winter], new Date(2027, 0, 10)), [])
  assert.deepEqual(upcomingIqamahNotices([spring], new Date(2027, 1, 26)), ['From Monday 1 March, Fajr iqamah will be 10 minutes after adhan.'])
})

test('stored changes are validated and sorted by date', () => {
  const cleaned = cleanIqamahChanges([
    spring,
    winter,
    { id: 'c', prayer: 'Sunrise', from: '2027-01-01', time: '07:00' },
    { id: 'd', prayer: 'Isha', from: '1 Jan', time: '20:00' },
    { id: 'e', prayer: 'Isha', from: '2027-01-01', time: '25:00' },
    { id: 'f', prayer: 'Isha', from: '2027-01-01', offset: 500 },
    { id: 'g', prayer: 'Jumuah', from: '2027-01-01', offset: 0 },
  ])
  assert.deepEqual(cleaned.map((c) => c.id), ['g', 'a', 'b'])
  assert.deepEqual(upgradeSettings({}).iqamahChanges, [])
})
