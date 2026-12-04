import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildReport, createReporter, MAX_REPORTS, scrub } from '../../src/shared/errorReport.ts'
import worker from '../../server/index.js'

test('reports carry no emails, query strings, keys or account ids', () => {
  assert.equal(scrub('no user admin@mosque.example.in here'), 'no user [email] here')
  assert.equal(scrub('GET https://x.test/api/hadith?apiKey=abc&page=2 failed'), 'GET https://x.test/api/hadith failed')
  assert.equal(scrub('at f (https://x.test/assets/a.js?v=1:10:5)'), 'at f (https://x.test/assets/a.js:10:5)')
  assert.equal(scrub('apiKey=abc123 token=zzz'), 'apiKey=[removed] token=[removed]')
  assert.equal(scrub('denied at users/Ab12Cd/config/mosque'), 'denied at users/[id]/config/mosque')
})

test('a report is short and each error is sent once, up to a limit', () => {
  const report = buildReport(new TypeError('x'.repeat(1000)), '/')
  assert.equal(report.message.length, 300)
  assert.ok(report.stack.length <= 1500)
  assert.equal(buildReport('plain', '/').message, 'plain')
  const sent: string[] = []
  const send = createReporter((r) => sent.push(r.message), () => '/')
  send(new Error('one')); send(new Error('one'))
  assert.equal(sent.length, 1)
  for (let i = 0; i < 50; i++) send(new Error(`e${i}`))
  assert.equal(sent.length, MAX_REPORTS)
})

test('the worker logs a report and refuses anything else', async (t) => {
  const logged: string[] = []
  t.mock.method(console, 'error', (...args: unknown[]) => { logged.push(args.join(' ')) })
  const post = (body: string) => worker.fetch(new Request('https://x.test/api/errors', { method: 'POST', body }))
  assert.equal((await post(JSON.stringify({ message: 'Error: boom', stack: '', path: '/', extra: 'ignored' }))).status, 204)
  assert.equal(logged.length, 1)
  assert.match(logged[0], /boom/)
  assert.doesNotMatch(logged[0], /ignored/)
  assert.equal((await post('not json')).status, 400)
  assert.equal((await post(JSON.stringify({ message: 'x'.repeat(5000) }))).status, 400)
  assert.equal((await worker.fetch(new Request('https://x.test/api/errors'))).status, 405)
  assert.equal(logged.length, 1)
})
