// "Later" on an account prompt hides it on this screen for a while.
export const SNOOZE_MS = 7 * 24 * 60 * 60_000

export function isSnoozed(storedAt: string | null, now: number) {
  const at = Number(storedAt)
  // A time in the future means the clock moved back; do not hide the prompt for longer than usual.
  return Number.isFinite(at) && at > 0 && now >= at && now - at < SNOOZE_MS
}

export const verifyLaterKey = (uid: string) => `nimaaz-verify-later:${uid}`

export function readSnoozed(key: string) {
  try { return isSnoozed(localStorage.getItem(key), Date.now()) } catch { return false }
}

export function snooze(key: string) {
  try { localStorage.setItem(key, String(Date.now())) } catch { /* shown again next time */ }
}
