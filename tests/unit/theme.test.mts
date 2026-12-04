import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isNightTime } from '../../src/display/theme.ts'

const at = (h: number, m: number) => new Date(2026, 11, 4, h, m)

test('automatic theme is dark from Maghrib until Fajr', () => {
  assert.equal(isNightTime(at(5, 29), '05:30', '17:45'), true)
  assert.equal(isNightTime(at(5, 30), '05:30', '17:45'), false)
  assert.equal(isNightTime(at(17, 44), '05:30', '17:45'), false)
  assert.equal(isNightTime(at(17, 45), '05:30 (IST)', '17:45'), true)
  assert.equal(isNightTime(at(12, 0), undefined, '17:45'), null)
})
