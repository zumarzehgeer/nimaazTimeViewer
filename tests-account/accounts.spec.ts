import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { initializeApp, deleteApp, type FirebaseApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDocFromServer, terminate, serverTimestamp, Timestamp } from 'firebase/firestore'
import { DEFAULT_SETTINGS } from '../src/types/index'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { readFile } from 'node:fs/promises'

const password = 'synthetic-test-only-123!'
const clients: { app: FirebaseApp; uid: string; email: string; db: ReturnType<typeof getFirestore> }[] = []
const initialSettings = { ...DEFAULT_SETTINGS, mosqueName: 'Account A', location: { label: 'Synthetic location', lat: 1, lng: 1 }, hadith: { ...DEFAULT_SETTINGS.hadith, enabled: false } }

test.beforeAll(async () => {
  if (process.env.GCLOUD_PROJECT !== 'demo-nimaaz' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') throw new Error('Local demo emulators required')
  for (let i = 0; i < 2; i++) {
    const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `account-${i}-${Date.now()}`)
    const auth = getAuth(app)
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    const db = getFirestore(app)
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    const email = `account-${i}-${Date.now()}@example.invalid`
    const { user } = await createUserWithEmailAndPassword(auth, email, password)
    clients.push({ app, db, email, uid: user.uid })
  }
  await setDoc(doc(clients[0].db, 'users', clients[0].uid, 'config', 'mosque'), initialSettings)
})
test.afterAll(async () => {
  for (const { app, db } of clients) { await terminate(db); await deleteApp(app) }
})

