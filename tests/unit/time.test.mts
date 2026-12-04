import test from 'node:test'
import assert from 'node:assert/strict'
import { isValidTimeZone, wallClock } from '../../src/prayer-times/time.ts'
import { upgradeSettings } from '../../src/settings/settings.ts'

const fields = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getDay()]

test("the wall clock reads the mosque's time, including its date and weekday", () => {
  const instant = new Date(Date.UTC(2027, 0, 1, 18, 45, 10)) // Friday 18:45 UTC
  assert.deepEqual(fields(wallClock(instant, 'Asia/Kolkata')), [2027, 1, 2, 0, 15, 6]) // already Saturday in Srinagar
  assert.deepEqual(fields(wallClock(instant, 'America/New_York')), [2027, 1, 1, 13, 45, 5])
  assert.equal(wallClock(instant, 'Asia/Kolkata').getSeconds(), 10)
})

test('daylight saving is applied on the mosque clock', () => {
  assert.equal(wallClock(new Date(Date.UTC(2027, 6, 1, 12)), 'Europe/London').getHours(), 13)
  assert.equal(wallClock(new Date(Date.UTC(2027, 0, 1, 12)), 'Europe/London').getHours(), 12)
})

test('only real time zones are kept in settings', () => {
  assert.equal(isValidTimeZone('Asia/Kolkata'), true)
  assert.equal(isValidTimeZone('Mars/Olympus'), false)
  assert.equal(upgradeSettings({ timeZone: 'Asia/Kolkata' }).timeZone, 'Asia/Kolkata')
  assert.equal(upgradeSettings({ timeZone: 'Mars/Olympus' }).timeZone, null)
  assert.equal(upgradeSettings({}).timeZone, null)
})
