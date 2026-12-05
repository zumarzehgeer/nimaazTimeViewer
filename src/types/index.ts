export interface PrayerTimesData {
  Fajr: string
  Sunrise: string
  Dhuhr: string
  Asr: string
  Maghrib: string
  Isha: string
  [key: string]: string
}

export interface HijriDate {
  date: string
  day: string
  weekday: { en: string; ar: string }
  month: { number: number; en: string; ar: string }
  year: string
}

export interface AladhanResponse {
  code: number
  data: {
    timings: PrayerTimesData
    date: {
      readable: string
      hijri: HijriDate
      gregorian: {
        date: string
        weekday: { en: string }
        month: { en: string; number: number }
        year: string
        day: string
      }
    }
    meta: {
      method: { id: number; name: string }
      school: string
    }
  }
}

export interface LocationState {
  label: string
  lat: number
  lng: number
}

export interface NominatimResult {
  place_id: number
  display_name: string
  lat: string
  lon: string
}

export interface PrayerEntry {
  name: string
  key: string
  time: string
  iqamahTime: string | null
  /** The calculated time, with adjustments, when a typed adhan time replaces it. */
  calculatedTime?: string
}

export interface IqamahOffsets {
  Fajr: number
  Dhuhr: number
  Jumuah: number
  Asr: number
  Maghrib: number
  Isha: number
}

export type IqamahPrayer = keyof IqamahOffsets

/** From a date on, one prayer's iqamah is a fixed time or a number of minutes after adhan. */
export interface IqamahChange {
  id: string
  prayer: IqamahPrayer
  /** "yyyy-MM-dd", the first day on the mosque's clock */
  from: string
  /** "HH:MM" 24h */
  time?: string
  /** minutes after adhan */
  offset?: number
}

export interface ManualPrayerTime {
  adhan?: string   // "HH:MM" 24h — overrides API time when set
  iqamah?: string  // "HH:MM" 24h — overrides offset calculation when set
}

export type HadithCollection =
  | 'sahih-bukhari'
  | 'sahih-muslim'
  | 'al-tirmidhi'
  | 'abu-dawood'
  | 'ibn-e-majah'
  | 'sunan-nasai'
  | 'mishkat'
  | 'musnad-ahmad'
  | 'al-silsila-sahiha'

export const COLLECTION_LABELS: Record<HadithCollection, string> = {
  'sahih-bukhari': 'Sahih Bukhari',
  'sahih-muslim': 'Sahih Muslim',
  'al-tirmidhi': "Jami' al-Tirmidhi",
  'abu-dawood': 'Sunan Abu Dawood',
  'ibn-e-majah': 'Sunan Ibn Majah',
  'sunan-nasai': "Sunan an-Nasa'i",
  'mishkat': 'Mishkat al-Masabih',
  'musnad-ahmad': 'Musnad Ahmad',
  'al-silsila-sahiha': 'Al-Silsila al-Sahiha',
}

export const COLLECTION_COUNTS: Record<HadithCollection, number> = {
  'sahih-bukhari': 7563,
  'sahih-muslim': 7453,
  'al-tirmidhi': 3956,
  'abu-dawood': 5274,
  'ibn-e-majah': 4342,
  'sunan-nasai': 5761,
  'mishkat': 6294,
  'musnad-ahmad': 4305,
  'al-silsila-sahiha': 4358,
}

export interface DisplayHadith {
  number: string
  english: string
  arabic: string
  chapter: string
  source: string
  collection: HadithCollection
}

export interface PinnedHadith {
  collection: HadithCollection
  hadithNumber: number
}

export interface HadithSettings {
  enabled: boolean
  showArabic: boolean
  rotationIntervalMinutes: number
  enabledCollections: HadithCollection[]
  hadithApiKey: string
  pinnedHadith: PinnedHadith | null
}

/** @deprecated use settings.hadith.* instead */
export interface DailyHadith {
  number: string
  english: string
  arabic: string
  chapter: string
}

/** How Asr is calculated: shadow equal to (standard) or twice (hanafi) an object's length. */
export type AsrMethod = 'standard' | 'hanafi'

/** Where prayer times come from: AlAdhan's online service, or calculated on this device. */
export type CalculationSource = 'online' | 'device'

/** A school preset only fills in starting values; every value stays editable. */
export type SchoolPreset = 'hanafi' | 'ahl-e-hadith' | 'shafii' | 'maliki' | 'hanbali' | 'custom'

/** Everything that changes calculated prayer times. Cached times are valid only for the same inputs. */
export interface CalculationInputs {
  lat: number
  lng: number
  methodId: number | null
  asrMethod: AsrMethod
  /** A chosen time zone for the times; without one, AlAdhan uses the place's own. */
  timeZone?: string
}

/** Calculated times a mosque can move by whole minutes to match its printed timetable. */
export const ADJUSTABLE_PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const
export type AdjustablePrayer = (typeof ADJUSTABLE_PRAYERS)[number]
export const MAX_ADJUSTMENT_MINUTES = 60
export const MAX_HIJRI_OFFSET_DAYS = 2

/** auto: during Ramadan by the mosque's Hijri date. on: always (for checking it). off: never. */
export type RamadanMode = 'auto' | 'on' | 'off'

export interface RamadanSettings {
  mode: RamadanMode
  /** Sehri ends this many minutes before the Fajr adhan (0: at Fajr). */
  sehriMarginMinutes: number
  /** Taraweeh at a fixed "HH:MM", or minutes after the Isha iqamah; neither: not shown. */
  taraweehTime?: string
  taraweehAfterIsha?: number
}

