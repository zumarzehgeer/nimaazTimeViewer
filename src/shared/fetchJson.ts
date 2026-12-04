import { t } from '../i18n/index.ts'

export const REQUEST_TIMEOUT_MS = 15_000

/** A JSON reply, or an error once the time limit passes: a stalled connection must not hang the screen. */
export async function fetchJson(url: string, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
    return await res.json()
  } catch (err) {
    if (controller.signal.aborted) throw new Error(t('The service did not answer in time.'))
    throw err
  } finally {
    clearTimeout(timer)
  }
}
