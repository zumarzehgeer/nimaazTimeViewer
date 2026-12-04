import { test } from 'node:test'
import assert from 'node:assert/strict'
import { managerEmail, mosqueLink, readManaging, readMosqueLink } from '../src/lib/managers.ts'

const mosque = 'AbC123def456ghi789'

test('addresses are listed in the form the rules compare, and nothing that is not an address', () => {
  assert.equal(managerEmail('  Helper@Example.Invalid '), 'helper@example.invalid')
  for (const bad of ['', 'helper', 'helper@host', 'a b@example.invalid', 'a/b@example.invalid', `${'x'.repeat(250)}@example.invalid`]) {
    assert.equal(managerEmail(bad), null, bad)
  }
})

test('a mosque link and the remembered mosque are checked before use', () => {
  assert.equal(readMosqueLink(new URL(mosqueLink('https://example.invalid', mosque)).search), mosque)
  assert.equal(readMosqueLink('?mosque=../users'), null)
  assert.equal(readMosqueLink(''), null)
  const storage = (value: string | null) => ({ getItem: () => value })
  assert.deepEqual(readManaging(storage(JSON.stringify({ mosque, confirmed: true })), 'me'), { mosque, confirmed: true })
  assert.deepEqual(readManaging(storage(JSON.stringify({ mosque })), 'me'), { mosque, confirmed: false })
  assert.equal(readManaging(storage(JSON.stringify({ mosque })), mosque), null)
  assert.equal(readManaging(storage('broken'), 'me'), null)
})
