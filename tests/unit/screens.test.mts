import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanScreen, ONLINE_WITHIN_MS, readThisScreen, screenName, screenStatus } from '../../src/screens/screens.ts'

const now = Date.UTC(2026, 11, 4, 12)
const seen = (ago: number) => screenStatus({ id: 'a', name: 'Hall', lastSeen: now - ago }, now)

test('a screen is online until it has missed its reports, then shows how long it has been silent', () => {
  assert.deepEqual(seen(ONLINE_WITHIN_MS), { online: true, text: 'Online' })
  assert.deepEqual(seen(40 * 60_000), { online: false, text: 'Last seen 40 minutes ago' })
  assert.equal(seen(60 * 60_000).text, 'Last seen 1 hour ago')
  assert.equal(seen(47 * 3_600_000).text, 'Last seen 47 hours ago')
  assert.equal(seen(72 * 3_600_000).text, 'Last seen 3 days ago')
  // A viewing device's clock that runs behind the server must not make a screen look odd.
  assert.equal(seen(-60_000).online, true)
})

test('stored and remembered screens are checked before use', () => {
  const at = { toMillis: () => now }
  assert.deepEqual(cleanScreen('a', { name: ' Hall ', lastSeen: at }), { id: 'a', name: 'Hall', lastSeen: now })
  assert.equal(cleanScreen('a', { name: '', lastSeen: at }), null)
  assert.equal(cleanScreen('a', { name: 'Hall' }), null)
  assert.equal(screenName('x'.repeat(60)).length, 40)
  const storage = (value: string | null) => ({ getItem: () => value })
  assert.deepEqual(readThisScreen(storage('{"id":"a","name":"Hall"}'), 'u'), { id: 'a', name: 'Hall' })
  assert.equal(readThisScreen(storage('not json'), 'u'), null)
  assert.equal(readThisScreen(storage(null), 'u'), null)
})
