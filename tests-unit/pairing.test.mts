import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CODE_LENGTH, confirmationCode, createTvKeys, newPairingId, pairingLink, readPairingLink, sameCode, seal, unseal } from '../src/lib/pairing.ts'

const secret = { email: 'synthetic@example.invalid', password: 'synthetic پاس ورڈ 123' }

test('only the TV that showed the key can read the sign-in, and only for that pairing', async () => {
  const id = newPairingId(), tv = await createTvKeys(), other = await createTvKeys()
  const sealed = await seal(tv.publicKey, id, secret)
  assert.deepEqual(await unseal(tv.privateKey, id, sealed), secret)
  assert.ok(!JSON.stringify(sealed).includes('synthetic'))
  await assert.rejects(unseal(other.privateKey, id, sealed))
  await assert.rejects(unseal(tv.privateKey, newPairingId(), sealed))
  const changed = { ...sealed, data: (sealed.data[0] === 'A' ? 'B' : 'A') + sealed.data.slice(1) }
  await assert.rejects(unseal(tv.privateKey, id, changed))
})

test('the link keeps the key out of what is sent to a server, and the code follows the key', async () => {
  const id = newPairingId(), tv = await createTvKeys()
  const url = new URL(pairingLink('https://example.invalid', id, tv.publicKey))
  assert.ok(!url.search.includes(tv.publicKey))
  assert.deepEqual(readPairingLink(url.search, url.hash), { id, publicKey: tv.publicKey })
  assert.equal(readPairingLink('?pair=nonsense', url.hash), null)
  assert.equal(readPairingLink(url.search, ''), null)
  const code = await confirmationCode(id, tv.publicKey)
  assert.equal(code.length, CODE_LENGTH)
  assert.equal(await confirmationCode(id, tv.publicKey), code)
  assert.ok(sameCode(` ${code.toLowerCase().slice(0, 3)} ${code.slice(3)}`, code))
  assert.ok(!sameCode(code.slice(1), code))
})
