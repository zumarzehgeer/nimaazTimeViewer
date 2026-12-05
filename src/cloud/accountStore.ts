import { clearIndexedDbPersistence, collection, deleteDoc, deleteField, doc, FieldPath, getDoc, getDocsFromServer, onSnapshot, setDoc, writeBatch, serverTimestamp, terminate, updateDoc, waitForPendingWrites } from 'firebase/firestore'
import { auth, db } from './firebase'
import { keepWatching, stopWatching } from './keepWatching'
import { settingsChanges } from '../settings/changes'
import type { MosqueSettings, UserProfile } from '../types'
import { upgradeSettings, withoutUndefined } from '../settings/settings'
import { verifyLaterKey } from '../account/snooze'
import { PRIVACY_VERSION, privacySeenKey } from '../account/privacyVersion'
import { backupsKey } from '../settings/backup'
import { cleanPicture, freePicturePlace, type Picture } from '../announcements/pictures'
import { cleanScreen, thisScreenKey, type Screen, type ThisScreen } from '../screens/screens'
import { monthRef } from './monthStore'

// The only module that knows where an account's settings live.
const configRef = (uid: string) => doc(db, 'users', uid, 'config', 'mosque')
const profileRef = (uid: string) => doc(db, 'users', uid, 'profile', 'info')
const localKey = (uid: string) => `nimaaz-settings:${uid}`
const LEGACY_LOCAL_KEY = 'nimaaz-settings' // shared by all accounts in old versions; never read

export function readLocalSettings(uid: string): MosqueSettings | null {
  try {
    const stored = localStorage.getItem(localKey(uid))
    return stored ? upgradeSettings(JSON.parse(stored)) : null
  } catch {
    return null
  }
}

export function writeLocalSettings(uid: string, settings: MosqueSettings) {
  try { localStorage.setItem(localKey(uid), JSON.stringify(settings)) } catch { /* the cloud copy is authoritative */ }
}

export function clearLocalSettings(uid: string | null, { legacy = false } = {}) {
  try {
    if (uid) {
      localStorage.removeItem(localKey(uid))
      localStorage.removeItem(verifyLaterKey(uid))
      localStorage.removeItem(privacySeenKey(uid))
      localStorage.removeItem(backupsKey(uid))
      localStorage.removeItem(thisScreenKey(uid))
    }
    if (legacy) localStorage.removeItem(LEGACY_LOCAL_KEY)
  } catch { /* nothing to clear */ }
}

const SEND_WAIT_MS = 3000

/** True once every queued change has reached the server; false if that cannot happen soon. */
export function sendQueuedChanges() {
  return Promise.race([
    waitForPendingWrites(db).then(() => true, () => false),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), SEND_WAIT_MS)),
  ])
}

