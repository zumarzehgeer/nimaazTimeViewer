import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isSnoozed, SNOOZE_MS } from '../../src/account/snooze.ts'

test('"Later" lasts a week, and not longer when the clock moves back', () => {
  const now = 1_800_000_000_000
  assert.equal(isSnoozed(null, now), false)
  assert.equal(isSnoozed('junk', now), false)
  assert.equal(isSnoozed(String(now - 1000), now), true)
  assert.equal(isSnoozed(String(now - SNOOZE_MS), now), false)
  assert.equal(isSnoozed(String(now + 1000), now), false)
})
