import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, Rounding } from 'adhan'
import type { CalculationInputs, HijriDate, PrayerTimesData } from '../types/index.ts'

/**
 * Prayer times calculated on this device with the adhan library, set up to match AlAdhan's
 * defaults: the same method parameters, no extra minutes, angle-based high-latitude rule,
 * and midnight and night thirds measured from sunset to sunrise.
 */

interface MethodDefinition {
  id: number
  name: string
  fajr: number
  /** Degrees below the horizon, or minutes after Maghrib when ishaMinutes is set. */
  isha?: number
  ishaMinutes?: number
  /** Maghrib at this angle below the horizon, or these minutes after sunset. */
  maghribAngle?: number
  maghribMinutes?: number
  /** Minutes AlAdhan adds to these times for this method. */
  sunriseMinutes?: number
  dhuhrMinutes?: number
  asrMinutes?: number
  sunsetMinutes?: number
  /** AlAdhan's reference location, used to choose a method automatically. */
  location?: [number, number]
}

/** AlAdhan's method list (https://api.aladhan.com/v1/methods), copied so it works offline. */
export const CALCULATION_METHODS: readonly MethodDefinition[] = [
  { id: 0, name: 'Shia Ithna-Ashari, Leva Institute, Qum', fajr: 16, isha: 14, maghribAngle: 4, location: [34.6415764, 50.8746035] },
  { id: 1, name: 'University of Islamic Sciences, Karachi', fajr: 18, isha: 18, location: [24.8614622, 67.0099388] },
  { id: 2, name: 'Islamic Society of North America (ISNA)', fajr: 15, isha: 15, location: [39.7042123, -86.3994387] },
  { id: 3, name: 'Muslim World League', fajr: 18, isha: 17, location: [51.5194682, -0.1360365] },
  { id: 4, name: 'Umm Al-Qura University, Makkah', fajr: 18.5, ishaMinutes: 90, location: [21.3890824, 39.8579118] },
  { id: 5, name: 'Egyptian General Authority of Survey', fajr: 19.5, isha: 17.5, location: [30.0444196, 31.2357116] },
  { id: 7, name: 'Institute of Geophysics, University of Tehran', fajr: 17.7, isha: 14, maghribAngle: 4.5, location: [35.6891975, 51.3889736] },
  { id: 8, name: 'Gulf Region', fajr: 19.5, ishaMinutes: 90, location: [24.1323638, 53.3199527] },
  { id: 9, name: 'Kuwait', fajr: 18, isha: 17.5, location: [29.375859, 47.9774052] },
  { id: 10, name: 'Qatar', fajr: 18, ishaMinutes: 90, location: [25.2854473, 51.5310398] },
  { id: 11, name: 'Majlis Ugama Islam Singapura, Singapore', fajr: 20, isha: 18, location: [1.352083, 103.819836] },
  { id: 12, name: 'Union Organization Islamic de France', fajr: 12, isha: 12, location: [48.856614, 2.3522219] },
  { id: 13, name: 'Diyanet İşleri Başkanlığı, Turkey (experimental)', fajr: 18, isha: 17, sunriseMinutes: -7, dhuhrMinutes: 5, asrMinutes: 4, sunsetMinutes: 7, maghribMinutes: 7, location: [39.9333635, 32.8597419] },
  { id: 14, name: 'Spiritual Administration of Muslims of Russia', fajr: 16, isha: 15, location: [54.734791, 55.9578555] },
  { id: 15, name: 'Moonsighting Committee Worldwide (Moonsighting.com)', fajr: 18, isha: 18 },
  { id: 16, name: 'Dubai (experimental)', fajr: 18.2, isha: 18.2, dhuhrMinutes: 3, sunsetMinutes: 3, maghribMinutes: 3, location: [25.0762677, 55.087404] },
  { id: 17, name: 'Jabatan Kemajuan Islam Malaysia (JAKIM)', fajr: 20, isha: 18, location: [3.139003, 101.686855] },
  { id: 18, name: 'Tunisia', fajr: 18, isha: 18, location: [36.8064948, 10.1815316] },
  { id: 19, name: 'Algeria', fajr: 18, isha: 17, location: [36.753768, 3.0587561] },
  { id: 20, name: 'Kementerian Agama Republik Indonesia', fajr: 20, isha: 18, location: [-6.2087634, 106.845599] },
  { id: 21, name: 'Morocco', fajr: 19, isha: 17, dhuhrMinutes: 5, maghribMinutes: 5, location: [33.9715904, -6.8498129] },
  { id: 22, name: 'Comunidade Islamica de Lisboa', fajr: 18, ishaMinutes: 77, maghribMinutes: 3, dhuhrMinutes: 5, location: [38.7222524, -9.1393366] },
  { id: 23, name: 'Ministry of Awqaf, Islamic Affairs and Holy Places, Jordan', fajr: 18, isha: 18, maghribMinutes: 5, location: [31.9461222, 35.923844] },
]

const MOONSIGHTING = 15
const UMM_AL_QURA = 4

function distanceKm([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]) {
  const rad = Math.PI / 180
  const a = Math.sin((lat2 - lat1) * rad / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lng2 - lng1) * rad / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(a))
}

