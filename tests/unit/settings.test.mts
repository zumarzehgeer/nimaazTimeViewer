import test from 'node:test'
import assert from 'node:assert/strict'
import { applySchool, calculationInputs, newAccountSettings, SCHOOL_PRESETS, setAsrMethod, upgradeSettings } from '../../src/settings/settings.ts'
import { calculationQuery } from '../../src/prayer-times/aladhan.ts'

const place = { label: 'Srinagar, India', lat: 34.08, lng: 74.8 }

test('an account stored before schools existed keeps standard Asr, its hadith choice and is asked to choose', () => {
  const settings = upgradeSettings({ mosqueName: 'Old', location: place, iqamahOffsets: { Fajr: 25 } })
  assert.equal(settings.school, null)
  assert.equal(settings.asrMethod, 'standard')
  assert.equal(settings.hadith.enabled, true)
  assert.equal(settings.iqamahOffsets.Fajr, 25)
  assert.equal(settings.iqamahOffsets.Isha, 15)
  assert.deepEqual(settings.announcements, [])
})
test('unknown stored values fall back safely', () => {
  const settings = upgradeSettings({ school: 'unknown', asrMethod: 'later', announcements: 'text' })
  assert.equal(settings.school, null)
  assert.equal(settings.asrMethod, 'standard')
  assert.deepEqual(settings.announcements, [])
  assert.equal(upgradeSettings(null).mosqueName, 'Masjid')
})
test('the legacy top-level hadith key moves into hadith settings', () => {
  const settings = upgradeSettings({ hadithApiKey: 'synthetic' })
  assert.equal(settings.hadith.hadithApiKey, 'synthetic')
  assert.equal('hadithApiKey' in settings, false)
})
test('new accounts start without hadith and with the chosen preset', () => {
  const hanafi = newAccountSettings({ mosqueName: 'New', location: place, school: 'hanafi' })
  assert.equal(hanafi.hadith.enabled, false)
  assert.equal(hanafi.school, 'hanafi')
  assert.equal(hanafi.asrMethod, 'hanafi')
  assert.equal(newAccountSettings({ school: 'ahl-e-hadith' }).asrMethod, 'standard')
})
test('every preset is selectable; custom keeps the current Asr method', () => {
  for (const school of Object.keys(SCHOOL_PRESETS) as (keyof typeof SCHOOL_PRESETS)[]) {
    assert.equal(applySchool(newAccountSettings(), school).school, school)
  }
  const hanafi = applySchool(newAccountSettings(), 'hanafi')
  assert.equal(applySchool(hanafi, 'custom').asrMethod, 'hanafi')
  assert.equal(applySchool(hanafi, 'shafii').asrMethod, 'standard')
})
test('changing Asr away from the preset makes the setup custom', () => {
  const hanafi = applySchool(newAccountSettings(), 'hanafi')
  assert.equal(setAsrMethod(hanafi, 'hanafi').school, 'hanafi')
  assert.deepEqual([setAsrMethod(hanafi, 'standard').school, setAsrMethod(hanafi, 'standard').asrMethod], ['custom', 'standard'])
  assert.equal(setAsrMethod(newAccountSettings(), 'hanafi').school, 'custom')
})
test('calculation inputs carry the Asr method to the prayer-time request', () => {
  assert.equal(calculationInputs(newAccountSettings()), null)
  const inputs = calculationInputs(newAccountSettings({ location: place, school: 'hanafi' }))!
  assert.deepEqual(inputs, { lat: 34.08, lng: 74.8, methodId: null, asrMethod: 'hanafi' })
  assert.equal(calculationQuery(inputs), 'latitude=34.08&longitude=74.8&school=1')
  assert.equal(calculationQuery({ ...inputs, asrMethod: 'standard', methodId: 1 }), 'latitude=34.08&longitude=74.8&school=0&method=1')
})

test('only a new account is asked to go through the setup steps', () => {
  assert.equal(newAccountSettings().setupDone, false)
  assert.equal(upgradeSettings({ mosqueName: 'Existing' }).setupDone, true)
  assert.equal(upgradeSettings({ setupDone: false }).setupDone, false)
})
