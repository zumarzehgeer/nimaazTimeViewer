import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clockProblem, describeClockProblem, serverOffset } from '../../src/display/clock.ts'

test('the offset takes the server reading as halfway through the request', () => {
  assert.equal(serverOffset(10_000, 1_000, 3_000), 8_000)
  assert.equal(serverOffset(10_000, 1_000, 20_000), null)
  assert.equal(serverOffset(Number.NaN, 1_000, 2_000), null)
})

test('a clock within two minutes passes; beyond that it is fast or slow', () => {
  const now = new Date(2026, 11, 4)
  assert.equal(clockProblem(90_000, now), null)
  assert.equal(clockProblem(-120_000, now), null)
  assert.deepEqual(clockProblem(-5 * 60_000, now), { kind: 'offset', minutes: 5 })
  assert.equal(describeClockProblem({ kind: 'offset', minutes: 5 }), "This screen's clock is 5 minutes fast.")
  assert.equal(describeClockProblem({ kind: 'offset', minutes: -180 }), "This screen's clock is 3 hours slow.")
  assert.equal(describeClockProblem({ kind: 'offset', minutes: 3 * 24 * 60 }), "This screen's clock is 3 days fast.")
})

test('offline, only a date before 2026 is flagged', () => {
  assert.equal(clockProblem(null, new Date(2026, 0, 1)), null)
  assert.deepEqual(clockProblem(null, new Date(2020, 0, 1)), { kind: 'unset', year: 2020 })
  assert.equal(describeClockProblem({ kind: 'unset', year: 2020 }), "This screen's date is set to 2020.")
})