/**
 * The method used when the mosque has not chosen one: like AlAdhan, the one whose reference location is
 * nearest, except that AlAdhan uses Umm al-Qura throughout Saudi Arabia (known here by its time zone).
 */
export function automaticMethod(lat: number, lng: number, timeZone?: string): MethodDefinition {
  // The zone may be only this screen's own, so the place must fit too.
  const saudi = timeZone === 'Asia/Riyadh' && lat > 16 && lat < 32.5 && lng > 34 && lng < 56
  if (saudi) return CALCULATION_METHODS.find((m) => m.id === UMM_AL_QURA)!
  let best = CALCULATION_METHODS[1]
  let bestDistance = Infinity
  for (const method of CALCULATION_METHODS) {
    if (!method.location) continue
    const d = distanceKm([lat, lng], method.location)
    if (d < bestDistance) { best = method; bestDistance = d }
  }
  return best
}

export function methodFor(inputs: Pick<CalculationInputs, 'lat' | 'lng' | 'methodId'>, timeZone?: string): MethodDefinition {
  return CALCULATION_METHODS.find((m) => m.id === inputs.methodId) ?? automaticMethod(inputs.lat, inputs.lng, timeZone)
}

function parametersFor(method: MethodDefinition, inputs: CalculationInputs, ramadan: boolean) {
  let params: CalculationParameters
  if (method.id === MOONSIGHTING) {
    params = CalculationMethod.MoonsightingCommittee()
  } else {
    const ishaMinutes = method.ishaMinutes && method.id === UMM_AL_QURA && ramadan ? 120 : method.ishaMinutes
    params = new CalculationParameters('Other', method.fajr, method.isha ?? 0, ishaMinutes ?? 0, method.maghribAngle ?? 0)
  }
  // Only AlAdhan's own minutes; adhan's methods add others (for example Dhuhr +1 for Karachi).
  // adhan counts Isha minutes from sunset, AlAdhan from Maghrib.
  const maghribMinutes = method.maghribMinutes ?? 0
  params.methodAdjustments = {
    fajr: 0, sunrise: method.sunriseMinutes ?? 0, dhuhr: method.dhuhrMinutes ?? 0, asr: 0, maghrib: maghribMinutes, isha: method.ishaMinutes ? maghribMinutes : 0,
  }
  params.madhab = inputs.asrMethod === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle
  params.rounding = Rounding.None // rounded once, when formatted
  return params
}

const DEG = Math.PI / 180

/** The Sun's declination in degrees at a Julian day (the USNO low-precision formula). */
function declination(julianDay: number) {
  const d = julianDay - 2451545.0
  const g = (357.529 + 0.98560028 * d) * DEG
  const q = 280.459 + 0.98564736 * d
  const longitude = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * DEG
  const obliquity = (23.439 - 0.00000036 * d) * DEG
  return Math.asin(Math.sin(obliquity) * Math.sin(longitude)) / DEG
}

const julianDay = (ms: number) => ms / 86_400_000 + 2440587.5

/**
 * Asr: when an object's shadow exceeds its noon shadow by its length (twice for Hanafi).
 *
 * adhan takes the Sun's declination at 0h UT; AlAdhan's published times differ from that by
 * up to 2 minutes, in a seasonal pattern. Fitted against AlAdhan at twelve places from 86° W to
 * 140° E, the closest model takes the shadow angle from the declination 30 hours after 0h UT of
 * the date, then solves the hour angle with the declination at Asr itself. On 1,824 days of 2027
 * it matched to the minute on 91% and was never more than a minute out.
 */
const ASR_ANGLE_DECLINATION_HOURS = 30

function asrTime(date: Date, lat: number, transit: Date, asrMethod: CalculationInputs['asrMethod']) {
  const midnightUT = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const factor = asrMethod === 'hanafi' ? 2 : 1
  const solve = (angleDeclination: number) => {
    const altitude = Math.atan(1 / (factor + Math.tan(Math.abs(lat - angleDeclination) * DEG)))
    let decl = angleDeclination
    let hours = 0
    for (let i = 0; i < 3; i++) {
      const cosHour = (Math.sin(altitude) - Math.sin(decl * DEG) * Math.sin(lat * DEG)) / (Math.cos(decl * DEG) * Math.cos(lat * DEG))
      hours = Math.acos(cosHour) / DEG / 15
      decl = declination(julianDay(transit.getTime() + hours * 3_600_000))
    }
    return new Date(transit.getTime() + hours * 3_600_000)
  }
  const fitted = solve(declination(julianDay(midnightUT + ASR_ANGLE_DECLINATION_HOURS * 3_600_000)))
  // Far north in midwinter the Sun barely rises, and the later declination asks for a height it
  // does not reach that day. The declination at noon always gives a time while the Sun is up.
  return Number.isFinite(fitted.getTime()) ? fitted : solve(declination(julianDay(transit.getTime())))
}

