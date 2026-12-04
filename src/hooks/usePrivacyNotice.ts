import { useEffect, useState } from 'react'
import { acknowledgePrivacyNotice, readPrivacyVersion } from '../lib/accountStore'
import { PRIVACY_VERSION, privacySeenKey } from '../lib/privacyVersion'

function seenHere(uid: string) {
  try { return localStorage.getItem(privacySeenKey(uid)) === PRIVACY_VERSION } catch { return false }
}

/** Whether this account still has to be shown the current privacy notice, and recording that it was. */
export function usePrivacyNotice(uid: string | null) {
  const [dueFor, setDueFor] = useState<string | null>(null)

  useEffect(() => {
    if (!uid || seenHere(uid)) return
    let active = true
    readPrivacyVersion(uid).then((version) => {
      if (!active) return
      if (version === PRIVACY_VERSION) {
        try { localStorage.setItem(privacySeenKey(uid), version) } catch { /* read again next time */ }
      } else setDueFor(uid)
    }, () => { /* offline with nothing cached: ask on a later start */ })
    return () => { active = false }
  }, [uid])

  return {
    due: uid !== null && dueFor === uid,
    acknowledge: () => {
      if (!uid) return
      acknowledgePrivacyNotice(uid)
      setDueFor(null)
    },
  }
}
