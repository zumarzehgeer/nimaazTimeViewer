import test from 'node:test'
import assert from 'node:assert/strict'
import { BEACON_SRC, cloudflareAnalytics } from '../../vite-plugins/cloudflareAnalytics.ts'

const tags = (token: string | undefined) => (cloudflareAnalytics(token).transformIndexHtml as () => unknown)()

test('no token, or a blank one, adds nothing to the page', () => {
  assert.deepEqual(tags(undefined), [])
  assert.deepEqual(tags('   '), [])
})

test('a token adds one deferred beacon carrying only that token', () => {
  assert.deepEqual(tags(' abc123 '), [{
    tag: 'script',
    attrs: { defer: true, src: BEACON_SRC, 'data-cf-beacon': '{"token":"abc123"}' },
    injectTo: 'body',
  }])
})
