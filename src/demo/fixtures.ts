import { DEFAULT_SETTINGS } from '../types/index.ts'
import type { DisplayHadith, MosqueSettings } from '../types/index.ts'
import type { PrayerTimesResult } from '../prayer-times/aladhan.ts'
import { t } from '../i18n/index.ts'

export function createDemoSettings(): MosqueSettings {
  return {
    ...DEFAULT_SETTINGS,
    mosqueName: t('Demo Mosque'),
    location: { label: t('Sample location · device-local time'), lat: 0, lng: 0 },
    school: 'custom',
    iqamahOffsets: { ...DEFAULT_SETTINGS.iqamahOffsets },
    manualTimes: {},
    jumuahAdhan: '13:00',
    extraJumuah: [],
    scheduledNotices: [],
    alerts: { enabled: false, adhanMinutes: 2, silenceMinutes: 10 },
    announcements: [t('Guest demo: every time on this screen is a sample.'), t('Choose a sample day above to see Friday, Ramadan, Eid or the adhan alert.')],
    // The sample hadith below is passed in directly: nothing is fetched.
    hadith: { ...DEFAULT_SETTINGS.hadith, enabled: true, showArabic: true, enabledCollections: [] },
    ramadan: { mode: 'auto', sehriMarginMinutes: 10, taraweehAfterIsha: 15 },
    eidAnnouncements: [
      { id: 'demo-eid', name: 'Eid al-Fitr', date: '2026-11-20', times: ['07:30', '09:00'], note: t('Takbeer begins 15 minutes before each jamaat.'), showFrom: '2026-11-18' },
    ],
  }
}

export const demoSchedule: PrayerTimesResult = {
  timings: { Fajr: '05:30', Sunrise: '06:45', Dhuhr: '12:30', Asr: '15:30', Maghrib: '17:45', Isha: '19:15', Midnight: '00:05', Lastthird: '01:55' },
  hijri: { date: '01-01-1448', day: '1', weekday: { en: 'Sample', ar: '' }, month: { number: 1, en: 'Sample month', ar: '' }, year: '1448' },
  method: 'Sample schedule',
}

/** One hadith, shown on every sample day in place of the daily one an account fetches. */
export const demoHadith: DisplayHadith = {
  collection: 'sahih-bukhari',
  source: 'Sahih Bukhari',
  number: '6114',
  chapter: 'Good Manners and Form (Al-Adab)',
  arabic: 'عَنْ أَبِي هُرَيْرَةَ رَضِيَ اللَّهُ عَنْهُ، أَنَّ رَسُولَ اللَّهِ صلى الله عليه وسلم قَالَ: «لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ»',
  english: "Allah's Messenger (ﷺ) said, \"The strong is not the one who overcomes the people by his strength, but the strong is the one who controls himself while in anger.\"",
}

export interface Scenario {
  label: string
  at: Date
  /** The day of Ramadan on the sample date, in the Ramadan sample. */
  ramadanDay?: number
  /** Whether the full-screen adhan and iqamah messages are on. Off elsewhere, so the display stays explorable. */
  alerts?: boolean
}

export const scenarios = {
  weekday: { label: 'Weekday', at: new Date(2026, 10, 16, 12, 15) },
  friday: { label: 'Friday', at: new Date(2026, 10, 13, 12, 15) },
  overnight: { label: 'After Isha', at: new Date(2026, 10, 16, 23, 30) },
  // Day 27 on the 16th, so the 30th falls on the 19th, the day before the sample Eid.
  ramadan: { label: 'Ramadan afternoon', at: new Date(2026, 10, 16, 16, 0), ramadanDay: 27 },
  // No Hijri date, as on the other days: 30 Ramaḍān would bring the Ramadan panel, crowding out the hadith.
  eidEve: { label: 'Day before Eid', at: new Date(2026, 10, 19, 18, 0) },
  adhan: { label: 'At the Dhuhr adhan', at: new Date(2026, 10, 16, 12, 29, 55), alerts: true },
} satisfies Record<string, Scenario>

export type ScenarioName = keyof typeof scenarios

/** The sample Hijri date on a day of a sample, which moves on when the sample clock passes midnight. */
export function demoHijri(scenario: Scenario, date: Date): PrayerTimesResult['hijri'] {
  if (!scenario.ramadanDay) return null
  const start = new Date(scenario.at)
  start.setHours(0, 0, 0, 0)
  const day = scenario.ramadanDay + Math.round((new Date(date).setHours(0, 0, 0, 0) - start.getTime()) / 86_400_000)
  return { ...demoSchedule.hijri!, day: String(day), month: { number: 9, en: 'Ramaḍān', ar: '' } }
}
