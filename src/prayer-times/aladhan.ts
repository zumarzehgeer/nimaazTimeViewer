import { format, parse } from 'date-fns'
import type { AladhanResponse, PrayerTimesData, HijriDate, DayCache, CalculationInputs } from '../types'
import { fetchJson } from '../shared/fetchJson.ts'

const BASE_URL = 'https://api.aladhan.com/v1'

export interface PrayerTimesResult {
  timings: PrayerTimesData
  hijri: HijriDate | null
  method: string
}

/** Query parameters for every calculation input. AlAdhan's school: 0 = standard Asr, 1 = Hanafi. */
export function calculationQuery({ lat, lng, methodId, asrMethod }: CalculationInputs): string {
  const params = new URLSearchParams({ latitude: String(lat), longitude: String(lng), school: asrMethod === 'hanafi' ? '1' : '0' })
  if (methodId != null) params.set('method', String(methodId))
  return params.toString()
}

export async function fetchPrayerTimes(date: Date, inputs: CalculationInputs): Promise<PrayerTimesResult> {
  const url = `${BASE_URL}/timings/${format(date, 'dd-MM-yyyy')}?${calculationQuery(inputs)}`

  const json: AladhanResponse = await fetchJson(url)

  if (json.code !== 200) {
    throw new Error('Unexpected API response')
  }

  return {
    timings: json.data.timings,
    hijri: json.data.date.hijri,
    method: json.data.meta.method.name,
  }
}

export async function fetchMonthCalendar(year: number, month: number, inputs: CalculationInputs): Promise<DayCache[]> {
  const url = `${BASE_URL}/calendar/${year}/${month}?${calculationQuery(inputs)}`

  const json = await fetchJson(url)
  if (json.code !== 200) throw new Error('Unexpected API response')

  return (json.data as AladhanResponse['data'][]).map((day) => ({
    date: day.date.gregorian.date,   // "DD-MM-YYYY"
    timings: day.timings,
    hijri: day.date.hijri,
    method: day.meta.method.name,
  }))
}

/** The IANA time zone AlAdhan finds for a place, such as Asia/Kolkata. */
export async function fetchTimeZone(lat: number, lng: number): Promise<string> {
  const params = new URLSearchParams({ latitude: String(lat), longitude: String(lng) })
  const json = await fetchJson(`${BASE_URL}/timings/${format(new Date(), 'dd-MM-yyyy')}?${params}`)
  const timeZone = json?.data?.meta?.timezone
  if (typeof timeZone !== 'string' || !timeZone) throw new Error('No time zone in the response')
  return timeZone
}

export async function fetchNextHijriHoliday(): Promise<{ name: string; date: Date }> {
  const json = await fetchJson(`${BASE_URL}/nextHijriHoliday`)
  const { hijri, gregorian } = json.data
  const name: string = hijri.holidays?.[0] ?? 'Islamic Holiday'
  return { name, date: parse(gregorian.date, 'dd-MM-yyyy', new Date()) }
}
