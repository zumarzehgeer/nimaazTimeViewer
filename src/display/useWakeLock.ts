import { useEffect } from 'react'

/**
 * Keeps the screen on while the display is open, or only while it is in full screen. Browsers
 * release the lock when the tab is hidden, so it is taken again when the tab is shown, and on
 * any tap in case the first try was refused.
 */
export function useWakeLock(onlyInFullScreen = false) {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let pending = false
    let stopped = false
    const wanted = () => !onlyInFullScreen || !!document.fullscreenElement
    const acquire = async () => {
      if (stopped || pending || !wanted() || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      pending = true
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (stopped || !wanted()) void lock.release()
        else sentinel = lock
      } catch {
        // Refused, for example in battery saver; a later tap or tab switch tries again.
      } finally {
        pending = false
      }
    }
    const followFullScreen = () => {
      if (wanted()) void acquire()
      else { void sentinel?.release(); sentinel = null }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    document.addEventListener('pointerdown', acquire)
    document.addEventListener('fullscreenchange', followFullScreen)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', acquire)
      document.removeEventListener('pointerdown', acquire)
      document.removeEventListener('fullscreenchange', followFullScreen)
      void sentinel?.release()
    }
  }, [onlyInFullScreen])
}
