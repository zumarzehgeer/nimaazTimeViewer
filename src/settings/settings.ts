import { ADJUSTABLE_PRAYERS, DEFAULT_SETTINGS, MAX_ADJUSTMENT_MINUTES, MAX_EXTRA_JUMUAH, MAX_HIJRI_OFFSET_DAYS } from '../types/index.ts'
import type {
  AdjustablePrayer, AsrMethod, IqamahChange, CalculationInputs, LocationState, JumuahJamaat, ManualPrayerTime, MosqueSettings, SchoolPreset,
} from '../types/index.ts'
import { isValidTimeZone } from '../prayer-times/time.ts'
import { cleanRamadan } from '../announcements/ramadan.ts'
import { cleanEidAnnouncements } from '../announcements/eid.ts'
import { cleanNotices } from '../announcements/notices.ts'
import { cleanAlerts } from '../display/alerts.ts'

export const SCHOOL_PRESETS: Record<SchoolPreset, { label: string; asrMethod: AsrMethod | null }> = {
  hanafi: { label: 'Hanafi', asrMethod: 'hanafi' },
  'ahl-e-hadith': { label: 'Ahl-e-Hadith / Salafi', asrMethod: 'standard' },
  shafii: { label: "Shafi'i", asrMethod: 'standard' },
  maliki: { label: 'Maliki', asrMethod: 'standard' },
  hanbali: { label: 'Hanbali', asrMethod: 'standard' },
  custom: { label: 'Custom', asrMethod: null },
}

export const ASR_METHOD_LABELS: Record<AsrMethod, string> = {
  standard: 'Standard: shadow equals object length',
  hanafi: 'Later (Hanafi): shadow twice object length',
}

const isSchool = (value: unknown): value is SchoolPreset =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(SCHOOL_PRESETS, value)

/** Choosing a preset fills in its starting values. Custom keeps the current ones. */
export function applySchool(settings: MosqueSettings, school: SchoolPreset): MosqueSettings {
  return { ...settings, school, asrMethod: SCHOOL_PRESETS[school].asrMethod ?? settings.asrMethod }
}

/** Departing from the preset's Asr method makes the setup custom, so the label stays truthful. */
export function setAsrMethod(settings: MosqueSettings, asrMethod: AsrMethod): MosqueSettings {
  const preset = settings.school ? SCHOOL_PRESETS[settings.school].asrMethod : null
  const school = preset === asrMethod ? settings.school : 'custom'
  return { ...settings, asrMethod, school }
}

export function newAccountSettings(fields: { mosqueName?: string; location?: LocationState | null; school?: SchoolPreset } = {}): MosqueSettings {
  const base: MosqueSettings = {
    ...upgradeSettings({}),
    mosqueName: fields.mosqueName ?? DEFAULT_SETTINGS.mosqueName,
    location: fields.location ?? null,
    setupDone: false,
    // Hadith needs a provider key, so new accounts start without it.
    hadith: { ...DEFAULT_SETTINGS.hadith, enabled: false },
  }
  return fields.school ? applySchool(base, fields.school) : base
}

/** Turns any stored settings document, old or new, into complete current settings. */
export function upgradeSettings(stored: unknown): MosqueSettings {
  const data = { ...(stored && typeof stored === 'object' ? stored : {}) } as Partial<MosqueSettings> & { hadithApiKey?: unknown }
  // Before hadith settings were grouped, the key was stored at the top level.
  if (typeof data.hadithApiKey === 'string' && !data.hadith) {
    data.hadith = { ...DEFAULT_SETTINGS.hadith, hadithApiKey: data.hadithApiKey }
  }
  delete data.hadithApiKey
  return {
    ...DEFAULT_SETTINGS,
    ...data,
    iqamahOffsets: { ...DEFAULT_SETTINGS.iqamahOffsets, ...data.iqamahOffsets },
    manualTimes: { ...data.manualTimes },
    announcements: Array.isArray(data.announcements) ? data.announcements : [],
    hadith: { ...DEFAULT_SETTINGS.hadith, ...data.hadith },
    school: isSchool(data.school) ? data.school : null,
    asrMethod: data.asrMethod === 'hanafi' ? 'hanafi' : 'standard',
    calculationSource: data.calculationSource === 'device' ? 'device' : 'online',
    adjustments: cleanAdjustments(data.adjustments),
    hijriOffset: typeof data.hijriOffset === 'number' && Number.isFinite(data.hijriOffset)
      ? Math.max(-MAX_HIJRI_OFFSET_DAYS, Math.min(MAX_HIJRI_OFFSET_DAYS, Math.round(data.hijriOffset)))
      : 0,
    timeZone: isValidTimeZone(data.timeZone) ? data.timeZone : null,
    iqamahChanges: cleanIqamahChanges(data.iqamahChanges),
    ramadan: cleanRamadan(data.ramadan),
    eidAnnouncements: cleanEidAnnouncements(data.eidAnnouncements),
    extraJumuah: cleanExtraJumuah(data.extraJumuah),
    scheduledNotices: cleanNotices(data.scheduledNotices),
    alerts: cleanAlerts(data.alerts),
    // Accounts from before the setup steps existed are already set up.
    setupDone: data.setupDone !== false,
  }
}

