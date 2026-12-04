import { ADJUSTABLE_PRAYERS, DEFAULT_SETTINGS, MAX_ADJUSTMENT_MINUTES, MAX_HIJRI_OFFSET_DAYS } from '../types/index.ts'
import type {
  AdjustablePrayer, AsrMethod, CalculationInputs, LocationState, ManualPrayerTime, MosqueSettings, SchoolPreset,
} from '../types/index.ts'
import { isValidTimeZone } from './time.ts'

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
  }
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
