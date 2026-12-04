import { collection, deleteDoc, doc, getDoc, getDocsFromServer, onSnapshot, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import type { MosqueSettings, UserProfile } from '../types'
import { upgradeSettings, withoutUndefined } from './settings'
import { verifyLaterKey } from './snooze'
import { PRIVACY_VERSION, privacySeenKey } from './privacyVersion'
import { backupsKey } from './backup'
import { cleanPicture, type Picture } from './pictures'
import { cleanScreen, thisScreenKey, type Screen, type ThisScreen } from './screens'
import { managingKey } from './managers'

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
      localStorage.removeItem(managingKey(uid))
    }
    if (legacy) localStorage.removeItem(LEGACY_LOCAL_KEY)
  } catch { /* nothing to clear */ }
}

/** Queues the save; offline saves are sent when the connection returns. */
export function saveSettings(uid: string, settings: MosqueSettings) {
  try {
    setDoc(configRef(uid), withoutUndefined(settings)).catch((err) => console.error('Could not save settings', err))
  } catch (err) {
    console.error('Could not save settings', err)
  }
}

/** Writes both new-account documents, or neither. */
export async function createAccountDocuments(uid: string, profile: UserProfile, settings: MosqueSettings) {
  const batch = writeBatch(db)
  batch.set(profileRef(uid), withoutUndefined(profile))
  batch.set(configRef(uid), withoutUndefined(settings))
  await batch.commit()
}

const FIRST_CACHED_YEAR = 2024

/** Every month key the app could have cached: from before the first release to next year. */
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
  const listed = await Promise.all([picturesRef(uid), screensRef(uid), managersRef(uid)].map((ref) => getDocsFromServer(ref)))
  const batch = writeBatch(db)
  for (const stored of listed.flatMap((snapshot) => snapshot.docs)) batch.delete(stored.ref)
  for (const key of cachedMonthKeys()) batch.delete(doc(db, 'users', uid, 'prayerCache', key))
  batch.delete(configRef(uid))
  batch.delete(profileRef(uid))
  await batch.commit()
}

const picturesRef = (uid: string) => collection(db, 'users', uid, 'media')
const screensRef = (uid: string) => collection(db, 'users', uid, 'screens')
const managersRef = (uid: string) => collection(db, 'users', uid, 'managers')

export const addManager = (uid: string, email: string) => setDoc(doc(managersRef(uid), email), { addedAt: serverTimestamp() })
export const removeManager = (uid: string, email: string) => deleteDoc(doc(managersRef(uid), email))

export function watchManagers(uid: string, onChange: (emails: string[]) => void, onError: (err: Error) => void) {
  return onSnapshot(managersRef(uid), (snapshot) => onChange(snapshot.docs.map((d) => d.id).sort()), onError)
}

/** Whether an address is on a mosque's list; fromServer is false for an answer from this device's cache. */
export function watchManagerAccess(mosque: string, email: string, onChange: (listed: boolean, fromServer: boolean) => void, onError: (err: Error) => void) {
  return onSnapshot(doc(managersRef(mosque), email), { includeMetadataChanges: true }, (snapshot) => onChange(snapshot.exists(), !snapshot.metadata.fromCache), onError)
}

/** Records that a mosque screen is running now, by the server's clock. */
export function reportScreen(uid: string, screen: ThisScreen) {
  return setDoc(doc(screensRef(uid), screen.id), { name: screen.name, lastSeen: serverTimestamp() })
}

export function removeScreen(uid: string, id: string) {
  return deleteDoc(doc(screensRef(uid), id))
}

export function watchScreens(uid: string, onChange: (screens: Screen[]) => void, onError: (err: Error) => void) {
  return onSnapshot(screensRef(uid), (snapshot) => {
    // A report still on its way has no server time yet; the estimate shows it as just seen.
    onChange(snapshot.docs.map((d) => cleanScreen(d.id, d.data({ serverTimestamps: 'estimate' }))).filter((s): s is Screen => s !== null).sort((a, b) => a.name.localeCompare(b.name)))
  }, onError)
}

export function watchPictures(uid: string, onChange: (pictures: Picture[]) => void, onError: (err: Error) => void) {
  return onSnapshot(picturesRef(uid), (snapshot) => {
    onChange(snapshot.docs.map((d) => cleanPicture(d.id, d.data())).filter((p): p is Picture => p !== null).sort((a, b) => a.createdAt - b.createdAt))
  }, onError)
}

/** Shown at once from the local cache; offline, it is sent when the connection returns. */
export function addPicture(uid: string, picture: Omit<Picture, 'id'>, onError: () => void) {
  setDoc(doc(picturesRef(uid)), withoutUndefined(picture)).catch((err) => { console.error('Could not save the picture', err); onError() })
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
  return onSnapshot(configRef(uid), { includeMetadataChanges: true }, (snapshot) => {
    if (snapshot.exists()) onChange({ exists: true, settings: upgradeSettings(snapshot.data()) })
    else onChange({ exists: false, confirmed: !snapshot.metadata.fromCache })
  }, onError)
}
