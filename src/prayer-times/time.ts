/**
 * The mosque's clock. A screen may be set to a different time zone from its mosque (or be
 * configured from far away), so displayed times follow the mosque's IANA time zone.
 *
 * wallClock returns a Date whose local fields (hours, date, weekday) read as the mosque's
 * clock. The display's date and countdown logic works in that frame unchanged.
 */
const formatters = new Map<string, Intl.DateTimeFormat>()

function partsFormatter(timeZone: string) {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

export function wallClock(instant: Date, timeZone: string): Date {
  const parts = partsFormatter(timeZone).formatToParts(instant)
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value)
  const hour = value('hour')
  const minute = value('minute')
  const wall = new Date(value('year'), value('month') - 1, value('day'), hour, minute, value('second'), instant.getMilliseconds())
  // When the device's clocks spring forward, a time they skip may well exist at the mosque.
  // A Date cannot hold it, so these two readings are given directly.
  if (wall.getHours() !== hour || wall.getMinutes() !== minute) {
    wall.getHours = () => hour
    wall.getMinutes = () => minute
  }
  return wall
}

export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== 'string' || !timeZone) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

/** IANA time zones this browser knows, for the settings list. */
export function timeZoneNames(): string[] {
  const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf
  return supported ? supported('timeZone') : []
}

/**
 * Real time from an instant until a moment on the mosque's clock (a wallClock-style Date).
 * Subtracting two wall-clock dates is an hour out when the clocks change in between.
 */
export function millisecondsUntil(wall: Date, instant: Date, timeZone: string): number {
  const asUtc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds())
  const target = asUtc(wall)
  const offsetAt = (ms: number) => asUtc(wallClock(new Date(ms), timeZone)) - ms
  return target - offsetAt(target - offsetAt(target)) - instant.getTime()
}
