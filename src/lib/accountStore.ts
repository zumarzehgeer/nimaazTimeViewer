import { collection, doc, getDocsFromServer, onSnapshot, setDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'
import type { MosqueSettings, UserProfile } from '../types'
import { upgradeSettings, withoutUndefined } from './settings'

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
    if (uid) localStorage.removeItem(localKey(uid))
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

/**
 * Deletes every document the account owns, in one batch. Reads the month list from the
 * server, so it fails offline instead of leaving months behind.
 */
export async function deleteAccountData(uid: string) {
  const months = await getDocsFromServer(collection(db, 'users', uid, 'prayerCache'))
  const batch = writeBatch(db)
  months.forEach((month) => batch.delete(month.ref))
  batch.delete(configRef(uid))
  batch.delete(profileRef(uid))
  await batch.commit()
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
