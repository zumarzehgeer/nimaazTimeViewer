import { before, after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, updateDoc, deleteDoc, getDocs, collection, serverTimestamp } from 'firebase/firestore'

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
beforeEach(async () => env.clearFirestore())
after(async () => env?.cleanup())

test('owners can create, read, update and delete each supported document', async () => {
  const db = env.authenticatedContext('owner').firestore()
  for (const [path, data] of [
    ['profile/info', { uid: 'owner', email: 'synthetic@example.invalid' }],
    ['config/mosque', { mosqueName: 'Synthetic mosque' }],
    ['prayerCache/2026-11', { days: [], fetchedAt: Date.now() }],
  ]) {
    const ref = doc(db, `users/owner/${path}`)
    await assertSucceeds(setDoc(ref, data))
    assert.equal((await assertSucceeds(getDoc(ref))).exists(), true)
    await assertSucceeds(updateDoc(ref, { testUpdate: true }))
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
    await setDoc(doc(owner, `users/owner/${path}`), { uid: 'owner' })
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
  const ref = doc(db, 'users/owner/media/one')
  await assertSucceeds(setDoc(ref, { image: 'data:image/jpeg;base64,AAAA', caption: '', createdAt: 1 }))
  await assertSucceeds(getDocs(collection(db, 'users/owner/media')))
  await assertFails(setDoc(doc(db, 'users/owner/media/big'), { image: 'a'.repeat(350001) }))
  await assertFails(setDoc(doc(db, 'users/owner/media/none'), { caption: 'x' }))
  const other = env.authenticatedContext('other').firestore()
  await assertFails(getDocs(collection(other, 'users/owner/media')))
  await assertFails(deleteDoc(doc(other, 'users/owner/media/one')))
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

test('a pairing is opened by a signed-out TV, answered once by a signed-in phone and cannot be listed', async () => {
  const tv = env.unauthenticatedContext().firestore()
  const id = 'a'.repeat(32)
  const ref = doc(tv, `pairings/${id}`)
  await assertFails(setDoc(doc(tv, 'pairings/short'), { createdAt: serverTimestamp() }))
  await assertFails(setDoc(ref, { createdAt: new Date(0) }))
  await assertSucceeds(setDoc(ref, { createdAt: serverTimestamp() }))
  await assertSucceeds(getDoc(ref))
  await assertFails(getDocs(collection(tv, 'pairings')))
  const answer = { sender: 'key', iv: 'iv', data: 'sealed' }
  await assertFails(updateDoc(ref, answer))
  const phone = env.authenticatedContext('owner').firestore()
  await assertFails(updateDoc(doc(phone, `pairings/${id}`), { ...answer, extra: 'x' }))
  await assertSucceeds(updateDoc(doc(phone, `pairings/${id}`), answer))
  await assertFails(updateDoc(doc(phone, `pairings/${id}`), { data: 'replaced' }))
  await assertSucceeds(deleteDoc(ref))
})

test('a listed, verified manager can change the mosque but not its profile, its list or the account', async () => {
  const owner = env.authenticatedContext('owner').firestore()
  await setDoc(doc(owner, 'users/owner/config/mosque'), { mosqueName: 'Shared' })
  await setDoc(doc(owner, 'users/owner/profile/info'), { uid: 'owner' })
  await assertFails(setDoc(doc(owner, 'users/owner/managers/Helper@example.invalid'), { addedAt: serverTimestamp() }))
  await setDoc(doc(owner, 'users/owner/managers/helper@example.invalid'), { addedAt: serverTimestamp() })

  const unverified = env.authenticatedContext('helper', { email: 'helper@example.invalid', email_verified: false }).firestore()
  await assertSucceeds(getDoc(doc(unverified, 'users/owner/managers/helper@example.invalid')))
  await assertFails(getDoc(doc(unverified, 'users/owner/config/mosque')))
  const stranger = env.authenticatedContext('stranger', { email: 'stranger@example.invalid', email_verified: true }).firestore()
  await assertFails(getDoc(doc(stranger, 'users/owner/config/mosque')))
  await assertFails(getDoc(doc(stranger, 'users/owner/managers/helper@example.invalid')))

  // The token keeps the address as typed; the list holds it in lower case.
  const helper = env.authenticatedContext('helper', { email: 'Helper@example.invalid', email_verified: true }).firestore()
  await assertSucceeds(updateDoc(doc(helper, 'users/owner/config/mosque'), { mosqueName: 'Renamed' }))
  await assertSucceeds(setDoc(doc(helper, 'users/owner/media/one'), { image: 'data:image/jpeg;base64,AAAA' }))
  await assertSucceeds(setDoc(doc(helper, 'users/owner/screens/one'), { name: 'Hall', lastSeen: serverTimestamp() }))
  await assertFails(deleteDoc(doc(helper, 'users/owner/config/mosque')))
  await assertFails(getDoc(doc(helper, 'users/owner/profile/info')))
  await assertFails(getDocs(collection(helper, 'users/owner/managers')))
  await assertFails(setDoc(doc(helper, 'users/owner/managers/friend@example.invalid'), { addedAt: serverTimestamp() }))
  await assertSucceeds(deleteDoc(doc(helper, 'users/owner/managers/helper@example.invalid')))
  await assertFails(getDoc(doc(helper, 'users/owner/config/mosque')))
})
