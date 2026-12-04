// Every day of a year for mosques in different places: the day's prayers must come in order,
// and the countdown must reach each of them, including those that fall after midnight.
import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateDay } from '../../src/prayer-times/calculate.ts'
import { getCountdown } from '../../src/prayer-times/countdown.ts'
import { buildPrayerList, filterCongregational } from '../../src/prayer-times/prayers.ts'
import { wallClock, millisecondsUntil } from '../../src/prayer-times/time.ts'
import { isNightTime } from '../../src/display/theme.ts'
import { createDemoSettings } from '../../src/demo/fixtures.ts'
import type { PrayerEntry } from '../../src/types/index.ts'

const PLACES = [
  { name: 'Srinagar', lat: 34.0837, lng: 74.7973, zone: 'Asia/Kolkata' },
  { name: 'Makkah', lat: 21.3891, lng: 39.8579, zone: 'Asia/Riyadh' },
  { name: 'Singapore', lat: 1.3521, lng: 103.8198, zone: 'Asia/Singapore' },
  { name: 'London', lat: 51.5074, lng: -0.1278, zone: 'Europe/London' },
  { name: 'New York', lat: 40.7128, lng: -74.006, zone: 'America/New_York' },
  { name: 'Sydney', lat: -33.8688, lng: 151.2093, zone: 'Australia/Sydney' },
  { name: 'Oslo', lat: 59.9139, lng: 10.7522, zone: 'Europe/Oslo' },
  { name: 'Glasgow', lat: 55.8642, lng: -4.2518, zone: 'Europe/London' },
  { name: 'Reykjavik', lat: 64.1466, lng: -21.9426, zone: 'Atlantic/Reykjavik' },
]

const ORDER = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const days = () => Array.from({ length: 365 }, (_, i) => new Date(2027, 0, 1 + i))
const next = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)

function dayFor(place: typeof PLACES[number], date: Date) {
  const data = calculateDay(date, { lat: place.lat, lng: place.lng, methodId: 3, asrMethod: 'standard' }, place.zone)
  const settings = createDemoSettings()
  settings.manualTimes = {}
  settings.jumuahAdhan = undefined
  return { data, list: buildPrayerList(data, settings, date) }
}

/** Minutes from the start of the date; evening prayers shown as early hours belong to the next day. */
function position(key: string, time: string) {
  const value = minutes(time)
  return (key === 'Maghrib' || key === 'Isha') && value < 720 ? value + 1440 : value
}

for (const place of PLACES) {
  test(`${place.name}: a year of prayers in order, each reached by the countdown`, () => {
    for (const date of days()) {
      const { data, list } = dayFor(place, date)
      const label = `${place.name} ${date.toDateString()} ${JSON.stringify(data.timings)}`
      const positions = ORDER.map((key) => {
        assert.match(data.timings[key], /^\d\d:\d\d$/, label)
        return position(key, data.timings[key])
      })
      positions.forEach((value, i) => assert.ok(i === 0 || value > positions[i - 1], `${ORDER[i]} out of order: ${label}`))

      const prayers: PrayerEntry[] = filterCongregational(list, date.getDay() === 5)
      const tomorrow = next(date)
      const following = filterCongregational(dayFor(place, tomorrow).list, tomorrow.getDay() === 5)
      for (const prayer of prayers) {
        const at = position(prayer.key, prayer.time)
        // After midnight the screen has moved to the next date and goes by its list, whose
        // evening time differs by a few minutes at most, so look a little earlier there.
        const rolled = at - 5 >= 1440
        const shortlyBefore = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, at - (rolled ? 5 : 1))
        const result = rolled
          ? getCountdown(following, tomorrow, shortlyBefore, [], undefined)
          : getCountdown(prayers, date, shortlyBefore, following, tomorrow)
        assert.equal(result.nextPrayer?.key.split(':')[0], prayer.key.split(':')[0], `${prayer.key} missed: ${label}`)
      }
    }
  })
}

test('an Isha after midnight is counted down to on both sides of midnight', () => {
  const list = (isha: string): PrayerEntry[] => [
    { key: 'Fajr', name: 'Fajr', time: '02:30', iqamahTime: null },
    { key: 'Maghrib', name: 'Maghrib', time: '22:40', iqamahTime: null },
    { key: 'Isha', name: 'Isha', time: isha, iqamahTime: null },
  ]
  const date = new Date(2027, 5, 21)
  const tomorrow = next(date)
  const evening = getCountdown(list('00:12'), date, new Date(2027, 5, 21, 23, 0), list('00:11'), tomorrow)
  assert.equal(evening.nextPrayer?.key, 'Isha')
  assert.equal(evening.countdown, '01:12:00')
  assert.equal(evening.isTomorrow, false)
  const afterMidnight = getCountdown(list('00:11'), tomorrow, new Date(2027, 5, 22, 0, 5), [], undefined)
  assert.equal(afterMidnight.nextPrayer?.key, 'Isha')
  assert.equal(afterMidnight.countdown, '00:06:00')
  const later = getCountdown(list('00:11'), tomorrow, new Date(2027, 5, 22, 0, 30), [], undefined)
  assert.equal(later.nextPrayer?.key, 'Fajr')
})

test('a countdown across a clock change counts real time', () => {
  // London springs forward at 01:00 UTC on 28 March 2027, so 21:00 to 05:00 is seven hours.
  const spring = new Date(Date.UTC(2027, 2, 27, 21, 0))
  assert.equal(millisecondsUntil(new Date(2027, 2, 28, 5, 0), spring, 'Europe/London'), 7 * 3_600_000)
  // It falls back at 01:00 UTC on 31 October 2027: 01:30 comes twice.
  const first = new Date(Date.UTC(2027, 9, 31, 0, 30)), second = new Date(Date.UTC(2027, 9, 31, 1, 30))
  for (const instant of [first, second]) assert.equal(wallClock(instant, 'Europe/London').getHours(), 1)
  assert.equal(millisecondsUntil(new Date(2027, 9, 31, 5, 0), first, 'Europe/London'), 4.5 * 3_600_000)
  assert.equal(millisecondsUntil(new Date(2027, 9, 31, 5, 0), second, 'Europe/London'), 3.5 * 3_600_000)
  // Where clocks do not change it is the plain difference.
  assert.equal(millisecondsUntil(new Date(2027, 0, 2, 5, 0), new Date(Date.UTC(2027, 0, 1, 18, 30)), 'Asia/Kolkata'), 5 * 3_600_000)
})

test('the automatic theme stays right when Maghrib is after midnight', () => {
  const at = (h: number) => isNightTime(new Date(2027, 5, 21, h, 0), '02:00', '00:04')
  assert.equal(at(1), true)
  assert.equal(at(12), false)
  assert.equal(at(23), false)
})
