import { useEffect, useState } from 'react'
import { isUpdateReady, UPDATE_READY_EVENT } from '../lib/updates'

/** True once a newer version of the app has taken over this page and waits for a reload. */
export function useUpdateReady() {
  const [ready, setReady] = useState(isUpdateReady)
  useEffect(() => {
    const update = () => setReady(true)
    window.addEventListener(UPDATE_READY_EVENT, update)
    return () => window.removeEventListener(UPDATE_READY_EVENT, update)
  }, [])
  return ready
}
