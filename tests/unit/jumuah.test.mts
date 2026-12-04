import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildPrayerList, filterCongregational } from '../../src/prayer-times/prayers.ts'
import { upgradeSettings } from '../../src/settings/settings.ts'
import { getCountdown } from '../../src/prayer-times/countdown.ts'

const data = { timings: { Fajr: '05:30', Sunrise: '06:45', Dhuhr: '12:30', Asr: '15:30', Maghrib: '17:45', Isha: '19:15' }, hijri: null, method: 'x' }
const settings = (extraJumuah: unknown) => upgradeSettings({ jumuahAdhan: '13:00', extraJumuah })

test('further Jumu\'ah congregations are numbered by time and shown only on Friday', () => {
  const list = buildPrayerList(data, settings([{ id: 'b', adhan: '14:00', iqamah: '14:15' }, { id: 'a', adhan: '12:45', iqamah: '12:55' }]))
  const friday = filterCongregational(list, true)
  assert.deepEqual(friday.map((p) => p.name), ['Fajr', "Jumu'ah 1", "Jumu'ah 2", "Jumu'ah 3", 'Asr', 'Maghrib', 'Isha'])
  assert.deepEqual(friday.slice(1, 4).map((p) => p.time), ['12:45', '13:00', '14:00'])
  assert.equal(filterCongregational(list, false).some((p) => p.name.startsWith("Jumu'ah")), false)
  const friday1pm = new Date(2026, 11, 4, 13, 30)
  assert.equal(getCountdown(friday, friday1pm, friday1pm).nextPrayer?.name, "Jumu'ah 3")
})

test('one congregation keeps the plain name; incomplete and excess entries are dropped', () => {
  assert.equal(buildPrayerList(data, settings([])).find((p) => p.key === 'Jumuah')?.name, "Jumu'ah")
  assert.deepEqual(settings([{ id: 'x', adhan: '14:00' }, { id: 'y', adhan: '25:00', iqamah: '14:00' }, 'junk']).extraJumuah, [])
  const many = Array.from({ length: 6 }, (_, i) => ({ id: `${i}`, adhan: `1${i}:00`, iqamah: `1${i}:15` }))
  assert.equal(settings(many).extraJumuah.length, 3)
})