const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** Further Jumu'ah congregations with both times set, in order, within the limit. */
export function cleanExtraJumuah(stored: unknown): JumuahJamaat[] {
  if (!Array.isArray(stored)) return []
  const result: JumuahJamaat[] = []
  for (const item of stored) {
    if (!item || typeof item !== 'object') continue
    const { id, adhan, iqamah } = item as Record<string, unknown>
    if (typeof id !== 'string' || typeof adhan !== 'string' || typeof iqamah !== 'string') continue
    if (CLOCK_TIME.test(adhan) && CLOCK_TIME.test(iqamah)) result.push({ id, adhan, iqamah })
  }
  return result.sort((a, b) => a.adhan.localeCompare(b.adhan)).slice(0, MAX_EXTRA_JUMUAH)
}

const clampAdjustment = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(-MAX_ADJUSTMENT_MINUTES, Math.min(MAX_ADJUSTMENT_MINUTES, Math.round(value)))
    : 0

/** Keeps whole minutes within the limit for known prayers; zero is stored as absent. */
function cleanAdjustments(stored: unknown): Partial<Record<AdjustablePrayer, number>> {
  const result: Partial<Record<AdjustablePrayer, number>> = {}
  if (!stored || typeof stored !== 'object') return result
  for (const key of ADJUSTABLE_PRAYERS) {
    const minutes = clampAdjustment((stored as Record<string, unknown>)[key])
    if (minutes) result[key] = minutes
  }
  return result
}

export const MAX_IQAMAH_OFFSET_MINUTES = 120
const IQAMAH_PRAYERS = Object.keys(DEFAULT_SETTINGS.iqamahOffsets)

/** Valid changes only, each with exactly one of a time or an offset, in date order. */
export function cleanIqamahChanges(stored: unknown): IqamahChange[] {
  if (!Array.isArray(stored)) return []
  const result: IqamahChange[] = []
  for (const item of stored) {
    if (!item || typeof item !== 'object') continue
    const { id, prayer, from, time, offset } = item as Record<string, unknown>
    if (typeof id !== 'string' || typeof prayer !== 'string' || !IQAMAH_PRAYERS.includes(prayer)) continue
    if (typeof from !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(from)) continue
    const change = { id, prayer: prayer as IqamahChange['prayer'], from }
    if (typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) result.push({ ...change, time })
    else if (typeof offset === 'number' && Number.isInteger(offset) && offset >= 0 && offset <= MAX_IQAMAH_OFFSET_MINUTES) result.push({ ...change, offset })
  }
  return result.sort((a, b) => a.from.localeCompare(b.from))
}

export function setAdjustment(settings: MosqueSettings, prayer: AdjustablePrayer, minutes: number): MosqueSettings {
  return { ...settings, adjustments: cleanAdjustments({ ...settings.adjustments, [prayer]: minutes }) }
}

export function calculationInputs(settings: MosqueSettings): CalculationInputs | null {
  if (!settings.location) return null
  const { lat, lng } = settings.location
  return { lat, lng, methodId: settings.methodId, asrMethod: settings.asrMethod }
}

/** Sets or clears one manual time. Cleared fields are removed, never stored as undefined. */
export function setManualTime(
  manualTimes: Record<string, ManualPrayerTime> | undefined,
  prayer: string,
  field: keyof ManualPrayerTime,
  value: string,
): Record<string, ManualPrayerTime> {
  const next = { ...manualTimes }
  const entry: ManualPrayerTime = { ...next[prayer] }
  if (value) entry[field] = value
  else delete entry[field]
  if (entry.adhan || entry.iqamah) next[prayer] = entry
  else delete next[prayer]
  return next
}

/** Firestore rejects undefined anywhere in a document. */
export function withoutUndefined<T extends object>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
