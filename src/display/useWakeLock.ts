import { useEffect } from 'react'

/**
 * Keeps the screen on while the display is open. Browsers release the lock when the tab is
 * hidden, so it is taken again when the tab is shown, and on any tap in case the first try
 * was refused.
 */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let pending = false
    let stopped = false
    const acquire = async () => {
      if (stopped || pending || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      pending = true
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (stopped) void lock.release()
        else sentinel = lock
      } catch {
        // Refused, for example in battery saver; a later tap or tab switch tries again.
      } finally {
        pending = false
      }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    document.addEventListener('pointerdown', acquire)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', acquire)
      document.removeEventListener('pointerdown', acquire)
      void sentinel?.release()
    }
  }, [])
}
