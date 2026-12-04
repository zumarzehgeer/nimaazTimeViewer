import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { securityHeaders } from '../build/securityHeaders.ts'
import { upstreamQuery } from '../worker/hadith.js'
import worker from '../worker/index.js'

test('both hosts send the same security headers', () => {
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'))
  assert.deepEqual(Object.fromEntries(vercel.headers[0].headers.map((h: { key: string; value: string }) => [h.key, h.value])), securityHeaders())
})

test('pages cannot be framed or run scripts from elsewhere', () => {
  const policy = securityHeaders()['Content-Security-Policy']
  assert.match(policy, /frame-ancestors 'none'/)
  assert.match(policy, /object-src 'none'/)
  assert.doesNotMatch(/script-src[^;]*/.exec(policy)![0], /unsafe|\*|data:/)
  assert.doesNotMatch(policy, /127\.0\.0\.1/)
})

test('the hadith proxy passes on only its own parameters', () => {
  assert.equal(upstreamQuery('?book=sahih-bukhari&callback=x&apiKey=%242y%2410%24k'), '?book=sahih-bukhari&apiKey=%242y%2410%24k')
  assert.equal(upstreamQuery('?other=1'), '')
})

test('a provider reply is never served as a page', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<script>alert(1)</script>', { headers: { 'Content-Type': 'text/html' } }))
  const res = await worker.fetch(new Request('https://app.invalid/api/hadith?apiKey=synthetic'))
  assert.match(res.headers.get('content-type')!, /^application\/json/)
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
})

test('an oversized error report is refused even without a stated length', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const body = new ReadableStream({ start(c) { for (let i = 0; i < 10; i++) c.enqueue(new TextEncoder().encode('x'.repeat(1000))); c.close() } })
  const res = await worker.fetch(new Request('https://app.invalid/api/errors', { method: 'POST', body, duplex: 'half' } as RequestInit))
  assert.equal(res.status, 400)
  assert.equal(log.mock.callCount(), 0)
})
