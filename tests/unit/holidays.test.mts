import test from 'node:test'
import assert from 'node:assert/strict'
import { nextHoliday } from '../../src/prayer-times/holidays.ts'

// AlAdhan, asked on 4 December 2026, gave "Beginning of the holy months" (1 Rajab) on 10 December.
test('the next special day is counted from the mosque\'s date', () => {
  assert.deepEqual(nextHoliday(new Date(2026, 11, 4), 0), { name: 'Beginning of the holy months', daysUntil: 6 })
  assert.deepEqual(nextHoliday(new Date(2026, 11, 10), 0), { name: 'Beginning of the holy months', daysUntil: 0 })
})

test('a Hijri offset moves the day, which is still shown on the day', () => {
  assert.deepEqual(nextHoliday(new Date(2026, 11, 11), -1), { name: 'Beginning of the holy months', daysUntil: 0 })
  assert.deepEqual(nextHoliday(new Date(2026, 11, 9), 1), { name: 'Beginning of the holy months', daysUntil: 0 })
  assert.deepEqual(nextHoliday(new Date(2026, 11, 10), -1), { name: 'Beginning of the holy months', daysUntil: 1 })
})
