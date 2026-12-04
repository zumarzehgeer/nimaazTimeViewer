import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addSnapshot, backupFileName, backupText, MAX_SNAPSHOTS, parseBackup, SNAPSHOT_EVERY_MS } from '../../src/settings/backup.ts'
import { newAccountSettings } from '../../src/settings/settings.ts'

const base = newAccountSettings({ mosqueName: 'Masjid Al-Nur', location: { label: 'Srinagar', lat: 34, lng: 74.8 } })
const withKey = { ...base, announcements: ['Class on Sunday'], hadith: { ...base.hadith, hadithApiKey: 'secret-key' } }

test('a backup restores the settings, without carrying the hadith key', () => {
  const text = backupText(withKey, new Date('2026-12-04T10:00:00Z'))
  assert.doesNotMatch(text, /secret-key/)
  assert.deepEqual(parseBackup(text, withKey), withKey)
  assert.equal(parseBackup(text, base).hadith.hadithApiKey, '')
  assert.equal(backupFileName(withKey, new Date('2026-12-04T10:00:00Z')), 'masjid-al-nur-settings-2026-12-04.json')
})

test('unrelated or damaged files are refused', () => {
  const file = (settings: unknown) => JSON.stringify({ app: 'nimaaz-time-viewer', format: 1, settings })
  for (const text of [
    'not json', '{}', JSON.stringify({ app: 'other', format: 1, settings: base }), file(null), file({}),
    file({ ...base, location: { lat: 'x' } }), file({ ...base, announcements: [1] }), file({ ...base, iqamahOffsets: { Fajr: 'a' } }),
  ]) assert.throws(() => parseBackup(text, base), /not a settings backup/, text)
})

test('daily copies are kept only for changes, at most one a day, five in all', () => {
  const start = 1_800_000_000_000
  let list = addSnapshot([], base, start)
  assert.equal(addSnapshot(list, base, start + 3 * SNAPSHOT_EVERY_MS), list)
  assert.equal(addSnapshot(list, withKey, start + 1000), list)
  for (let day = 1; day <= 8; day++) list = addSnapshot(list, { ...base, mosqueName: `Day ${day}` }, start + day * SNAPSHOT_EVERY_MS)
  assert.equal(list.length, MAX_SNAPSHOTS)
  assert.equal(list[0].settings.mosqueName, 'Day 8')
})
