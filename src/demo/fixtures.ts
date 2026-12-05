import { DEFAULT_SETTINGS } from '../types/index.ts'
import type { MosqueSettings } from '../types/index.ts'
import type { PrayerTimesResult } from '../prayer-times/aladhan.ts'

export function createDemoSettings(): MosqueSettings {
  return {
    ...DEFAULT_SETTINGS,
    mosqueName: 'Demo Mosque',
    location: { label: 'Sample location · device-local time', lat: 0, lng: 0 },
    school: 'custom',
    iqamahOffsets: { ...DEFAULT_SETTINGS.iqamahOffsets },
    manualTimes: {},
    jumuahAdhan: '13:00',
    extraJumuah: [],
    scheduledNotices: [],
    alerts: { enabled: false, adhanMinutes: 2, silenceMinutes: 10 },
    announcements: ['Guest demonstration: all prayer times are synthetic.', 'Try Friday, the overnight countdown, or display settings.'],
    hadith: { ...DEFAULT_SETTINGS.hadith, enabled: false, enabledCollections: [] },
    ramadan: { mode: 'auto', sehriMarginMinutes: 10, taraweehAfterIsha: 15 },
    eidAnnouncements: [
      { id: 'demo-eid', name: 'Eid al-Fitr', date: '2026-11-20', times: ['07:30', '09:00'], note: 'Takbeer begins 15 minutes before each jamaat.', showFrom: '2026-11-18' },
    ],
  }
}

export const demoSchedule: PrayerTimesResult = {
  timings: { Fajr: '05:30', Sunrise: '06:45', Dhuhr: '12:30', Asr: '15:30', Maghrib: '17:45', Isha: '19:15', Midnight: '00:05', Lastthird: '01:55' },
  hijri: { date: '01-01-1448', day: '1', weekday: { en: 'Sample', ar: '' }, month: { number: 1, en: 'Sample month', ar: '' }, year: '1448' },
  method: 'Synthetic example schedule',
}

export const scenarios = {
  weekday: { label: 'Weekday', at: new Date(2026, 10, 16, 12, 15) },
  friday: { label: 'Friday', at: new Date(2026, 10, 13, 12, 15) },
  overnight: { label: 'After Isha', at: new Date(2026, 10, 16, 23, 30) },
  ramadan: { label: 'Ramadan afternoon', at: new Date(2026, 10, 16, 16, 0) },
  eidEve: { label: 'Day before Eid', at: new Date(2026, 10, 19, 18, 0) },
  adhan: { label: 'At the Dhuhr adhan', at: new Date(2026, 10, 16, 12, 29, 55) },
}

/** The sample Hijri date in the Ramadan scenario. */
export function demoHijri(ramadan: boolean, day: number): PrayerTimesResult['hijri'] {
  return ramadan ? { ...demoSchedule.hijri!, day: String(day), month: { number: 9, en: 'Ramaḍān', ar: '' } } : null
}
