import test from 'node:test'
import assert from 'node:assert/strict'
import { getTimeOfDay } from '../../src/display/useBackground.ts'
import { calculateDay } from '../../src/prayer-times/calculate.ts'
import { getCountdown } from '../../src/prayer-times/countdown.ts'
import { buildPrayerList } from '../../src/prayer-times/prayers.ts'
import { newAccountSettings } from '../../src/settings/settings.ts'

// Midsummer and midwinter inside the Arctic Circle, where some times do not occur.
test('the display can still be worked out where the sun does not set or rise', () => {
  for (const [lat, lng, zone] of [[69.65, 18.96, 'Europe/Oslo'], [78.22, 15.65, 'Arctic/Longyearbyen']] as const) {
    for (let day = 1; day <= 365; day += 3) {
      const date = new Date(2027, 0, day)
      const data = calculateDay(date, { lat, lng, methodId: null, asrMethod: 'standard' }, zone)
      const prayers = buildPrayerList(data, newAccountSettings(), date)
      for (const hour of [0, 6, 13, 19, 23]) {
        const now = new Date(2027, 0, day, hour)
        assert.equal(typeof getTimeOfDay(data.timings, now), 'string')
        getCountdown(prayers, date, now, prayers, new Date(2027, 0, day + 1))
      }
    }
  }
})
