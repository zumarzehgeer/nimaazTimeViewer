import { before, after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { newAccountSettings, withoutUndefined } from '../../src/settings/settings.ts'
import { doc, setDoc, getDoc, updateDoc, deleteDoc, getDocs, collection, serverTimestamp, writeBatch } from 'firebase/firestore'

let env
before(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.GCLOUD_PROJECT !== 'demo-nimaaz') {
    throw new Error('Rules tests require the local demo-nimaaz Firestore emulator.')
  }
  env = await initializeTestEnvironment({
    projectId: 'demo-nimaaz',
    firestore: { host: '127.0.0.1', port: 8080, rules: await readFile('firestore.rules', 'utf8') },
  })
})
beforeEach(async () => {
  await env.clearFirestore()
  // Cached months and screen reports are accepted only for an account that has settings.
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users/owner/config/mosque'), { mosqueName: 'Synthetic mosque' }) })
})
after(async () => env?.cleanup())

test('owners can create, read, update and delete each supported document', async () => {
  const db = env.authenticatedContext('owner').firestore()
  for (const [path, data] of [
    ['profile/info', { uid: 'owner', email: 'synthetic@example.invalid' }],
    ['prayerCache/2026-11', { days: [], fetchedAt: Date.now() }],
    ['config/mosque', { mosqueName: 'Synthetic mosque' }],
  ]) {
    const ref = doc(db, `users/owner/${path}`)
    await assertSucceeds(setDoc(ref, data))
    assert.equal((await assertSucceeds(getDoc(ref))).exists(), true)
    await assertSucceeds(updateDoc(ref, path === 'profile/info' ? { phoneNumber: '1' } : path === 'config/mosque' ? { mosqueName: 'Renamed' } : { fetchedAt: 2 }))
    await assertSucceeds(deleteDoc(ref))
  }
})

test('unauthenticated callers cannot read or write account data', async () => {
  const db = env.unauthenticatedContext().firestore()
  for (const path of ['profile/info', 'config/mosque', 'prayerCache/2026-11']) {
    await assertFails(getDoc(doc(db, `users/owner/${path}`)))
    await assertFails(setDoc(doc(db, `users/owner/${path}`), { uid: 'owner' }))
  }
})

test('another account cannot read, overwrite, update or delete existing documents', async () => {
  const owner = env.authenticatedContext('owner').firestore()
  const other = env.authenticatedContext('other').firestore()
  for (const path of ['profile/info', 'config/mosque', 'prayerCache/2026-11']) {
    await setDoc(doc(owner, `users/owner/${path}`), path.startsWith('prayerCache') ? { days: [] } : { uid: 'owner' })
    const ref = doc(other, `users/owner/${path}`)
    await assertFails(getDoc(ref))
    await assertFails(setDoc(ref, { uid: 'other' }))
    await assertFails(updateDoc(ref, { changed: true }))
    await assertFails(deleteDoc(ref))
  }
})

test('another account cannot create a missing document in an owner path', async () => {
  const db = env.authenticatedContext('other').firestore()
  await assertFails(setDoc(doc(db, 'users/owner/config/mosque'), { mosqueName: 'Other' }))
})

test('profile identity cannot be forged by its owner', async () => {
  const db = env.authenticatedContext('owner').firestore()
  const ref = doc(db, 'users/owner/profile/info')
  await assertFails(setDoc(ref, { uid: 'other' }))
  await setDoc(ref, { uid: 'owner' })
  await assertFails(updateDoc(ref, { uid: 'other' }))
})

test('unknown paths, invalid cache keys and user enumeration are denied', async () => {
  const db = env.authenticatedContext('owner').firestore()
  for (const path of ['users/owner/config/other', 'users/owner/prayerCache/2026-13', 'users/owner/private/info', 'public/settings']) {
    await assertFails(setDoc(doc(db, path), {}))
    await assertFails(getDoc(doc(db, path)))
  }
  await assertFails(getDocs(collection(db, 'users')))
})

test('owners can list, add and remove their own small pictures only', async () => {
  const db = env.authenticatedContext('owner').firestore()
  const ref = doc(db, 'users/owner/media/picture-1')
  await assertSucceeds(setDoc(ref, { image: 'data:image/jpeg;base64,AAAA', caption: '', createdAt: 1 }))
  await assertSucceeds(getDocs(collection(db, 'users/owner/media')))
  await assertFails(setDoc(doc(db, 'users/owner/media/picture-2'), { image: 'a'.repeat(350001) }))
  await assertFails(setDoc(doc(db, 'users/owner/media/picture-2'), { caption: 'x' }))
  for (const name of ['picture-6', 'picture-0', 'poster']) await assertFails(setDoc(doc(db, `users/owner/media/${name}`), { image: 'data:image/jpeg;base64,AAAA' }))
  // A picture saved by an earlier version can still be removed.
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users/owner/media/oldRandomId'), { image: 'x' }) })
  await assertSucceeds(deleteDoc(doc(db, 'users/owner/media/oldRandomId')))
  const other = env.authenticatedContext('other').firestore()
  await assertFails(getDocs(collection(other, 'users/owner/media')))
  await assertFails(deleteDoc(doc(other, 'users/owner/media/picture-1')))
  await assertSucceeds(deleteDoc(ref))
})

