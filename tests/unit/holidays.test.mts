import test from 'node:test'
import assert from 'node:assert/strict'
import { nextHoliday, SPECIAL_DAYS } from '../../src/prayer-times/holidays.ts'
import { ur } from '../../src/i18n/ur.ts'

// 27 Rajab 1448 in the Umm al-Qura calendar is 5 January 2027.
const miraj = 'Lailat-ul-Miraj'

test('the next special day is counted from the mosque\'s date', () => {
  assert.deepEqual(nextHoliday(new Date(2026, 11, 4), 0), { name: miraj, daysUntil: 31, night: true })
  assert.deepEqual(nextHoliday(new Date(2027, 0, 4), 0), { name: miraj, daysUntil: 0, night: true })
})

test('a Hijri offset moves the day, which is still shown on the day', () => {
  assert.deepEqual(nextHoliday(new Date(2027, 0, 5), -1), { name: miraj, daysUntil: 0, night: true })
  assert.deepEqual(nextHoliday(new Date(2027, 0, 3), 1), { name: miraj, daysUntil: 0, night: true })
  assert.deepEqual(nextHoliday(new Date(2027, 0, 4), -1), { name: miraj, daysUntil: 1, night: true })
})

test('only widely marked days are listed, each with an Urdu name', () => {
  assert.equal(SPECIAL_DAYS.some(([, , name]) => /Urs|Birth of S|Shaykh/.test(name)), false)
  assert.deepEqual(SPECIAL_DAYS.filter(([, , name]) => !(name in ur)), [])
})
