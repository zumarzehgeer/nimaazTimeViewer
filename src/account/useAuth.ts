import { useState, useEffect } from 'react'
import {
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import { auth } from '../cloud/firebase'
import { clearLocalSettings, deleteAccountData, dropOfflineCopy, sendQueuedChanges } from '../cloud/accountStore'

interface UseAuthReturn {
  user: User | null
  authLoading: boolean
  signOut: () => Promise<void>
  deleteAccount: (password: string) => Promise<void>
}

export function useAuth(): UseAuthReturn {
  // Start as loading — Firebase resolves from IndexedDB cache in ~50ms.
  // Keeping authLoading:true during this window prevents flashing the auth screen
  // on kiosk restarts when the user is already logged in.
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
      setAuthLoading(false)
    })
    return unsubscribe
  }, [])

  const signOut = async () => {
    // Changes that cannot be sent now stay stored, to be sent when this account signs in again.
    const sent = await sendQueuedChanges()
    clearLocalSettings(auth.currentUser?.uid ?? null, { legacy: true })
    if (sent) await dropOfflineCopy()
    try {
      await firebaseSignOut(auth)
    } finally {
      // Once the database has been shut down, only a reload brings it back.
      if (sent) window.location.reload()
    }
  }

  /** Confirms the password, deletes the account's documents, then the sign-in itself. */
  const deleteAccount = async (password: string) => {
    const current = auth.currentUser
    if (!current?.email) throw Object.assign(new Error('Not signed in'), { code: 'auth/no-current-user' })
    await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, password))
    await deleteAccountData(current.uid)
    // While the database still runs: should this fail, deletion can simply be tried again.
    await deleteUser(current)
    clearLocalSettings(current.uid, { legacy: true })
    await dropOfflineCopy()
    window.location.reload()
  }

  return { user, authLoading, signOut, deleteAccount }
}
