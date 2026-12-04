import { useState, useEffect } from 'react'
import {
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import { auth } from '../firebase'
import { clearLocalSettings, deleteAccountData } from '../lib/accountStore'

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
    clearLocalSettings(auth.currentUser?.uid ?? null, { legacy: true })
    await firebaseSignOut(auth)
  }

  /** Confirms the password, deletes the account's documents, then the sign-in itself. */
  const deleteAccount = async (password: string) => {
    const current = auth.currentUser
    if (!current?.email) throw Object.assign(new Error('Not signed in'), { code: 'auth/no-current-user' })
    await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, password))
    await deleteAccountData(current.uid)
    await deleteUser(current)
    clearLocalSettings(current.uid, { legacy: true })
  }

  return { user, authLoading, signOut, deleteAccount }
}
