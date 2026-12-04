// Mosque screens that report in, so the mosque can tell from elsewhere when one has gone offline.
import { t } from '../i18n/index.ts'

/** How often a screen reports. 96 writes a day for each screen. */
export const HEARTBEAT_MS = 15 * 60_000
/** Two missed reports and some slack before a screen counts as offline. */
export const ONLINE_WITHIN_MS = 35 * 60_000
export const MAX_SCREEN_NAME = 40

export interface Screen {
  id: string
  name: string
  /** When it last reported, by the server's clock; milliseconds. */
  lastSeen: number
}

/** What a device remembers when it has been marked as a mosque screen. */
export interface ThisScreen {
  id: string
  name: string
}

export const thisScreenKey = (uid: string) => `nimaaz-screen:${uid}`

export function readThisScreen(storage: Pick<Storage, 'getItem'>, uid: string): ThisScreen | null {
  try {
    const value = JSON.parse(storage.getItem(thisScreenKey(uid)) ?? 'null') as Partial<ThisScreen> | null
    return value && typeof value.id === 'string' && value.id && typeof value.name === 'string' && value.name ? { id: value.id, name: value.name } : null
  } catch {
    return null
  }
}

export const screenName = (typed: string) => typed.trim().slice(0, MAX_SCREEN_NAME)

export function cleanScreen(id: string, data: { name?: unknown; lastSeen?: unknown }): Screen | null {
  const name = typeof data.name === 'string' ? screenName(data.name) : ''
  const seen = data.lastSeen as { toMillis?: () => number } | null | undefined
  return name && typeof seen?.toMillis === 'function' ? { id, name, lastSeen: seen.toMillis() } : null
}

export function screenStatus(screen: Screen, now: number): { online: boolean; text: string } {
  const age = Math.max(0, now - screen.lastSeen)
  if (age <= ONLINE_WITHIN_MS) return { online: true, text: t('Online') }
  const minutes = Math.floor(age / 60_000)
  const hours = Math.floor(minutes / 60)
  if (hours < 1) return { online: false, text: t('Last seen {count} minutes ago', { count: minutes }) }
  if (hours < 48) return { online: false, text: t(hours === 1 ? 'Last seen 1 hour ago' : 'Last seen {count} hours ago', { count: hours }) }
  return { online: false, text: t('Last seen {count} days ago', { count: Math.floor(hours / 24) }) }
}