const formatters = new Map<string, Intl.DateTimeFormat>()
/** "HH:mm" on the mosque's clock, rounded to the nearest minute. */
export function formatTime(instant: Date, timeZone: string): string {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    formatters.set(timeZone, formatter)
  }
  return formatter.format(new Date(Math.round(instant.getTime() / 60_000) * 60_000))
}

const HIJRI_MONTHS: readonly [string, string][] = [
  ['Muḥarram', 'مُحَرَّم'], ['Ṣafar', 'صَفَر'], ['Rabīʿ al-awwal', 'رَبيع الأوّل'], ['Rabīʿ al-thānī', 'رَبيع الثاني'],
  ['Jumādá al-ūlá', 'جُمادى الأولى'], ['Jumādá al-ākhirah', 'جُمادى الآخرة'], ['Rajab', 'رَجَب'], ['Shaʿbān', 'شَعْبان'],
  ['Ramaḍān', 'رَمَضان'], ['Shawwāl', 'شَوّال'], ['Dhū al-Qaʿdah', 'ذوالقعدة'], ['Dhū al-Ḥijjah', 'ذوالحجة'],
]
const HIJRI_WEEKDAYS: readonly [string, string][] = [
  ['Al Ahad', 'الاحد'], ['Al Athnayn', 'الاثنين'], ['Al Thalaata', 'الثلاثاء'], ['Al Arba\'a', 'الاربعاء'],
  ['Al Khamees', 'الخميس'], ['Al Juma\'a', 'الجمعة'], ['Al Sabt', 'السبت'],
]

let hijriFormatter: Intl.DateTimeFormat | null | undefined
/**
 * The Umm al-Qura Hijri date for a civil date (its local year, month and day), or null
 * where the browser has no Islamic calendar. Names follow AlAdhan's spelling.
 */
export function hijriDate(date: Date): HijriDate | null {
  if (hijriFormatter === undefined) {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
    hijriFormatter = formatter.resolvedOptions().calendar === 'islamic-umalqura' ? formatter : null
  }
  if (!hijriFormatter) return null
  const parts = hijriFormatter.formatToParts(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)))
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const day = value('day'), month = value('month'), year = value('year')
  if (!day || !month || !year) return null
  const [en, ar] = HIJRI_MONTHS[month - 1]
  const [weekdayEn, weekdayAr] = HIJRI_WEEKDAYS[date.getDay()]
  return {
    date: `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`,
    day: String(day),
    weekday: { en: weekdayEn, ar: weekdayAr },
    month: { number: month, en, ar },
    year: String(year),
  }
}

/**
 * The Hijri date a mosque shows: the Umm al-Qura date moved by the mosque's offset (where the
 * month is sighted a day earlier or later). The weekday stays that of the actual day.
 */
export function hijriWithOffset(date: Date, offset: number): HijriDate | null {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12)
  const hijri = hijriDate(shifted)
  if (!hijri) return null
  const [en, ar] = HIJRI_WEEKDAYS[date.getDay()]
  return { ...hijri, weekday: { en, ar } }
}

export interface CalculatedDay {
  timings: PrayerTimesData
  hijri: HijriDate | null
  method: string
}

const valid = (d: Date) => Number.isFinite(d.getTime())

/**
 * Prayer times for a civil date (its local year, month and day) at the mosque, as "HH:mm"
 * on the mosque's clock. Times that do not occur (near the poles) are left out.
 */
export function calculateDay(date: Date, inputs: CalculationInputs, timeZone: string): CalculatedDay {
  const method = methodFor(inputs, timeZone)
  const hijri = hijriDate(date)
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  const times = new PrayerTimes(new Coordinates(inputs.lat, inputs.lng), day, parametersFor(method, inputs, hijri?.month.number === 9))

  const minutes = (n: number) => n * 60_000
  // Asr from the unadjusted transit: Lisbon's extra Dhuhr minutes do not move it.
  const transit = new Date(times.dhuhr.getTime() - (method.dhuhrMinutes ?? 0) * 60_000)
  const instants: Record<string, Date> = {
    Fajr: times.fajr, Sunrise: times.sunrise, Dhuhr: times.dhuhr, Asr: new Date(asrTime(day, inputs.lat, transit, inputs.asrMethod).getTime() + minutes(method.asrMinutes ?? 0)),
    Sunset: new Date(times.sunset.getTime() + minutes(method.sunsetMinutes ?? 0)), Maghrib: times.maghrib, Isha: times.isha,
    Imsak: new Date(times.fajr.getTime() - minutes(10)),
  }
  // The night runs from sunset to the next sunrise (AlAdhan's standard midnight, for every method).
  const night = times.sunrise.getTime() + minutes(24 * 60) - times.sunset.getTime()
  instants.Midnight = new Date(times.sunset.getTime() + night / 2)
  instants.Firstthird = new Date(times.sunset.getTime() + night / 3)
  instants.Lastthird = new Date(times.sunset.getTime() + night * 2 / 3)

  const timings: Record<string, string> = {}
  for (const [key, instant] of Object.entries(instants)) {
    if (valid(instant)) timings[key] = formatTime(instant, timeZone)
  }
  return { timings: timings as PrayerTimesData, hijri, method: method.name }
}

/** This device's IANA time zone. */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}
