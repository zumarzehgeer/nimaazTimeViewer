import test from 'node:test'
import assert from 'node:assert/strict'
import { placeLabel, searchPlaces } from '../../src/settings/geocoding.ts'

test('searches are cached and sent at most once per second', async (t) => {
  const sent: number[] = []
  t.mock.method(globalThis, 'fetch', async () => {
    sent.push(Date.now())
    return new Response('[]', { headers: { 'Content-Type': 'application/json' } })
  })
  await Promise.all([searchPlaces('Srinagar'), searchPlaces('Lahore')])
  await searchPlaces('  srinagar ')
  assert.equal(sent.length, 2, 'the repeated search is answered from the cache')
  assert.ok(sent[1] - sent[0] >= 950, `requests were ${sent[1] - sent[0]} ms apart`)
})
test('a failed search is not cached', async (t) => {
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    calls++
    return calls === 1 ? new Response('', { status: 503 }) : new Response('[]')
  })
  await assert.rejects(searchPlaces('Kupwara'))
  assert.deepEqual(await searchPlaces('Kupwara'), [])
  assert.equal(calls, 2)
})
test('place labels keep the name and the country', () => {
  assert.equal(placeLabel({ place_id: 1, lat: '0', lon: '0', display_name: 'Srinagar, Jammu and Kashmir, India' }), 'Srinagar, India')
  assert.equal(placeLabel({ place_id: 2, lat: '0', lon: '0', display_name: 'Somewhere' }), 'Somewhere')
})
