import test from 'node:test'
import assert from 'node:assert/strict'
import { automaticMethod, calculateDay } from '../../src/prayer-times/calculate.ts'
import { chooseLocation } from '../../src/settings/chooseLocation.ts'
import { newAccountSettings, upgradeSettings } from '../../src/settings/settings.ts'
import type { MosqueSettings } from '../../src/types/index.ts'

test('new accounts calculate on the device; accounts stored without a choice stay online', () => {
  assert.equal(newAccountSettings().calculationSource, 'device')
  assert.equal(upgradeSettings({ mosqueName: 'Old' }).calculationSource, 'online')
  assert.equal(newAccountSettings({ timeZone: 'Asia/Kolkata' }).timeZone, 'Asia/Kolkata')
})

function holder(initial: MosqueSettings) {
  let value = initial
  // A copy on every change, as settings return from the account.
  return { update: (updater: (prev: MosqueSettings) => MosqueSettings) => { value = structuredClone(updater(value)) }, get: () => value }
}
const srinagar = { label: 'Srinagar', lat: 34.08, lng: 74.8 }
const london = { label: 'London', lat: 51.5, lng: -0.12 }

test('choosing a location sets its time zone, and keeps the old one if none is found', async () => {
  const state = holder(newAccountSettings({ timeZone: 'Europe/London' }))
  assert.equal(await chooseLocation(srinagar, state.update, async () => 'Asia/Kolkata'), true)
  assert.deepEqual([state.get().location, state.get().timeZone], [srinagar, 'Asia/Kolkata'])
  assert.equal(await chooseLocation(london, state.update, async () => null), false)
  assert.deepEqual([state.get().location, state.get().timeZone], [london, 'Asia/Kolkata'])
})

test('a slow answer for an earlier location does not replace a later one', async () => {
  const state = holder(newAccountSettings())
  let answer!: (zone: string) => void
  const first = chooseLocation(london, state.update, () => new Promise((resolve) => { answer = resolve }))
  await chooseLocation(srinagar, state.update, async () => 'Asia/Kolkata')
  answer('Europe/London')
  await first
  assert.deepEqual([state.get().location, state.get().timeZone], [srinagar, 'Asia/Kolkata'])
})

test('a Saudi time zone on the screen does not give another country Umm al-Qura', () => {
  assert.equal(automaticMethod(34.08, 74.8, 'Asia/Riyadh').id, 1)
})

// Figures from AlAdhan, which adds fixed minutes for these methods and uses Umm al-Qura across Saudi Arabia.
test('methods with their own minutes, and Saudi cities, follow AlAdhan', () => {
  const day = (lat: number, lng: number, methodId: number | null, zone: string) =>
    calculateDay(new Date(2027, 2, 15), { lat, lng, methodId, asrMethod: 'standard' }, zone)
  const plain = day(39.93, 32.86, 3, 'Europe/Istanbul').timings
  const turkey = day(39.93, 32.86, 13, 'Europe/Istanbul').timings
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
  assert.equal(minutes(turkey.Sunrise) - minutes(plain.Sunrise), -7)
  assert.equal(minutes(turkey.Maghrib) - minutes(plain.Maghrib), 7)
  assert.equal(minutes(turkey.Dhuhr) - minutes(plain.Dhuhr), 5)
  assert.equal(automaticMethod(24.71, 46.68, 'Asia/Riyadh').id, 4)
  assert.equal(day(24.71, 46.68, null, 'Asia/Riyadh').method, 'Umm Al-Qura University, Makkah')
})
