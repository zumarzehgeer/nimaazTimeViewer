// Fetches AlAdhan calendars used as the reference in tests/unit/calculate.test.mts.
// Run by hand (node tests/unit/fixtures/fetch-aladhan-reference.mjs); requests are spaced one second apart.
import { writeFile } from 'node:fs/promises'

const KEYS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Midnight', 'Lastthird']
const year = 2027
// A full year for Srinagar with both Asr methods, then one month (including Ramadan) per other method.
const cases = [
  { name: 'srinagar-standard', lat: 34.08, lng: 74.8, school: 0, method: 1, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { name: 'srinagar-hanafi', lat: 34.08, lng: 74.8, school: 1, method: 1, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { name: 'srinagar-automatic', lat: 34.08, lng: 74.8, school: 1, method: null, months: [6] },
  { name: 'london-mwl', lat: 51.5074, lng: -0.1278, school: 0, method: 3, months: [2, 6] },
  { name: 'new-york-isna', lat: 40.7128, lng: -74.006, school: 0, method: 2, months: [2] },
  { name: 'makkah-umm-al-qura', lat: 21.4225, lng: 39.8262, school: 0, method: 4, months: [2] },
  { name: 'cairo-egyptian', lat: 30.0444, lng: 31.2357, school: 0, method: 5, months: [2] },
  { name: 'tehran', lat: 35.6892, lng: 51.389, school: 0, method: 7, months: [2] },
  { name: 'lisbon', lat: 38.7223, lng: -9.1393, school: 0, method: 22, months: [2] },
  { name: 'toronto-moonsighting', lat: 43.6532, lng: -79.3832, school: 0, method: 15, months: [2, 6] },
  { name: 'amman-jordan', lat: 31.9539, lng: 35.9106, school: 0, method: 23, months: [2] },
  { name: 'karachi-hanafi', lat: 24.8607, lng: 67.0011, school: 1, method: 1, months: [2] },
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const out = { source: 'https://api.aladhan.com/v1/calendar', fetched: new Date().toISOString().slice(0, 10), keys: KEYS, cases: [] }
for (const c of cases) {
  const days = {}
  let timezone = ''
  let methodName = ''
  for (const month of c.months) {
    const params = new URLSearchParams({ latitude: String(c.lat), longitude: String(c.lng), school: String(c.school) })
    if (c.method !== null) params.set('method', String(c.method))
    const res = await fetch(`https://api.aladhan.com/v1/calendar/${year}/${month}?${params}`)
    if (!res.ok) throw new Error(`${c.name} ${month}: ${res.status}`)
    const json = await res.json()
    for (const day of json.data) {
      timezone = day.meta.timezone
      methodName = day.meta.method.name
      days[day.date.gregorian.date] = [...KEYS.map((k) => day.timings[k].slice(0, 5)), day.date.hijri.date].join(' ')
    }
    await sleep(1000)
  }
  out.cases.push({ name: c.name, lat: c.lat, lng: c.lng, asrMethod: c.school ? 'hanafi' : 'standard', methodId: c.method, timezone, methodName, days })
  console.log(c.name, Object.keys(days).length, timezone, methodName)
}
await writeFile('tests/unit/fixtures/aladhan-reference.json', JSON.stringify(out, null, 0).replace(/("[0-9-]{10}":)/g, '\n$1') + '\n')
