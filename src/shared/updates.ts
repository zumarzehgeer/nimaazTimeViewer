import type { PrayerEntry } from '../types/index.ts'

/** How often an open display asks whether a new version has been published. */
export const UPDATE_CHECK_MS = 60 * 60_000
/** A new version is loaded only this far from every adhan and iqamah. */
export const QUIET_MARGIN_MINUTES = 15
export const UPDATE_READY_EVENT = 'nimaaz:update-ready'

const flag = () => window as unknown as { nimaazUpdateReady?: boolean }

/** Called when a new service worker takes over a page that already had one. */
export function markUpdateReady() {
  flag().nimaazUpdateReady = true
  window.dispatchEvent(new Event(UPDATE_READY_EVENT))
}

/**
 * Calls onUpdate when a newer worker takes over this page. The very first install is not an update:
 * call installed() if a worker was already active although none controls the page (a hard reload).
 */
export function watchForNewVersion(workers: Pick<ServiceWorkerContainer, 'controller' | 'addEventListener'>, onUpdate: () => void) {
  let hasWorker = Boolean(workers.controller)
  workers.addEventListener('controllerchange', () => {
    if (hasWorker) onUpdate()
    hasWorker = true
  })
  return { installed: () => { hasWorker = true } }
}

export function isUpdateReady() {
  return flag().nimaazUpdateReady === true
}

function minutesOf(time: string | null) {
  const match = time && /^(\d{1,2}):(\d{2})/.exec(time)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

/** True when no adhan or iqamah is within the margin, so reloading the page disturbs nobody. */
export function isQuietMoment(now: Date, prayers: PrayerEntry[], marginMinutes = QUIET_MARGIN_MINUTES) {
  const current = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
  for (const prayer of prayers) {
    for (const time of [prayer.time, prayer.iqamahTime]) {
      const at = minutesOf(time)
      if (at === null) continue
      const gap = Math.abs(current - at)
      // Around midnight a time on one side of it is close to one on the other.
      if (Math.min(gap, 1440 - gap) < marginMinutes) return false
    }
  }
  return true
}
