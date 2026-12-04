import { useCallback, useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { clearLocalSettings, watchManagerAccess } from '../lib/accountStore'
import { MANAGERS_ENABLED } from '../lib/links'
import { managerEmail, managingKey, readManaging, readMosqueLink, type Managing } from '../lib/managers'

export interface ManagedMosque {
  /** Whose documents the app shows and changes: the signed-in account's, or a mosque it manages. */
  dataUid: string | null
  managing: boolean
  /** An invitation that cannot be used yet, and why. */
  waiting: 'unverified' | 'not-listed' | null
  stop: () => void
}

function remember(uid: string, value: Managing | null) {
  try {
    if (value) localStorage.setItem(managingKey(uid), JSON.stringify(value))
    else localStorage.removeItem(managingKey(uid))
  } catch { /* lasts until the page closes */ }
}

/** A link from a mosque is kept for the account that is signed in, and taken out of the address bar. */
function initial(uid: string | null): Managing | null {
  if (!MANAGERS_ENABLED || !uid) return null
  const linked = readMosqueLink(window.location.search)
  const stored = readManaging(localStorage, uid)
  if (!linked || linked === uid) return stored
  const next = stored?.mosque === linked ? stored : { mosque: linked, confirmed: false }
  remember(uid, next)
  window.history.replaceState(null, '', window.location.pathname)
  return next
}

export function useManagedMosque(user: User | null, verified: boolean): ManagedMosque {
  const uid = user?.uid ?? null
  const [state, setState] = useState(() => ({ uid, value: initial(uid), listed: true }))
  if (state.uid !== uid) setState({ uid, value: initial(uid), listed: true })
  const current = state.uid === uid ? state.value : null
  const mosque = current?.mosque ?? null

  const stop = useCallback(() => {
    if (!uid) return
    // Nothing of the other mosque stays on this device.
    if (mosque) clearLocalSettings(mosque)
    remember(uid, null)
    setState({ uid, value: null, listed: true })
  }, [uid, mosque])

  useEffect(() => {
    const email = user?.email ? managerEmail(user.email) : null
    if (!uid || !mosque || !email || !verified) return
    let over = false
    let unsubscribe = () => {}
    const start = async () => {
      // The rules read "verified" from the sign-in token, which may predate the verification.
      await user!.getIdToken(true).catch(() => { /* offline: the stored token is used */ })
      if (over) return
      unsubscribe = watchManagerAccess(mosque, email, (listed, fromServer) => {
        if (listed) {
          remember(uid, { mosque, confirmed: true })
          setState({ uid, value: { mosque, confirmed: true }, listed: true })
        } else if (fromServer) {
          // Removed from the list, or never on it.
          if (readManaging(localStorage, uid)?.confirmed) stop()
          else setState({ uid, value: { mosque, confirmed: false }, listed: false })
        }
      }, (err) => console.error('Could not check access to the mosque', err))
    }
    start()
    return () => { over = true; unsubscribe() }
  }, [uid, mosque, verified, user, stop])

  const managing = Boolean(current?.confirmed)
  const waiting = !current || current.confirmed ? null : !verified ? 'unverified' : state.listed ? null : 'not-listed'
  return { dataUid: managing ? mosque : uid, managing, waiting, stop }
}
