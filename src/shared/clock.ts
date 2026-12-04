/** "HH:mm", 00:00 to 23:59. */
export const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/
/** "yyyy-MM-dd". */
export const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** Minutes after midnight of "HH:mm"; anything after a space, such as a zone name, is ignored. */
export function minutesOf(time: string) {
  const [h, m] = time.split(' ')[0].split(':').map(Number)
  return h * 60 + m
}
