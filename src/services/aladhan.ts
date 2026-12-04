import { format, parse } from 'date-fns'
import type { AladhanResponse, PrayerTimesData, HijriDate, CalculationMethod, DayCache, CalculationInputs } from '../types'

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

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`)
  }

  const json: AladhanResponse = await res.json()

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

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
  const json = await res.json()
  if (json.code !== 200) throw new Error('Unexpected API response')

  return (json.data as AladhanResponse['data'][]).map((day) => ({
    date: day.date.gregorian.date,   // "DD-MM-YYYY"
    timings: day.timings,
    hijri: day.date.hijri,
    method: day.meta.method.name,
  }))
}

export async function fetchMethods(): Promise<CalculationMethod[]> {
  const res = await fetch(`${BASE_URL}/methods`)
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
  const json = await res.json()
  // json.data is an object keyed by method id
  return Object.values(json.data as Record<string, { id: number; name: string }>)
    .filter(({ id }) => id !== 99)
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => a.id - b.id)
}

export async function fetchNextHijriHoliday(): Promise<{ name: string; date: Date }> {
  const res = await fetch(`${BASE_URL}/nextHijriHoliday`)
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
  const json = await res.json()
  const { hijri, gregorian } = json.data
  const name: string = hijri.holidays?.[0] ?? 'Islamic Holiday'
  return { name, date: parse(gregorian.date, 'dd-MM-yyyy', new Date()) }
}
