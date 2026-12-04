import { createUserWithEmailAndPassword, deleteUser, sendEmailVerification, signOut } from 'firebase/auth'
import { auth } from '../cloud/firebase'
import { clearLocalSettings, createAccountDocuments, writeLocalSettings } from '../cloud/accountStore'
import { newAccountSettings } from '../settings/settings'
import { zoneFor } from '../prayer-times/zoneFor'
import type { LocationState, SchoolPreset, UserProfile } from '../types'
import { PRIVACY_VERSION, privacySeenKey } from './privacyVersion'

const ZONE_WAIT_MS = 5000

export interface NewMosque {
  email: string
  password: string
  mosqueName: string
  phoneNumber: string
  location: LocationState
  school: SchoolPreset
}

/**
 * Creates the sign-in and then the account's two documents. If the documents are definitely refused,
 * the new sign-in is removed again; the thrown code says which happened (see authMessages.ts).
 */
export async function createMosqueAccount({ email, password, mosqueName, phoneNumber, location, school }: NewMosque) {
  // Asked for alongside the sign-in; without an answer the screen's own time zone is used.
  const zone = zoneFor(location, ZONE_WAIT_MS)
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  const { uid } = credential.user

  const profile: UserProfile = {
    uid,
    email,
    mosqueName,
    phoneNumber,
    location,
    createdAt: Date.now(),
    privacy: { version: PRIVACY_VERSION, at: Date.now(), kind: 'consented' },
  }

  const initialSettings = newAccountSettings({ mosqueName, location, school, timeZone: await zone })

  // Firestore commits both documents or neither. Keep the signup screen
  // mounted until setup finishes, even though Auth has already signed in.
  try {
    await createAccountDocuments(uid, profile, initialSettings)
  } catch (firestoreErr: unknown) {
    clearLocalSettings(uid)
    const code = (firestoreErr as { code?: string }).code ?? ''
    let rolledBack = false
    // Only a definitive rejection permits deleting this newly created user.
    // A lost acknowledgment must not delete an account whose batch may exist.
    if (['permission-denied', 'unauthenticated', 'invalid-argument'].includes(code)) {
      try { await deleteUser(credential.user); rolledBack = true } catch { /* retain a recoverable account */ }
    }
    await signOut(auth)
    throw { code: rolledBack ? 'setup/rolled-back' : 'setup/account-retained' }
  }
  // Local cache is optional; a successful cloud setup must not be rolled back
  // just because browser storage is full or disabled.
  writeLocalSettings(uid, initialSettings)
  try { localStorage.setItem(privacySeenKey(uid), PRIVACY_VERSION) } catch { /* read from the profile instead */ }
  // The display prompts until the address is verified, with a button to send this again.
  sendEmailVerification(credential.user).catch((err) => console.error('Could not send the verification email', err))
}
