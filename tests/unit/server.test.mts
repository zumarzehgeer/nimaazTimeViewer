import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../../server/index.js'

const call = (path: string, init?: RequestInit) => worker.fetch(new Request(`https://app.invalid${path}`, init))

test('hadith proxy forwards the query and passes the provider response through', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', async () =>
    new Response('{"status":401}', { status: 401, headers: { 'Content-Type': 'application/json' } }))
  const res = await call('/api/hadith?apiKey=synthetic&book=sahih-bukhari&hadithNumber=1')
  assert.equal(String(upstream.mock.calls[0].arguments[0]),
    'https://hadithapi.com/public/api/hadiths?apiKey=synthetic&book=sahih-bukhari&hadithNumber=1')
  assert.equal(res.status, 401)
  assert.equal(await res.text(), '{"status":401}')
})
test('provider failures return 502 without echoing the request', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('failed for apiKey=synthetic') })
  const res = await call('/api/hadith?apiKey=synthetic')
  assert.equal(res.status, 502)
  assert.doesNotMatch(await res.text(), /synthetic/)
})
test('other API paths and methods never reach the provider', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response())
  assert.equal((await call('/api/other')).status, 404)
  assert.equal((await call('/api/hadith', { method: 'POST' })).status, 405)
  assert.equal(upstream.mock.callCount(), 0)
})