/** An Eid prayer announcement: shown from showFrom to the end of the Eid date. */
export interface EidAnnouncement {
  id: string
  name: string
  /** "yyyy-MM-dd" */
  date: string
  /** Jamaat times, "HH:MM" 24h, in order */
  times: string[]
  note?: string
  /** "yyyy-MM-dd", the first day it is shown */
  showFrom: string
}

/** A further Friday congregation, after (or before) the first Jumu'ah. */
export interface JumuahJamaat {
  id: string
  /** "HH:MM" 24h */
  adhan: string
  iqamah: string
}
export const MAX_EXTRA_JUMUAH = 3

/** An announcement with dates of its own. For a janazah, until is the day of the prayer. */
export interface ScheduledNotice {
  id: string
  kind: 'notice' | 'janazah'
  text: string
  /** "yyyy-MM-dd", first and last day shown on the mosque's clock */
  from: string
  until: string
  /** janazah only */
  time?: string
  place?: string
}

/** Full-screen messages around each prayer. */
export interface AlertSettings {
  enabled: boolean
  /** How long the adhan screen stays */
  adhanMinutes: number
  /** How long "silence your phone" stays from the iqamah */
  silenceMinutes: number
}

/** The database rules accept this many announcements (firestore.rules). */
export const MAX_ANNOUNCEMENTS = 200
export const MAX_ANNOUNCEMENT_LENGTH = 300
export const MAX_MOSQUE_NAME_LENGTH = 300

export interface MosqueSettings {
  mosqueName: string
  location: LocationState | null
  /** null until the mosque chooses; older accounts were created before this setting existed. */
  school: SchoolPreset | null
  asrMethod: AsrMethod
  /** New accounts calculate on the device; older ones stay online until the mosque switches. */
  calculationSource: CalculationSource
  /** Minutes added to each calculated time (negative: earlier). Missing means 0. */
  adjustments: Partial<Record<AdjustablePrayer, number>>
  /** Days added to the Umm al-Qura Hijri date, −2 to +2, to match local moon sighting. */
  hijriOffset: number
  /** The mosque's IANA time zone, such as Asia/Kolkata. null: this screen's own time zone. */
  timeZone: string | null
  iqamahOffsets: IqamahOffsets
  /** Scheduled iqamah changes; the latest one that has started replaces the usual iqamah. */
  iqamahChanges: IqamahChange[]
  ramadan: RamadanSettings
  eidAnnouncements: EidAnnouncement[]
  manualTimes: Record<string, ManualPrayerTime>
  jumuahAdhan: string
  extraJumuah: JumuahJamaat[]
  announcements: string[]
  scheduledNotices: ScheduledNotice[]
  alerts: AlertSettings
  methodId: number | null
  hadith: HadithSettings
  /** false until a new account has been through (or skipped) the setup steps. */
  setupDone: boolean
}

export interface NextHijriHoliday {
  name: string
  daysUntil: number
}

export interface DayCache {
  date: string           // "DD-MM-YYYY" gregorian
  timings: PrayerTimesData
  hijri: HijriDate | null // unknown for times estimated from a previous year
  method: string
  /** The chosen time zone these times were asked for in, if one was. */
  timeZone?: string
}

export interface MonthCache {
  days: DayCache[]
  fetchedAt: number
  lat: number
  lng: number
  methodId: number | null
  asrMethod?: AsrMethod // missing on months cached before this setting existed: standard
}

export interface UserProfile {
  uid: string
  email: string
  mosqueName: string
  phoneNumber: string
  location: LocationState | null
  createdAt: number
  /** The privacy notice this account agreed to at sign-up, or was last shown. */
  privacy?: PrivacyRecord
}

export interface PrivacyRecord {
  version: string
  at: number
  kind: 'consented' | 'seen'
}

export const PRAYER_KEYS = [
  'Imsak',
  'Fajr',
  'Sunrise',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
  'Midnight',
  'Lastthird',
] as const

/**
 * Values for fields missing from stored settings, so older accounts keep their behaviour.
 * New accounts start from newAccountSettings() in settings/settings.ts instead.
 */
export const DEFAULT_SETTINGS: MosqueSettings = {
  mosqueName: 'Masjid',
  location: null,
  school: null,
  asrMethod: 'standard',
  calculationSource: 'online',
  adjustments: {},
  hijriOffset: 0,
  timeZone: null,
  iqamahOffsets: {
    Fajr: 20,
    Dhuhr: 15,
    Jumuah: 30,
    Asr: 15,
    Maghrib: 5,
    Isha: 15,
  },
  iqamahChanges: [],
  ramadan: { mode: 'auto', sehriMarginMinutes: 0 },
  eidAnnouncements: [],
  manualTimes: {},
  jumuahAdhan: '',
  extraJumuah: [],
  scheduledNotices: [],
  alerts: { enabled: false, adhanMinutes: 2, silenceMinutes: 10 },
  announcements: [],
  methodId: null,
  setupDone: true,
  hadith: {
    enabled: true,
    showArabic: false,
    rotationIntervalMinutes: 30,
    enabledCollections: ['sahih-bukhari', 'sahih-muslim', 'al-tirmidhi', 'abu-dawood', 'ibn-e-majah', 'sunan-nasai'],
    hadithApiKey: '',
    pinnedHadith: null,
  },
}
