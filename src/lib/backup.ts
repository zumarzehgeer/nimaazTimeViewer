import type { MosqueSettings } from '../types/index.ts'
import { upgradeSettings } from './settings.ts'
import { t } from '../i18n/index.ts'

const APP = 'nimaaz-time-viewer'
export const MAX_BACKUP_BYTES = 1_000_000
export const MAX_SNAPSHOTS = 5
export const SNAPSHOT_EVERY_MS = 24 * 60 * 60_000

export interface Snapshot {
  at: number
  settings: MosqueSettings
}

export const backupsKey = (uid: string) => `nimaaz-backups:${uid}`

/** The text of a backup file. The hadith API key is left out, since files get shared. */
export function backupText(settings: MosqueSettings, now: Date) {
  const copy = { ...settings, hadith: { ...settings.hadith, hadithApiKey: '' } }
  return JSON.stringify({ app: APP, format: 1, savedAt: now.toISOString(), settings: copy }, null, 2)
}

export function backupFileName(settings: MosqueSettings, now: Date) {
  const name = settings.mosqueName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
  return `${name || 'mosque'}-settings-${now.toISOString().slice(0, 10)}.json`
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Enough checking that a damaged or unrelated file can never replace working settings. */
function looksLikeSettings(value: unknown) {
  if (!isObject(value) || typeof value.mosqueName !== 'string') return false
  const { location, iqamahOffsets, announcements, methodId, manualTimes, hadith } = value
  if (location !== null && !(isObject(location) && Number.isFinite(location.lat) && Number.isFinite(location.lng) && typeof location.label === 'string')) return false
  if (iqamahOffsets !== undefined && !(isObject(iqamahOffsets) && Object.values(iqamahOffsets).every(Number.isFinite))) return false
  if (announcements !== undefined && !(Array.isArray(announcements) && announcements.every((a) => typeof a === 'string'))) return false
  if (methodId !== undefined && methodId !== null && !Number.isFinite(methodId)) return false
  if (manualTimes !== undefined && !(isObject(manualTimes) && Object.values(manualTimes).every(isObject))) return false
  return hadith === undefined || (isObject(hadith) && (hadith.enabledCollections === undefined || Array.isArray(hadith.enabledCollections)))
}

/** Settings from a backup file, keeping the current hadith key if the file has none. Throws with a message to show. */
export function parseBackup(text: string, current: MosqueSettings): MosqueSettings {
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new Error(t('This file is not a settings backup.')) }
  if (!isObject(data) || data.app !== APP || data.format !== 1 || !looksLikeSettings(data.settings)) {
    throw new Error(t('This file is not a settings backup.'))
  }
  const settings = upgradeSettings(data.settings)
  return { ...settings, hadith: { ...settings.hadith, hadithApiKey: settings.hadith.hadithApiKey || current.hadith.hadithApiKey } }
}

/** Adds a copy at most once a day, and only when something changed; newest first. */
export function addSnapshot(list: Snapshot[], settings: MosqueSettings, now: number): Snapshot[] {
  const latest = list[0]
  if (latest) {
    if (JSON.stringify(latest.settings) === JSON.stringify(settings)) return list
    if (now >= latest.at && now - latest.at < SNAPSHOT_EVERY_MS) return list
  }
  return [{ at: now, settings }, ...list].slice(0, MAX_SNAPSHOTS)
}

export function readSnapshots(uid: string): Snapshot[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(backupsKey(uid)) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored
      .filter((item): item is Snapshot => isObject(item) && Number.isFinite(item.at) && looksLikeSettings(item.settings))
      .map((item) => ({ at: item.at, settings: upgradeSettings(item.settings) }))
  } catch {
    return []
  }
}

export function rememberSettings(uid: string, settings: MosqueSettings) {
  const list = readSnapshots(uid)
  const next = addSnapshot(list, settings, Date.now())
  if (next === list) return
  try { localStorage.setItem(backupsKey(uid), JSON.stringify(next)) } catch { /* storage full or blocked */ }
}
