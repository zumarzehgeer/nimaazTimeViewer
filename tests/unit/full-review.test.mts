// Faults found in the review of the whole codebase.
import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import { settingsChanges } from '../../src/settings/changes.ts'
import { mergeEdits } from '../../src/settings/mergeEdits.ts'
import { setAdjustment, upgradeSettings } from '../../src/settings/settings.ts'
import { FIRST_RETRY_MS, keepWatching } from '../../src/cloud/keepWatching.ts'
import { CHECK_MS, keepCurrent } from '../../src/display/keepCurrent.ts'
import { cacheHadith, cachedHadith, hadithKey, MAX_CACHED_HADITH } from '../../src/display/hadithCache.ts'
import { tickerSeconds } from '../../src/display/ticker.ts'
import { millisecondsUntil, wallClock } from '../../src/prayer-times/time.ts'

const settings = upgradeSettings({ mosqueName: 'A', adjustments: { Fajr: 2 } })

test('a save sends only what changed, map entries one at a time', () => {
  let next = setAdjustment(settings, 'Maghrib', -5)
  next = { ...setAdjustment(next, 'Fajr', 0), mosqueName: 'B' }
  assert.deepEqual(settingsChanges(settings, next).sort((a, b) => a.path.join().localeCompare(b.path.join())), [
    { path: ['adjustments', 'Fajr'], value: undefined },
    { path: ['adjustments', 'Maghrib'], value: -5 },
    { path: ['mosqueName'], value: 'B' },
  ])
  assert.deepEqual(settingsChanges(settings, { ...settings }), [])
})

test('a choice that belongs together is sent whole', () => {
  const location = { lat: 1, lng: 2, label: 'X' }
  assert.deepEqual(settingsChanges(settings, { ...settings, location }), [{ path: ['location'], value: location }])
})

test('a value changed in setup and then changed back is saved', () => {
  const start = upgradeSettings({})
  const entered = setAdjustment(start, 'Fajr', 5)
  const first = mergeEdits(start, entered, mergeEdits(start, entered, start))
  // Back to what setup opened with: it differs from what was last saved.
  const second = mergeEdits(entered, start, mergeEdits(start, start, first))
  assert.deepEqual(second.adjustments, {})
})

test('a listener that fails is started again, and at once when the connection returns', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const network = new EventTarget()
  let starts = 0
  let fail: (error: Error) => void = () => {}
  const stop = keepWatching((_working, failed) => { starts++; fail = failed; return () => {} }, () => {}, network)
  network.dispatchEvent(new Event('online'))
  assert.equal(starts, 1, 'a working listener is left alone')
  fail(new Error('refused'))
  mock.timers.tick(FIRST_RETRY_MS)
  assert.equal(starts, 2)
  fail(new Error('refused'))
  network.dispatchEvent(new Event('online'))
  assert.equal(starts, 3)
  stop()
  mock.timers.tick(60 * 60_000)
  assert.equal(starts, 3)
  mock.timers.reset()
})

test('a hadith that fails to load is tried again', async (t) => {
  t.mock.method(console, 'error', () => {})
  mock.timers.enable({ apis: ['setInterval', 'Date'] })
  const settle = () => new Promise((resolve) => setImmediate(resolve))
  const shown: string[] = []
  let online = false
  const stop = keepCurrent({ target: () => 'pinned', key: (k) => k, load: async (k) => { if (!online) throw new Error('offline'); return k }, show: (v) => { shown.push(v) } }, new EventTarget())
  await settle()
  online = true
  mock.timers.tick(CHECK_MS)
  await settle()
  mock.timers.tick(CHECK_MS)
  await settle()
  assert.deepEqual(shown, ['pinned'], 'loaded once it can be, and not again after that')
  stop()
  mock.timers.reset()
})

test('the hadith kept in the browser stay few, and a full store does not matter', () => {
  const entries = new Map<string, string>([['other', 'kept']])
  const storage = {
    get length() { return entries.size },
    key: (i: number) => [...entries.keys()][i] ?? null,
    getItem: (k: string) => entries.get(k) ?? null,
    setItem: (k: string, v: string) => { entries.set(k, v) },
    removeItem: (k: string) => { entries.delete(k) },
  } as unknown as Storage
  const hadith = { number: '1', english: 'e', arabic: 'a', chapter: '', source: 's', collection: 'sahih-bukhari' as const }
  for (let i = 1; i <= 500; i++) cacheHadith(storage, hadithKey('sahih-bukhari', i), hadith)
  assert.ok(entries.size <= MAX_CACHED_HADITH + 1)
  assert.equal(entries.get('other'), 'kept')
  assert.deepEqual(cachedHadith(storage, hadithKey('sahih-bukhari', 500)), hadith)
  assert.doesNotThrow(() => cacheHadith({ ...storage, length: 0, setItem: () => { throw new Error('full') } } as unknown as Storage, 'hadith-x', hadith))
})

test('the mosque clock is right in the hour the device skips', () => {
  const before = process.env.TZ
  process.env.TZ = 'Europe/London' // clocks go from 01:00 to 02:00 on 28 March 2027
  try {
    const instant = new Date(Date.UTC(2027, 2, 27, 20, 0)) // 01:30 on the 28th in Kolkata
    const wall = wallClock(instant, 'Asia/Kolkata')
    assert.deepEqual([wall.getDate(), wall.getHours(), wall.getMinutes()], [28, 1, 30])
    assert.equal(millisecondsUntil(new Date(2027, 2, 28, 5, 0), instant, 'Asia/Kolkata'), 3.5 * 3_600_000)
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
})

test('longer announcements scroll for longer', () => {
  assert.equal(tickerSeconds(['Short']), 30)
  assert.ok(tickerSeconds(Array(10).fill('x'.repeat(150))) > 300)
})
