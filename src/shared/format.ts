import { locale, ltr } from '../i18n/index.ts'

/** A "yyyy-MM-dd" day, such as "Fri, 12 Mar 2027". */
export function formatDay(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/**
 * The running clock, as "hh:mm:ss" and AM or PM. Read through the getters, not a date library: where the
 * device's clocks skip an hour, wallClock supplies the mosque's reading through them (prayer-times/time.ts).
 */
export function clockText(now: Date) {
  const two = (n: number) => String(n).padStart(2, '0')
  const hours = now.getHours()
  return { time: `${two(hours % 12 || 12)}:${two(now.getMinutes())}:${two(now.getSeconds())}`, period: hours < 12 ? 'AM' : 'PM' }
}

/** "HH:mm" as a 12-hour time; anything after a space is ignored. */
export function twelveHour(time: string) {
  const [h, m] = time.split(' ')[0].split(':').map(Number)
  return ltr(`${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`)
}