async function providers(context: BrowserContext) {
  // Provider data is synthetic; Auth and Firestore are real local emulator calls.
  await context.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (['127.0.0.1', 'localhost'].includes(url.hostname)) return route.continue()
    if (url.hostname === 'api.aladhan.com' && url.pathname.includes('/timings/')) {
      return route.fulfill({ json: { code: 200, data: {
        timings: { Fajr: '05:30', Sunrise: '06:45', Dhuhr: '12:30', Asr: '15:30', Maghrib: '17:45', Isha: '19:15' },
        date: { hijri: { date: '01-01-1448', day: '1', weekday: { en: 'Synthetic', ar: '' }, month: { number: 1, en: 'Synthetic', ar: '' }, year: '1448' } },
        meta: { method: { name: 'Synthetic' } },
      } } })
    }
    if (url.hostname === 'api.aladhan.com' && url.pathname.includes('/methods')) return route.fulfill({ json: { data: {} } })
    if (url.hostname === 'nominatim.openstreetmap.org') return route.fulfill({ json: [{ place_id: 1, display_name: 'Synthetic City, Example', lat: '1', lon: '1' }] })
    return route.abort()
  })
}
/** A fixed-offset zone where it is now between 2 and 4 AM: night, and far from every synthetic prayer time. */
function nightZone() {
  return Array.from({ length: 27 }, (_, i) => `Etc/GMT${i - 14 >= 0 ? '+' : ''}${i - 14}`)
    .find((name) => [2, 3].includes(Number(new Intl.DateTimeFormat('en-GB', { timeZone: name, hour: 'numeric', hourCycle: 'h23' }).format(new Date()))))!
}
/** A fresh account with the given settings, signed in on this page. Returns a reader of its stored settings. */
async function freshAccount(page: Page, context: BrowserContext, tag: string, settings: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `${tag}-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `${tag}-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  const config = doc(db, 'users', user.uid, 'config', 'mosque')
  await setDoc(config, { ...initialSettings, ...settings })
  await providers(context)
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
  return { uid: user.uid, db, stored: async () => (await getDocFromServer(config)).data() }
}
async function signIn(page: Page, index: number) {
  await page.getByPlaceholder('admin@mosque.com').fill(clients[index].email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
}

test('sign-in, live settings subscription, offline edits and account isolation', async ({ page, context, browser }) => {
  await providers(context)
  await page.goto('/')
  await signIn(page, 0)
  await expect(page.getByText('Account A', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Account A', { exact: true })).toBeVisible()

  // A second signed-in browser receives changes via the real Firestore listener.
  const secondContext = await browser.newContext()
  try {
    await providers(secondContext)
    const second = await secondContext.newPage()
    await second.goto('/')
    await signIn(second, 0)
    await expect(second.getByText('Account A', { exact: true })).toBeVisible()
    await context.setOffline(true)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByPlaceholder('e.g. Masjid Al-Nur').fill('Offline edit from A')
    await page.getByRole('button', { name: 'Save Settings', exact: true }).click()
    await expect(page.getByText('Offline edit from A', { exact: true })).toBeVisible()
    await context.setOffline(false)
    await expect(second.getByText('Offline edit from A', { exact: true })).toBeVisible({ timeout: 15000 })
    await expect.poll(async () => (await getDocFromServer(doc(clients[0].db, 'users', clients[0].uid, 'config', 'mosque'))).data()?.mosqueName).toBe('Offline edit from A')

    // Sign out A, then sign in B with no config: neither UI nor Firestore may inherit A.
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByRole('button', { name: 'Account', exact: true }).filter({ visible: true }).click()
    await page.getByRole('button', { name: 'Sign Out', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible()
    await signIn(page, 1)
    await expect(page.getByText('Set your mosque location to get started', { exact: true })).toBeVisible()
    await expect(page.getByText('Offline edit from A', { exact: true })).toHaveCount(0)
    expect((await getDocFromServer(doc(clients[1].db, 'users', clients[1].uid, 'config', 'mosque'))).exists()).toBe(false)
  } finally {
    await context.setOffline(false)
    await secondContext.close()
  }
})

test('a missing account config never imports an unowned legacy browser setting', async ({ page, context }) => {
  await providers(context)
  await page.addInitScript(settings => localStorage.setItem('nimaaz-settings', JSON.stringify(settings)), initialSettings)
  await page.goto('/')
  await signIn(page, 1)
  await expect(page.getByText('Set your mosque location to get started', { exact: true })).toBeVisible()
  expect((await getDocFromServer(doc(clients[1].db, 'users', clients[1].uid, 'config', 'mosque'))).exists()).toBe(false)
})

test('sign-up persists a profile and settings under the new authenticated UID', async ({ page, context }) => {
  await providers(context)
  await page.goto('/')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await page.getByPlaceholder('e.g. Masjid Al-Nur').fill('Synthetic signup mosque')
  await page.getByLabel('School of practice').selectOption('hanafi')
  await page.getByPlaceholder('Search city...').fill('Synthetic')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByText('Synthetic City, Example', { exact: true }).click()
  const email = `signup-${Date.now()}@example.invalid`
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('At least 6 characters').fill(password)
  await page.getByRole('checkbox', { name: /I am 18 or older/ }).check()
  await page.getByRole('button', { name: 'Create Account', exact: true }).click()
  await expect(page.getByText('Synthetic signup mosque', { exact: true })).toBeVisible()
  // A new account is taken through the setup steps; what is entered there is saved.
  const setup = page.getByRole('dialog', { name: 'Your mosque' })
  await expect(setup).toBeVisible()
  await setup.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('list', { name: "Today's times" }).getByRole('listitem')).toHaveCount(6)
  await page.getByLabel('Maghrib adjustment (minutes)').fill('2')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByLabel('Fajr iqamah minutes').fill('25')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('button', { name: 'Finish setup', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const { user } = await signInWithEmailAndPassword(getAuth(clients[1].app), email, password)
  await expect.poll(async () => (await getDocFromServer(doc(clients[1].db, 'users', user.uid, 'config', 'mosque'))).data()?.setupDone).toBe(true)
  // A finished setup stays finished after a reload.
  await page.reload()
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Auth resolves before the asynchronous profile/config writes finish.
  await expect.poll(async () => (await getDocFromServer(doc(clients[1].db, 'users', user.uid, 'profile', 'info'))).data()).toMatchObject({ uid: user.uid, email, mosqueName: 'Synthetic signup mosque', privacy: { kind: 'consented' } })
  await expect.poll(async () => (await getDocFromServer(doc(clients[1].db, 'users', user.uid, 'config', 'mosque'))).data()).toMatchObject({ mosqueName: 'Synthetic signup mosque', location: { lat: 1, lng: 1 }, school: 'hanafi', asrMethod: 'hanafi', hadith: { enabled: false }, setupDone: true, adjustments: { Maghrib: 2 }, iqamahOffsets: { Fajr: 25 } })
})

test('a forgotten password sends a reset link without revealing whether an account exists', async ({ page, context }) => {
  await providers(context)
  await page.goto('/')
  await page.getByRole('button', { name: 'Forgot password?', exact: true }).click()
  await page.getByPlaceholder('admin@mosque.com').fill(clients[1].email)
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click()
  const sent = page.getByText(/a password reset link is on its way/)
  await expect(sent).toBeVisible()
  // The Auth emulator records outgoing emails instead of sending them.
  await expect.poll(async () => {
    const res = await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-nimaaz/oobCodes')
    const { oobCodes = [] } = await res.json() as { oobCodes?: { email: string; requestType: string }[] }
    return oobCodes.some((code) => code.email === clients[1].email && code.requestType === 'PASSWORD_RESET')
  }).toBe(true)

  await page.getByPlaceholder('admin@mosque.com').fill(`unknown-${Date.now()}@example.invalid`)
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click()
  await expect(sent).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to sign in', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible()
})

test('prayer times that fail to load can be retried at once', async ({ page, context }) => {
  let available = false
  await providers(context)
  // Registered last, so it runs first: fail the prayer-time provider until it is "back".
  await context.route('https://api.aladhan.com/**', (route) => {
    if (!available && route.request().url().includes('/timings/')) return route.abort()
    return route.fallback()
  })
  await page.goto('/')
  await signIn(page, 0)
  await expect(page.getByText('Prayer times could not be loaded.', { exact: true })).toBeVisible()
  available = true
  await page.getByRole('button', { name: 'Try again now', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
  await expect(page.getByText('Prayer times could not be loaded.', { exact: true })).toHaveCount(0)
})

test('a denied signup batch leaves no partial settings and can retry the same email', async ({ page, context }) => {
  const rules = await readFile('firestore.rules', 'utf8')
  const loadRules = (text: string) => initializeTestEnvironment({
    projectId: 'demo-nimaaz', firestore: { host: '127.0.0.1', port: 8080, rules: text },
  })
  // Only the local emulator changes rules. Deny one of the two signup documents.
  const denied = await loadRules(rules.replace('allow create, update: if owns(uid) && request.resource.data.uid == uid;', 'allow create, update: if false;'))
  const email = `retry-${Date.now()}@example.invalid`
  try {
    await providers(context)
    await page.goto('/')
    await page.getByRole('button', { name: 'Create account', exact: true }).click()
    await page.getByPlaceholder('e.g. Masjid Al-Nur').fill('Retry signup mosque')
    await page.getByLabel('School of practice').selectOption('ahl-e-hadith')
    await page.getByPlaceholder('Search city...').fill('Synthetic')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await page.getByText('Synthetic City, Example', { exact: true }).click()
    await page.getByPlaceholder('admin@mosque.com').fill(email)
    await page.getByPlaceholder('At least 6 characters').fill(password)
    await page.getByRole('checkbox', { name: /I am 18 or older/ }).check()
    await page.getByRole('button', { name: 'Create Account', exact: true }).click()
    await expect(page.getByText('Setup could not be saved. No account was kept; please try again.', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create Account', exact: true })).toBeEnabled()
    // Rules-disabled inspection verifies both documents were absent after rollback.
    await denied.withSecurityRulesDisabled(async ctx => {
      const { getDocs, collectionGroup } = await import('firebase/firestore')
      const profiles = await getDocs(collectionGroup(ctx.firestore(), 'profile'))
      expect(profiles.docs.some(d => d.data().email === email)).toBe(false)
      const configs = await getDocs(collectionGroup(ctx.firestore(), 'config'))
      expect(configs.docs.some(d => d.data().mosqueName === 'Retry signup mosque')).toBe(false)
    })
    const restored = await loadRules(rules)
    await restored.cleanup()
    // The form stays mounted; its values survive and creation can be retried.
    await page.getByRole('button', { name: 'Create Account', exact: true }).click()
    await expect(page.getByText('Retry signup mosque', { exact: true })).toBeVisible()
  } finally {
    const restored = await loadRules(rules)
    await restored.cleanup()
    await denied.cleanup()
  }
})

test('an account can be deleted with its password, removing every document it owns', async ({ page, context }) => {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `delete-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `delete-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  const paths = [['config', 'mosque'], ['profile', 'info'], ['prayerCache', '2026-11'], ['prayerCache', '2026-12'], ['media', 'poster'], ['screens', 'hall'], ['managers', 'helper@example.invalid']]
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Deleted mosque' })
  await setDoc(doc(db, 'users', user.uid, 'profile', 'info'), { uid: user.uid, email, mosqueName: 'Deleted mosque', phoneNumber: '', location: null, createdAt: 0 })
  await setDoc(doc(db, 'users', user.uid, 'prayerCache', '2026-11'), { days: {} })
  await setDoc(doc(db, 'users', user.uid, 'prayerCache', '2026-12'), { days: {} })
  await setDoc(doc(db, 'users', user.uid, 'media', 'poster'), { image: 'data:image/jpeg;base64,AAAA', caption: '', createdAt: 0 })
  await setDoc(doc(db, 'users', user.uid, 'screens', 'hall'), { name: 'Hall', lastSeen: serverTimestamp() })
  await setDoc(doc(db, 'users', user.uid, 'managers', 'helper@example.invalid'), { addedAt: serverTimestamp() })
  await terminate(db)
  await deleteApp(app)

  await providers(context)
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Deleted mosque', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Account', exact: true }).click()
  await page.getByRole('button', { name: 'Delete account…', exact: true }).click()

  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Delete permanently', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('That password is not correct.')

  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Delete permanently', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible()
  expect(await page.evaluate((uid) => localStorage.getItem(`nimaaz-settings:${uid}`), user.uid)).toBeNull()

  const lookup = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:lookup?key=demo-browser-test-key', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ localId: [user.uid] }),
  })
  expect(((await lookup.json()) as { users?: unknown[] }).users ?? []).toHaveLength(0)
  const env = await initializeTestEnvironment({ projectId: 'demo-nimaaz', firestore: { host: '127.0.0.1', port: 8080, rules: await readFile('firestore.rules', 'utf8') } })
  try {
    await env.withSecurityRulesDisabled(async ctx => {
      const { getDoc, doc: docRef } = await import('firebase/firestore')
      for (const [kind, id] of paths) {
        expect((await getDoc(docRef(ctx.firestore(), 'users', user.uid, kind, id))).exists(), `${kind}/${id}`).toBe(false)
      }
    })
  } finally {
    await env.cleanup()
  }
})

test("on-device calculation shows the mosque's times with the prayer-time service unreachable, whatever the screen's time zone", async ({ browser }) => {
  const { calculateDay } = await import('../src/lib/calculate.ts')
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `device-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `device-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  const location = { label: 'Srinagar', lat: 34.08, lng: 74.8 }
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Device mosque', location, methodId: 1, calculationSource: 'device', timeZone: 'Asia/Kolkata' })
  await terminate(db)
  await deleteApp(app)

  // A screen set to New York time showing a Srinagar mosque, whose browser cannot reach AlAdhan at all.
  const context = await browser.newContext({ timezoneId: 'America/New_York' })
  const aladhan: string[] = []
  await providers(context)
  await context.route('https://api.aladhan.com/**', (route) => {
    if (!route.request().url().includes('nextHijriHoliday')) aladhan.push(route.request().url())
    return route.abort()
  })
  const page = await context.newPage()
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Device mosque', { exact: true })).toBeVisible()

  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  const expected = calculateDay(today, { lat: 34.08, lng: 74.8, methodId: 1, asrMethod: 'standard' }, 'Asia/Kolkata').timings
  const twelveHour = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}` }
  for (const key of ['Fajr', 'Maghrib']) {
    await expect(page.getByText(twelveHour(expected[key]), { exact: true }).filter({ visible: true }).first()).toBeVisible()
  }
  await expect(page.getByText('University of Islamic Sciences, Karachi').filter({ visible: true }).first()).toBeVisible()
  await expect(page.getByText('Prayer times could not be loaded.')).toHaveCount(0)
  expect(aladhan).toEqual([])
  await context.close()
})

test('an Eid prayer announcement set in Settings is saved and shown on the display', async ({ browser }) => {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `eid-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `eid-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Eid mosque', timeZone: 'UTC' })

  const context = await browser.newContext({ timezoneId: 'UTC' })
  await providers(context)
  const page = await context.newPage()
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Eid mosque', { exact: true })).toBeVisible()

  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Notices', exact: true }).filter({ visible: true }).click()
  await page.getByLabel('Eid date').fill(tomorrow)
  await page.getByLabel('Jamaat 1 time').fill('08:30')
  await page.getByLabel('Jamaat 2 time').fill('07:00')
  await page.getByRole('button', { name: 'Add Eid announcement', exact: true }).click()
  await expect(page.getByRole('list', { name: 'Eid announcements' }).getByText('7:00 AM · 8:30 AM')).toBeVisible()
  await page.getByRole('button', { name: 'Save Settings', exact: true }).click()

  const banner = page.getByRole('region', { name: 'Eid al-Fitr prayer' }).filter({ visible: true }).first()
  await expect(banner).toBeVisible()
  await expect(banner.getByText(/^Tomorrow · /)).toBeVisible()
  await expect(banner.getByText('7:00 AM', { exact: true })).toBeVisible()
  await expect(banner.getByText('8:30 AM', { exact: true })).toBeVisible()
  await expect.poll(async () => (await getDocFromServer(doc(db, 'users', user.uid, 'config', 'mosque'))).data()?.eidAnnouncements?.[0]?.times).toEqual(['07:00', '08:30'])
  await context.close()
  await terminate(db)
  await deleteApp(app)
})

test('a new version is loaded on the display at a quiet moment, never with Settings open', async ({ browser }) => {
  const zone = nightZone()
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `update-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `update-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Update mosque', timeZone: zone })
  await terminate(db)
  await deleteApp(app)

  const context = await browser.newContext()
  await providers(context)
  const page = await context.newPage()
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Update mosque', { exact: true })).toBeVisible()

  const marker = () => page.evaluate(() => (window as unknown as { beforeUpdate?: boolean }).beforeUpdate === true)
  await page.evaluate(() => { (window as unknown as { beforeUpdate: boolean }).beforeUpdate = true })
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('nimaaz:update-ready')))
  await page.waitForTimeout(1500)
  expect(await marker()).toBe(true)
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect.poll(marker).toBe(false)
  await expect(page.getByText('Update mosque', { exact: true })).toBeVisible()
  await context.close()
})

test('the theme follows prayer times on its own until a fixed theme is chosen for this screen', async ({ browser }) => {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `theme-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `theme-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Theme mosque', timeZone: nightZone() })
  await terminate(db)
  await deleteApp(app)

  const context = await browser.newContext()
  await providers(context)
  const page = await context.newPage()
  // A light theme left from before: automatic mode still turns dark at night.
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('nimaaz-theme', 'light'); sessionStorage.setItem('seeded', '1') } })
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Theme mosque', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Switch to light theme', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click()
  await page.reload()
  await expect(page.getByText('Theme mosque', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Switch to dark theme', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const choice = page.getByLabel('Theme on this screen')
  await expect(choice).toHaveValue('light')
  await choice.selectOption('auto')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Switch to light theme', exact: true })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('nimaaz-theme-mode'))).toBe('auto')
  await context.close()
})

test('an unverified account is prompted, and the prompt clears once the emailed link is opened', async ({ page, context }) => {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `verify-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `verify-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Verify mosque' })
  await terminate(db)
  await deleteApp(app)

  await providers(context)
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  const prompt = page.getByRole('region', { name: 'Verify your email' })
  await expect(prompt).toContainText(email)
  await prompt.getByRole('button', { name: "I've verified", exact: true }).click()
  await expect(prompt.getByRole('status')).toHaveText('Not verified yet. Open the link in the email, then check again.')
  await prompt.getByRole('button', { name: 'Send link', exact: true }).click()
  await expect(prompt.getByRole('status')).toHaveText('Link sent. Check your inbox and spam folder.')

  const { oobCodes } = await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-nimaaz/oobCodes')).json() as { oobCodes: { email: string; requestType: string; oobLink: string }[] }
  const sent = oobCodes.filter((code) => code.email === email && code.requestType === 'VERIFY_EMAIL').at(-1)
  expect(sent).toBeDefined()
  expect((await fetch(sent!.oobLink)).ok).toBe(true)
  await prompt.getByRole('button', { name: "I've verified", exact: true }).click()
  await expect(prompt).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Account', exact: true }).click()
  await expect(page.getByText(`${email}: verified`)).toBeVisible()
})

test('"Later" hides the verification prompt on that screen, across reloads', async ({ page, context }) => {
  await providers(context)
  await page.goto('/')
  await signIn(page, 0)
  const prompt = page.getByRole('region', { name: 'Verify your email' })
  await prompt.getByRole('button', { name: 'Later', exact: true }).click()
  await expect(prompt).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
  await expect(prompt).toHaveCount(0)
})

test('an existing account is shown the updated privacy notice once, and it is recorded on the account', async ({ page, context, browser }) => {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `privacy-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `privacy-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Privacy mosque' })
  await setDoc(doc(db, 'users', user.uid, 'profile', 'info'), { uid: user.uid, email, mosqueName: 'Privacy mosque', phoneNumber: '', location: null, createdAt: 0 })

  const signInHere = async (target: Page) => {
    await target.goto('/')
    await target.getByPlaceholder('admin@mosque.com').fill(email)
    await target.getByPlaceholder('••••••••').fill(password)
    await target.getByRole('button', { name: 'Sign In', exact: true }).click()
    await expect(target.getByText('Privacy mosque', { exact: true })).toBeVisible()
  }
  await providers(context)
  await signInHere(page)
  const notice = page.getByRole('region', { name: 'Privacy notice update' })
  await notice.getByRole('button', { name: "OK, I've seen it", exact: true }).click()
  await expect(notice).toHaveCount(0)
  await expect.poll(async () => (await getDocFromServer(doc(db, 'users', user.uid, 'profile', 'info'))).data()?.privacy?.kind).toBe('seen')
  expect((await getDocFromServer(doc(db, 'users', user.uid, 'profile', 'info'))).data()?.mosqueName).toBe('Privacy mosque')

  // Another browser reads the record from the account and does not ask again.
  const second = await browser.newContext()
  await providers(second)
  const other = await second.newPage()
  await signInHere(other)
  await other.waitForTimeout(1500)
  await expect(other.getByRole('region', { name: 'Privacy notice update' })).toHaveCount(0)
  await second.close()
  await terminate(db)
  await deleteApp(app)
})

test('settings can be downloaded and restored, from a file or a daily copy', async ({ page, context }) => {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `backup-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `backup-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  const config = doc(db, 'users', user.uid, 'config', 'mosque')
  await setDoc(config, { ...initialSettings, mosqueName: 'Original mosque', announcements: ['Keep me'], hadith: { ...initialSettings.hadith, hadithApiKey: 'synthetic-key' } })
  const stored = async () => (await getDocFromServer(config)).data()

  await providers(context)
  await page.goto('/')
  await page.getByPlaceholder('admin@mosque.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Original mosque', { exact: true })).toBeVisible()
  const openSettings = () => page.getByRole('button', { name: 'Settings', exact: true }).click()
  const openAccount = () => page.getByRole('button', { name: 'Account', exact: true }).click()
  const save = () => page.getByRole('button', { name: 'Save Settings', exact: true }).click()

  await openSettings()
  await openAccount()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download backup', exact: true }).click()
  const text = await readFile(await (await downloading).path(), 'utf8')
  expect(text).not.toContain('synthetic-key')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()

  const rename = async (name: string) => {
    await openSettings()
    await page.getByPlaceholder('e.g. Masjid Al-Nur').fill(name)
    await save()
    await expect.poll(async () => (await stored())?.mosqueName).toBe(name)
  }

  await rename('Changed mosque')
  await openSettings()
  await openAccount()
  await page.getByLabel('Backup file').setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toHaveText('This file is not a settings backup.')
  await page.getByLabel('Backup file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await expect(page.getByText(/^Loaded into Settings/)).toBeVisible()
  await save()
  await expect(page.getByText('Original mosque', { exact: true })).toBeVisible()
  await expect.poll(stored).toMatchObject({ mosqueName: 'Original mosque', announcements: ['Keep me'], hadith: { hadithApiKey: 'synthetic-key' } })

  // The copy taken when the screen first loaded brings the original back too.
  await rename('Changed again')
  await openSettings()
  await openAccount()
  await page.getByRole('list', { name: 'Automatic copies' }).getByRole('button', { name: 'Restore', exact: true }).first().click()
  await save()
  await expect.poll(async () => (await stored())?.mosqueName).toBe('Original mosque')
  await terminate(db)
  await deleteApp(app)
})

test("further Jumu'ah congregations added in Settings are saved", async ({ page, context }) => {
  const account = await freshAccount(page, context, 'jumuah', { mosqueName: 'Jumuah mosque' })
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Prayers', exact: true }).click()
  await page.getByRole('button', { name: "Add another Jumu'ah", exact: true }).click()
  await page.getByLabel("Additional Jumu'ah 1 adhan").fill('14:30')
  await page.getByLabel("Additional Jumu'ah 1 iqamah").fill('14:45')
  await page.getByRole('button', { name: 'Save Settings', exact: true }).click()
  await expect.poll(async () => (await account.stored())?.extraJumuah?.map((j: { adhan: string; iqamah: string }) => [j.adhan, j.iqamah])).toEqual([['14:30', '14:45']])
})

test('a janazah notice and a dated announcement show on the display; an expired one does not', async ({ page, context }) => {
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
  const account = await freshAccount(page, context, 'notices', {
    mosqueName: 'Notice mosque', timeZone: 'UTC',
    scheduledNotices: [{ id: 'old', kind: 'notice', text: 'Last week only', from: day(-9), until: day(-2) }],
  })
  await expect(page.getByText('Last week only')).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Notices', exact: true }).click()
  await page.getByLabel('Notice text').fill('Quran class this week')
  await page.getByLabel('Notice last day').fill(day(3))
  await page.getByRole('button', { name: 'Add notice', exact: true }).click()
  await page.getByLabel('Notice type').selectOption('janazah')
  await page.getByLabel('Notice text').fill('Synthetic name')
  await page.getByLabel('Janazah date').fill(day(1))
  await page.getByLabel('Janazah time').fill('14:00')
  await page.getByRole('button', { name: 'Add notice', exact: true }).click()
  await page.getByRole('button', { name: 'Save Settings', exact: true }).click()

  const banner = page.getByRole('region', { name: 'Janazah prayer' })
  await expect(banner).toContainText('Synthetic name')
  await expect(banner).toContainText('Tomorrow · 2:00 PM')
  await expect(page.getByText('Quran class this week').first()).toBeVisible()
  await expect.poll(async () => (await account.stored())?.scheduledNotices?.map((n: { text: string }) => n.text).sort()).toEqual(['Quran class this week', 'Synthetic name'])
})

test('full-screen prayer messages are off until turned on in Settings', async ({ page, context }) => {
  const account = await freshAccount(page, context, 'alerts', { mosqueName: 'Alert mosque' })
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Prayers', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Show full-screen messages around each prayer' }).check()
  await page.getByLabel('Minutes the silence message stays').fill('7')
  await page.getByRole('button', { name: 'Save Settings', exact: true }).click()
  await expect.poll(async () => (await account.stored())?.alerts).toEqual({ enabled: true, adhanMinutes: 2, silenceMinutes: 7 })
})

test('a picture added in Settings shows on the display, survives offline and can be removed', async ({ page, context }) => {
  const account = await freshAccount(page, context, 'picture', { mosqueName: 'Picture mosque' })
  const { collection, getDocsFromServer } = await import('firebase/firestore')
  const stored = async () => (await getDocsFromServer(collection(account.db, 'users', account.uid, 'media'))).docs.map((d) => d.data())
  const openNotices = async () => {
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByRole('button', { name: 'Notices', exact: true }).click()
  }
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAYAAABe3VzdAAAAW0lEQVR4AezSwQkAIAwEQUkHlu/HVrWCQGA/gazgSw/C5GKf+zrfWM2PA9IFKaggFaB5O6ggFaB5O6ggFaB5O6ggFaB5O6ggFaD5KR2kTnlewdym9qJgzSn/9QEAAP//inHA9wAAAAZJREFUAwCQfFtVFIc6GgAAAABJRU5ErkJggg==', 'base64')

  await openNotices()
  await page.getByLabel('Picture file').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') })
  await expect(page.getByRole('alert')).toHaveText('Choose a JPG, PNG or WebP picture.')
  await page.getByLabel('Picture caption').fill('Synthetic poster')
  await page.getByLabel('Picture file').setInputFiles({ name: 'poster.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByRole('list', { name: 'Pictures' })).toContainText('Synthetic poster')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  const shown = page.getByRole('img', { name: 'Synthetic poster' })
  await expect(shown).toBeVisible()
  await expect.poll(async () => (await stored()).map((p) => [p.caption, String(p.image).slice(0, 23)])).toEqual([['Synthetic poster', 'data:image/jpeg;base64,']])

  await context.setOffline(true)
  await expect(shown).toBeVisible()
  await context.setOffline(false)

  await openNotices()
  await page.getByRole('button', { name: 'Remove picture: Synthetic poster', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(shown).toHaveCount(0)
  await expect.poll(async () => (await stored()).length).toBe(0)
})

test('every settings tab fits a small phone and its fields can be used there', async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const account = await freshAccount(page, context, 'phone', { mosqueName: 'Phone mosque' })
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  for (const tab of ['General', 'Prayers', 'Notices', 'Hadith', 'Account']) {
    // All five tabs stay on screen, so none needs a sideways scroll to reach.
    const button = page.getByRole('button', { name: tab, exact: true }).filter({ visible: true })
    await expect(button).toBeInViewport({ ratio: 1 })
    await button.click()
    const problems = await page.locator('.settings-window').evaluate((window) => ({
      beyondScreen: [...window.querySelectorAll('input, select, button, textarea')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && (r.left < 0 || r.right > innerWidth) }).map((e) => e.outerHTML.slice(0, 120)),
      // Phone browsers zoom into fields with text under 16px.
      smallText: [...window.querySelectorAll('input:not([type=checkbox], [type=radio], [type=file]), select')]
        .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.outerHTML.slice(0, 120)),
    }))
    expect(problems, tab).toEqual({ beyondScreen: [], smallText: [] })
  }
  await page.getByRole('button', { name: 'Prayers', exact: true }).filter({ visible: true }).click()
  await page.getByLabel('Maghrib manual iqamah').fill('18:00')
  await page.getByRole('button', { name: 'Save Settings', exact: true }).click()
  await expect.poll(async () => (await account.stored())?.manualTimes?.Maghrib?.iqamah).toBe('18:00')
})

test('setup can be run again from Settings and skipped, leaving the settings as they were', async ({ page, context }) => {
  const account = await freshAccount(page, context, 'setup', { mosqueName: 'Setup mosque' })
  // An account saved before the setup steps existed is not asked to go through them.
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Run setup again', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Your mosque' })).toBeVisible()
  await expect.poll(async () => (await account.stored())?.setupDone).toBe(false)
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(async () => (await account.stored())?.setupDone).toBe(true)
  expect((await account.stored())?.mosqueName).toBe('Setup mosque')
})

test('a device marked as a mosque screen reports in, and a silent screen is shown as such', async ({ page, context }) => {
  const account = await freshAccount(page, context, 'screens', { mosqueName: 'Screen mosque' })
  const { collection, getDocsFromServer } = await import('firebase/firestore')
  const stored = async () => (await getDocsFromServer(collection(account.db, 'users', account.uid, 'screens'))).docs.map((d) => d.data().name)
  // The rules accept only the server's time from a client, so the old record is placed around them.
  const env = await initializeTestEnvironment({ projectId: 'demo-nimaaz', firestore: { host: '127.0.0.1', port: 8080, rules: await readFile('firestore.rules', 'utf8') } })
  try {
    await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users', account.uid, 'screens', 'old'), { name: 'Old hall', lastSeen: Timestamp.fromMillis(Date.now() - 3 * 86_400_000) }) })
  } finally {
    await env.cleanup()
  }

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Account', exact: true }).click()
  const list = page.getByRole('list', { name: 'Mosque screens' })
  await expect(list.getByRole('listitem').filter({ hasText: 'Old hall' })).toContainText('Last seen 3 days ago')
  await page.getByRole('checkbox', { name: 'This device is a mosque screen' }).check()
  await expect(list.getByRole('listitem').filter({ hasText: 'Main screen (this device)' })).toContainText('Online')
  await expect.poll(async () => (await stored()).sort()).toEqual(['Main screen', 'Old hall'])

  await page.getByRole('button', { name: 'Remove screen Old hall', exact: true }).click()
  await page.getByRole('checkbox', { name: 'This device is a mosque screen' }).uncheck()
  await expect.poll(async () => (await stored()).length).toBe(0)
})

test('a signed-out TV is signed in from a phone without typing anything on the TV', async ({ page, context, browser }) => {
  // The phone: an account that exists, in its own browser.
  const phoneContext = await browser.newContext({ viewport: { width: 360, height: 740 } })
  const phone = await phoneContext.newPage()
  await providers(phoneContext)
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `pair-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `pair-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName: 'Paired mosque' })

  await providers(context)
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in with a phone', exact: true }).click()
  const link = await page.getByRole('img', { name: 'Pairing QR code' }).getAttribute('data-link')
  const code = (await page.getByTestId('pairing-code').textContent())!

  await phone.goto(link!)
  await expect(phone.getByText('Sign in on this phone to continue with the screen.')).toBeVisible()
  await phone.getByPlaceholder('admin@mosque.com').fill(email)
  await phone.getByPlaceholder('••••••••').fill(password)
  await phone.getByRole('button', { name: 'Sign In', exact: true }).click()
  const approval = phone.getByRole('dialog', { name: 'Sign in a screen with this account' })
  await approval.getByLabel('Code on the screen').fill(code === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA')
  await approval.getByLabel('Password').fill(password)
  await approval.getByRole('button', { name: 'Sign in the screen', exact: true }).click()
  await expect(approval.getByRole('alert')).toContainText('That code does not match.')
  await approval.getByLabel('Code on the screen').fill(code.toLowerCase())
  await approval.getByRole('button', { name: 'Sign in the screen', exact: true }).click()
  await expect(approval.getByRole('status')).toContainText('Sent.')

  await expect(page.getByText('Paired mosque', { exact: true })).toBeVisible()
  await approval.getByRole('button', { name: 'Done', exact: true }).click()
  expect(new URL(phone.url()).search).toBe('')
  await phoneContext.close()
  await terminate(db)
  await deleteApp(app)
})

/** An account with settings of its own, optionally with its address already verified. */
async function seededAccount(tag: string, mosqueName: string, verified = false) {
  const app = initializeApp({ projectId: 'demo-nimaaz', apiKey: 'demo-browser-test-key' }, `${tag}-${Date.now()}`)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const email = `${tag}-${Date.now()}@example.invalid`
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await setDoc(doc(db, 'users', user.uid, 'config', 'mosque'), { ...initialSettings, mosqueName })
  if (verified) {
    const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-nimaaz/accounts:update', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ localId: user.uid, emailVerified: true }),
    })
    expect(response.ok).toBe(true)
  }
  return { app, db, email, uid: user.uid }
}

test('a listed manager changes the mosque from their own account, until removed', async ({ page, context }) => {
  const owner = await seededAccount('owner', 'Shared mosque')
  const manager = await seededAccount('manager', 'Own mosque', true)
  const entry = doc(owner.db, 'users', owner.uid, 'managers', manager.email)
  await setDoc(entry, { addedAt: serverTimestamp() })

  await providers(context)
  await page.goto(`/?mosque=${owner.uid}`)
  await page.getByPlaceholder('admin@mosque.com').fill(manager.email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Shared mosque', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByPlaceholder('e.g. Masjid Al-Nur').fill('Shared mosque, renamed')
  await page.getByRole('button', { name: 'Save Settings', exact: true }).click()
  await expect.poll(async () => (await getDocFromServer(doc(owner.db, 'users', owner.uid, 'config', 'mosque'))).data()?.mosqueName).toBe('Shared mosque, renamed')
  expect((await getDocFromServer(doc(manager.db, 'users', manager.uid, 'config', 'mosque'))).data()?.mosqueName).toBe('Own mosque')

  // Removed by the owner: the manager's device returns to their own mosque.
  const { deleteDoc } = await import('firebase/firestore')
  await deleteDoc(entry)
  await expect(page.getByText('Own mosque', { exact: true })).toBeVisible()
  expect(await page.evaluate((uid) => localStorage.getItem(`nimaaz-settings:${uid}`), owner.uid)).toBeNull()
  for (const { app, db } of [owner, manager]) { await terminate(db); await deleteApp(app) }
})

test('an owner lists managers in Settings, and an unverified invitee is told to verify first', async ({ page, context, browser }) => {
  const owner = await freshAccount(page, context, 'lister', { mosqueName: 'Listing mosque' })
  const invitee = await seededAccount('invitee', 'Invitee mosque')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Account', exact: true }).click()
  await page.getByLabel("Manager's email").fill(`  ${invitee.email.toUpperCase()} `)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('list', { name: 'Managers' })).toContainText(invitee.email)
  const link = new URL((await page.getByTestId('mosque-link').textContent())!)

  const other = await browser.newContext()
  await providers(other)
  const theirs = await other.newPage()
  await theirs.goto(`/${link.search}`)
  await theirs.getByPlaceholder('admin@mosque.com').fill(invitee.email)
  await theirs.getByPlaceholder('••••••••').fill(password)
  await theirs.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(theirs.getByRole('region', { name: 'Mosque invitation' })).toContainText('first verify')
  await expect(theirs.getByText('Invitee mosque', { exact: true })).toBeVisible()
  await other.close()

  await page.getByRole('button', { name: `Remove manager ${invitee.email}`, exact: true }).click()
  const { collection, getDocsFromServer } = await import('firebase/firestore')
  await expect.poll(async () => (await getDocsFromServer(collection(owner.db, 'users', owner.uid, 'managers'))).size).toBe(0)
  await terminate(invitee.db)
  await deleteApp(invitee.app)
})
