import { t } from '../i18n/index.ts'

export const REQUEST_TIMEOUT_MS = 15_000

/** Why a service gave no usable reply, with a message to show; status is set when the service answered with an error. */
export class ServiceError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ServiceError'
    this.status = status
  }
}

export const unreadableReply = () => new ServiceError(t('The service sent a reply that could not be read.'))

/** A JSON reply, or a ServiceError. There is a time limit: a stalled connection must not hang the screen. */
export async function fetchJson(url: string, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new ServiceError(t('The service answered with error {status}.', { status: res.status }), res.status)
    return await res.json()
  } catch (err) {
    if (controller.signal.aborted) throw new ServiceError(t('The service did not answer in time.'))
    if (err instanceof ServiceError) throw err
    if (err instanceof SyntaxError) throw unreadableReply()
    throw new ServiceError(t('The service could not be reached.'))
  } finally {
    clearTimeout(timer)
  }
}
