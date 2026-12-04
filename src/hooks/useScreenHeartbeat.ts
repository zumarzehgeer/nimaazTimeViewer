import { useEffect } from 'react'
import { removeScreen, reportScreen } from '../lib/accountStore'
import { HEARTBEAT_MS, readThisScreen } from '../lib/screens'

/** While a device is marked as a mosque screen, tells the account now and then that it is running. */
export function useScreenHeartbeat(uid: string | null) {
  useEffect(() => {
    if (!uid) return
    let last = 0
    let sending = false
    const beat = () => {
      const screen = readThisScreen(localStorage, uid)
      // Offline nothing is queued: after an outage only the present matters.
      if (!screen || sending || !navigator.onLine || Date.now() - last < HEARTBEAT_MS) return
      sending = true
      reportScreen(uid, screen)
        .then(() => { last = Date.now() })
        .catch((err) => console.error('Could not report this screen', err))
        .finally(() => { sending = false })
    }
    beat()
    const timer = setInterval(beat, 60_000)
    window.addEventListener('online', beat)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', beat)
    }
  }, [uid])
}

/** A signed-out device is no longer a screen of the account; call while still signed in. */
export function forgetThisScreen(uid: string | null) {
  const screen = uid ? readThisScreen(localStorage, uid) : null
  if (uid && screen) removeScreen(uid, screen.id).catch((err) => console.error('Could not remove this screen', err))
}