test('a screen report carries only a short name and the server time, and only its owner sees it', async () => {
  const db = env.authenticatedContext('owner').firestore()
  const ref = doc(db, 'users/owner/screens/one')
  await assertSucceeds(setDoc(ref, { name: 'Hall', lastSeen: serverTimestamp() }))
  await assertSucceeds(getDocs(collection(db, 'users/owner/screens')))
  await assertFails(setDoc(ref, { name: 'Hall', lastSeen: new Date(0) }))
  await assertFails(setDoc(ref, { name: 'x'.repeat(41), lastSeen: serverTimestamp() }))
  await assertFails(setDoc(ref, { name: 'Hall', lastSeen: serverTimestamp(), extra: true }))
  const other = env.authenticatedContext('other').firestore()
  await assertFails(getDocs(collection(other, 'users/owner/screens')))
  await assertSucceeds(deleteDoc(ref))
})

test('what the app writes is accepted, including settings saved by older versions', async () => {
  const db = env.authenticatedContext('owner').firestore()
  const location = { lat: 34.08, lng: 74.8, label: 'Synthetic City' }
  const settings = withoutUndefined(newAccountSettings({ mosqueName: 'Synthetic mosque', location, school: 'hanafi' }))
  await assertSucceeds(setDoc(doc(db, 'users/owner/config/mosque'), settings))
  await assertSucceeds(setDoc(doc(db, 'users/owner/config/mosque'), { ...settings, aRetiredField: 'kept' }))
  const profile = doc(db, 'users/owner/profile/info')
  await assertSucceeds(setDoc(profile, { uid: 'owner', email: 'synthetic@example.invalid', mosqueName: 'Synthetic mosque', phoneNumber: '', location, createdAt: 1 }))
  await assertSucceeds(setDoc(profile, { uid: 'owner', privacy: { version: '1', at: 1, kind: 'seen' } }, { merge: true }))
  const month = { days: [], fetchedAt: 1, lat: 34.08, lng: 74.8, methodId: null, asrMethod: 'hanafi' }
  await assertSucceeds(setDoc(doc(db, 'users/owner/prayerCache/2027-01'), month))
  await assertSucceeds(setDoc(doc(db, 'users/owner/media/picture-5'), { image: 'data:image/jpeg;base64,AAAA', caption: 'Poster', until: '2027-01-01', createdAt: 1 }))
  // Deleting an account removes months that may never have existed.
  await assertSucceeds(deleteDoc(doc(db, 'users/owner/prayerCache/2024-01')))
})

test('an account cannot store data in shapes the app does not use', async () => {
  const db = env.authenticatedContext('owner').firestore()
  const many = Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`f${i}`, 1]))
  for (const [path, data] of [
    ['config/mosque', many],
    ['config/mosque', { mosqueName: 'x'.repeat(301) }],
    ['config/mosque', { announcements: Array(201).fill('x') }],
    ['profile/info', { uid: 'owner', anything: 'x' }],
    ['profile/info', { uid: 'owner', phoneNumber: 'x'.repeat(101) }],
    ['prayerCache/1999-01', { days: [] }],
    ['prayerCache/2027-01', { days: Array(32).fill(1) }],
    ['prayerCache/2027-01', { days: [], extra: 'x' }],
    ['screens/not_allowed_name', { name: 'Hall', lastSeen: serverTimestamp() }],
  ]) await assertFails(setDoc(doc(db, `users/owner/${path}`), data))
})

test('a deleted account cannot be left with new months or screens', async () => {
  const db = env.authenticatedContext('owner').firestore()
  await assertSucceeds(deleteDoc(doc(db, 'users/owner/config/mosque')))
  await assertFails(setDoc(doc(db, 'users/owner/screens/one'), { name: 'Hall', lastSeen: serverTimestamp() }))
  await assertFails(setDoc(doc(db, 'users/owner/prayerCache/2027-01'), { days: [] }))
  await assertFails(setDoc(doc(db, 'users/owner/media/picture-1'), { image: 'data:image/jpeg;base64,AAAA' }))
  // Nor can a device still signed in bring back the settings or the profile on its own.
  await assertFails(setDoc(doc(db, 'users/owner/config/mosque'), { mosqueName: 'Back again' }))
  await assertFails(setDoc(doc(db, 'users/owner/profile/info'), { uid: 'owner' }, { merge: true }))
  await assertSucceeds(deleteDoc(doc(db, 'users/owner/screens/one')))
})

test('settings and profile can be created together, or one where the other exists', async () => {
  const db = env.authenticatedContext('newcomer').firestore()
  const profile = doc(db, 'users/newcomer/profile/info')
  const config = doc(db, 'users/newcomer/config/mosque')
  const batch = writeBatch(db)
  batch.set(profile, { uid: 'newcomer' }, { merge: true })
  batch.set(config, { mosqueName: 'New' })
  await assertSucceeds(batch.commit())
  await assertSucceeds(deleteDoc(config))
  await assertSucceeds(setDoc(config, { mosqueName: 'Again' }))
  await assertSucceeds(deleteDoc(profile))
  await assertSucceeds(setDoc(profile, { uid: 'newcomer' }))
})
