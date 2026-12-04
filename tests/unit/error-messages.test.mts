import test from 'node:test'
import assert from 'node:assert/strict'
import { accountProblem, getErrorMessage } from '../../src/account/authMessages.ts'
import { hadithErrorMessage } from '../../src/display/hadithError.ts'
import { fetchJson, ServiceError } from '../../src/shared/fetchJson.ts'

// The codes were read from the Firebase SDK, including the ones it builds for a refused web address.
test('each sign-in failure has its own message', () => {
  assert.equal(getErrorMessage('auth/invalid-credential'), 'Incorrect email or password.')
  assert.equal(getErrorMessage('auth/user-not-found'), 'Incorrect email or password.')
  assert.equal(getErrorMessage('auth/missing-password'), 'Please enter your password.')
  assert.equal(getErrorMessage('auth/password-does-not-meet-requirements'), 'Choose a longer or stronger password.')
  assert.equal(getErrorMessage('auth/user-disabled'), 'This account has been disabled.')
  for (const code of [
    'auth/permission-denied-on-the-service.',
    'auth/requests-from-referer-http://localhost:5173/-are-blocked.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.',
  ]) assert.match(getErrorMessage(code), /refused this web address/)
  assert.equal(getErrorMessage('auth/internal-error'), 'Something went wrong. Please try again.')
  assert.equal(accountProblem('auth/invalid-credential'), null)
})

test('a service failure says what happened', async (context) => {
  const reply = (run: () => Promise<Response>) => context.mock.method(globalThis, 'fetch', run)
  reply(async () => new Response('{}', { status: 502 }))
  await assert.rejects(fetchJson('https://example.invalid'), { message: 'The service answered with error 502.', status: 502 })
  reply(async () => new Response('<html>'))
  await assert.rejects(fetchJson('https://example.invalid'), { message: 'The service sent a reply that could not be read.' })
  reply(async () => { throw new TypeError('Failed to fetch') })
  await assert.rejects(fetchJson('https://example.invalid'), { message: 'The service could not be reached.' })
})

test('a failed hadith preview blames the key, the number, the service or the connection', () => {
  assert.match(hadithErrorMessage(new ServiceError('', 401)), /API key/)
  assert.match(hadithErrorMessage(new ServiceError('', 404)), /that number/)
  assert.match(hadithErrorMessage(new ServiceError('', 502)), /Try again later/)
  assert.match(hadithErrorMessage(new ServiceError('')), /connection/)
})
