import type { AdjustablePrayer, IqamahChange, IqamahOffsets, IqamahPrayer, MosqueSettings, PrayerEntry } from '../types/index.ts'
import { PRAYER_KEYS } from '../types/index.ts'
import type { PrayerTimesResult } from './aladhan.ts'
import { locale, t } from '../i18n/index.ts'
import { twelveHour } from '../shared/format.ts'

export function addIqamahTime(adhanTime: string, offsetMinutes: number): string {
  const [h, m] = adhanTime.split(' ')[0].split(':').map(Number)
  const total = ((h * 60 + m + offsetMinutes) % 1440 + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

const pad = (n: number) => String(n).padStart(2, '0')
/** "yyyy-MM-dd" for a date's local fields (the mosque's clock; see prayer-times/time.ts). */
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** For each prayer, the latest scheduled change that has started on this date, if any. */
export function changesInEffect(changes: IqamahChange[] | undefined, date: Date): Partial<Record<IqamahPrayer, IqamahChange>> {
  const today = dayKey(date)
  const result: Partial<Record<IqamahPrayer, IqamahChange>> = {}
  for (const change of changes ?? []) {
    if (change.from > today) continue
    const current = result[change.prayer]
    if (!current || change.from >= current.from) result[change.prayer] = change
  }
  return result
}

/** The settings as they apply on a date: a started change replaces the prayer's usual iqamah. */
export function settingsOn(settings: MosqueSettings, date: Date): MosqueSettings {
  const changes = changesInEffect(settings.iqamahChanges, date)
  if (Object.keys(changes).length === 0) return settings
  const iqamahOffsets = { ...settings.iqamahOffsets }
  const manualTimes = { ...settings.manualTimes }
  for (const [prayer, change] of Object.entries(changes) as [IqamahPrayer, IqamahChange][]) {
    const manual = { ...manualTimes[prayer] }
    delete manual.iqamah
    if (change.time) manual.iqamah = change.time
    else iqamahOffsets[prayer] = change.offset ?? iqamahOffsets[prayer]
    if (manual.adhan || manual.iqamah) manualTimes[prayer] = manual
    else delete manualTimes[prayer]
  }
  return { ...settings, iqamahOffsets, manualTimes }
}

/** The display's prayer list. Pass the date so scheduled iqamah changes apply. */
export function buildPrayerList(data: PrayerTimesResult, settings: MosqueSettings, date?: Date): PrayerEntry[] {
  if (date) settings = settingsOn(settings, date)
  const list: PrayerEntry[] = PRAYER_KEYS
    .filter((key) => key !== 'Imsak' && data.timings[key] !== undefined)
    .map((key) => {
      const manual = settings.manualTimes?.[key]
      const adjustment = settings.adjustments?.[key as AdjustablePrayer] ?? 0
      const calculated = adjustment ? addIqamahTime(data.timings[key], adjustment) : data.timings[key]
      // A manual time replaces the calculated one; an adjustment only moves the calculated one.
      const adhanTime = manual?.adhan || calculated
      const iqamahTime = manual?.iqamah
        ?? (key !== 'Sunrise' && key in settings.iqamahOffsets
          ? addIqamahTime(adhanTime, settings.iqamahOffsets[key as keyof IqamahOffsets])
          : null)
      const entry: PrayerEntry = { name: key === 'Lastthird' ? 'Last Third' : key, key, time: adhanTime, iqamahTime }
      if (manual?.adhan) entry.calculatedTime = calculated
      return entry
    })
  const dhuhrIndex = list.findIndex((p) => p.key === 'Dhuhr')
  if (dhuhrIndex !== -1) {
    const manual = settings.manualTimes?.Jumuah
    const adhanTime = manual?.adhan || settings.jumuahAdhan || list[dhuhrIndex].time
    const first: PrayerEntry = {
      name: "Jumu'ah", key: 'Jumuah', time: adhanTime,
      iqamahTime: manual?.iqamah ?? addIqamahTime(adhanTime, settings.iqamahOffsets.Jumuah),
    }
    const extra = (settings.extraJumuah ?? []).map((j): PrayerEntry => ({ name: "Jumu'ah", key: `Jumuah:${j.id}`, time: j.adhan, iqamahTime: j.iqamah }))
    // With more than one congregation they are numbered in the order of their times.
    const jumuah = extra.length
      ? [first, ...extra].sort((a, b) => a.time.split(' ')[0].localeCompare(b.time.split(' ')[0])).map((p, i) => ({ ...p, name: `Jumu'ah ${i + 1}` }))
      : [first]
    list.splice(dhuhrIndex + 1, 0, ...jumuah)
  }
  return list
}

const PRAYER_NAMES: Record<IqamahPrayer, string> = { Fajr: 'Fajr', Dhuhr: 'Dhuhr', Jumuah: "Jumu'ah", Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Isha' }

/** Ticker notices for iqamah changes starting within the next week. */
export function upcomingIqamahNotices(changes: IqamahChange[] | undefined, date: Date, days = 7): string[] {
  const today = dayKey(date)
  const last = dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days))
  return (changes ?? [])
    .filter((change) => change.from > today && change.from <= last)
    .sort((a, b) => a.from.localeCompare(b.from))
    .map((change) => {
      const [y, m, d] = change.from.split('-').map(Number)
      const when = new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
      const what = change.time
        ? t('at {time}', { time: twelveHour(change.time) })
        : t(change.offset === 1 ? '1 minute after adhan' : '{count} minutes after adhan', { count: change.offset ?? 0 })
      return t('From {date}, {prayer} iqamah will be {when}.', { date: when, prayer: t(PRAYER_NAMES[change.prayer]), when: what })
    })
}

/** The cards the display shows on a day: Jumu'ah belongs to Friday only. */
export const listedOn = (prayers: PrayerEntry[], isFriday: boolean) =>
  isFriday ? prayers : prayers.filter((p) => prayerKind(p.key) !== 'Jumuah')

const CONGREGATIONAL_KEYS = ['Fajr', 'Dhuhr', 'Jumuah', 'Asr', 'Maghrib', 'Isha']

/** The prayer a list entry belongs to: further Jumu'ah congregations have keys like "Jumuah:abc". */
export const prayerKind = (key: string) => key.split(':')[0]

export function filterCongregational(prayers: PrayerEntry[], isFriday: boolean): PrayerEntry[] {
  return prayers.filter((p) => {
    const kind = prayerKind(p.key)
    return CONGREGATIONAL_KEYS.includes(kind) && !(kind === 'Dhuhr' && isFriday) && !(kind === 'Jumuah' && !isFriday)
  })
}
