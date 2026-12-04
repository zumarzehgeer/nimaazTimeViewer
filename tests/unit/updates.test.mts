import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isQuietMoment } from '../../src/shared/updates.ts'

const prayers = [
  { key: 'Fajr', name: 'Fajr', time: '05:30', iqamahTime: '05:50' },
  { key: 'Isha', name: 'Isha', time: '23:50', iqamahTime: null },
]
const at = (h: number, m: number) => new Date(2026, 11, 4, h, m)

test('a new version waits until no adhan or iqamah is within 15 minutes', () => {
  assert.equal(isQuietMoment(at(5, 16), prayers), false)
  assert.equal(isQuietMoment(at(5, 40), prayers), false)
  assert.equal(isQuietMoment(at(6, 4), prayers), false)
  assert.equal(isQuietMoment(at(6, 6), prayers), true)
  assert.equal(isQuietMoment(at(5, 14), prayers), true)
  assert.equal(isQuietMoment(at(12, 0), prayers), true)
})

test('times either side of midnight count as close', () => {
  assert.equal(isQuietMoment(at(0, 2), prayers), false)
  assert.equal(isQuietMoment(at(0, 10), prayers), true)
})

test('with no prayer times loaded any moment is quiet', () => {
  assert.equal(isQuietMoment(at(5, 30), []), true)
})