/** Removes the browser's offline copy of cloud documents. The page must be reloaded afterwards. */
export async function dropOfflineCopy() {
  try {
    stopWatching()
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch (err) {
    console.error('Could not clear the offline copy', err) // for example, the app is open in another tab
  }
}

/**
 * Queues what changed; offline saves are sent when the connection returns. Rejects if it is refused,
 * or if the account's settings no longer exist, so a screen cannot bring a deleted account back.
 */
export async function saveSettings(uid: string, before: MosqueSettings, after: MosqueSettings) {
  const changes = settingsChanges(before, after).flatMap(({ path, value }) =>
    [new FieldPath(...path), value === undefined ? deleteField() : JSON.parse(JSON.stringify(value))])
  if (changes.length === 0) return
  const [field, value, ...rest] = changes
  await updateDoc(configRef(uid), field as FieldPath, value, ...rest)
}

/** The first settings of an account that has none. queued is called once the write is on its way. */
export async function createSettings(uid: string, settings: MosqueSettings, queued: () => void) {
  // A device may stay signed in for a while after its account was deleted elsewhere.
  try {
    await auth.currentUser?.reload()
  } catch (err) {
    if ((err as { code?: string }).code !== 'auth/network-request-failed') throw err
  }
  const batch = writeBatch(db)
  batch.set(profileRef(uid), { uid }, { merge: true })
  batch.set(configRef(uid), withoutUndefined(settings))
  const written = batch.commit()
  queued()
  await written
}

/** Writes both new-account documents, or neither. */
export async function createAccountDocuments(uid: string, profile: UserProfile, settings: MosqueSettings) {
  const batch = writeBatch(db)
  batch.set(profileRef(uid), withoutUndefined(profile))
  batch.set(configRef(uid), withoutUndefined(settings))
  await batch.commit()
}

const FIRST_CACHED_YEAR = 2020

/** Every month key the app could have cached: from the rules' earliest, for a clock set wrong, to next year. */
export function cachedMonthKeys(now = new Date()) {
  const keys: string[] = []
  for (let year = FIRST_CACHED_YEAR; year <= now.getFullYear() + 1; year++) {
    for (let month = 1; month <= 12; month++) keys.push(`${year}-${String(month).padStart(2, '0')}`)
  }
  return keys
}

/**
 * Deletes every document the account owns, in one batch. Months are named rather than
 * listed: the security rules check each month's ID, so they refuse a collection query.
 */
export async function deleteAccountData(uid: string) {
  const [pictures, screens] = await Promise.all([getDocsFromServer(picturesRef(uid)), getDocsFromServer(screensRef(uid))])
  const batch = writeBatch(db)
  for (const stored of [...pictures.docs, ...screens.docs]) batch.delete(stored.ref)
  for (const key of cachedMonthKeys()) batch.delete(monthRef(uid, key))
  batch.delete(configRef(uid))
  batch.delete(profileRef(uid))
  await batch.commit()
}

const picturesRef = (uid: string) => collection(db, 'users', uid, 'media')
const screensRef = (uid: string) => collection(db, 'users', uid, 'screens')

/** Records that a mosque screen is running now, by the server's clock. */
export function reportScreen(uid: string, screen: ThisScreen) {
  return setDoc(doc(screensRef(uid), screen.id), { name: screen.name, lastSeen: serverTimestamp() })
}

export function removeScreen(uid: string, id: string) {
  return deleteDoc(doc(screensRef(uid), id))
}

export function watchScreens(uid: string, onChange: (screens: Screen[]) => void, onError: (err: Error) => void) {
  return keepWatching((working, failed) => onSnapshot(screensRef(uid), (snapshot) => {
    working()
    // A report still on its way has no server time yet; the estimate shows it as just seen.
    onChange(snapshot.docs.map((d) => cleanScreen(d.id, d.data({ serverTimestamps: 'estimate' }))).filter((s): s is Screen => s !== null).sort((a, b) => a.name.localeCompare(b.name)))
  }, failed), onError)
}

export function watchPictures(uid: string, onChange: (pictures: Picture[]) => void, onError: (err: Error) => void) {
  return keepWatching((working, failed) => onSnapshot(picturesRef(uid), (snapshot) => {
    working()
    onChange(snapshot.docs.map((d) => cleanPicture(d.id, d.data())).filter((p): p is Picture => p !== null).sort((a, b) => a.createdAt - b.createdAt))
  }, failed), onError)
}

/**
 * A free place for a new picture, asked of the server: a device working from an old copy could
 * otherwise overwrite one added elsewhere. null when all are taken; rejects when offline.
 */
export async function freePictureSlot(uid: string) {
  return freePicturePlace((await getDocsFromServer(picturesRef(uid))).docs)
}

/** Shown at once from the local cache; offline, it is sent when the connection returns. */
export function addPicture(uid: string, { id, ...picture }: Picture, onError: () => void) {
  setDoc(doc(picturesRef(uid), id), withoutUndefined(picture)).catch((err) => { console.error('Could not save the picture', err); onError() })
}

export function removePicture(uid: string, id: string, onError: () => void) {
  deleteDoc(doc(picturesRef(uid), id)).catch((err) => { console.error('Could not remove the picture', err); onError() })
}

/** The privacy notice version recorded on the account, or null. Rejects when it cannot be known. */
export async function readPrivacyVersion(uid: string): Promise<string | null> {
  const snapshot = await getDoc(profileRef(uid))
  return (snapshot.data() as UserProfile | undefined)?.privacy?.version ?? null
}

/** Records that the current notice was shown. Offline, it is sent when the connection returns. */
export function acknowledgePrivacyNotice(uid: string) {
  try { localStorage.setItem(privacySeenKey(uid), PRIVACY_VERSION) } catch { /* the account record remains */ }
  setDoc(profileRef(uid), { uid, privacy: { version: PRIVACY_VERSION, at: Date.now(), kind: 'seen' } }, { merge: true })
    .catch((err) => console.error('Could not record the privacy notice', err))
}

export type StoredSettings =
  | { exists: true; settings: MosqueSettings }
  | { exists: false; confirmed: boolean } // confirmed: the server, not just the offline cache, has no settings

export function watchSettings(uid: string, onChange: (stored: StoredSettings) => void, onError: (err: Error) => void) {
  return keepWatching((working, failed) => onSnapshot(configRef(uid), { includeMetadataChanges: true }, (snapshot) => {
    working()
    if (snapshot.exists()) onChange({ exists: true, settings: upgradeSettings(snapshot.data()) })
    else onChange({ exists: false, confirmed: !snapshot.metadata.fromCache })
  }, failed), onError)
}
