/** A screen's clock may drift this far before the display warns. */
export const CLOCK_TOLERANCE_MS = 2 * 60_000
/** Without a connection, a date before this year means the clock was never set. */
export const EARLIEST_PLAUSIBLE_YEAR = 2026
/** Round trips slower than this tell too little about the clock to judge it. */
export const MAX_ROUND_TRIP_MS = 10_000

export type ClockProblem = { kind: 'offset'; minutes: number } | { kind: 'unset'; year: number } | null

/** The server's time minus the device's, taking the server's reading as halfway through the request. */
export function serverOffset(serverMs: number, sentAt: number, receivedAt: number): number | null {
  if (!Number.isFinite(serverMs) || receivedAt - sentAt > MAX_ROUND_TRIP_MS || receivedAt < sentAt) return null
  return serverMs - (sentAt + receivedAt) / 2
}

/** What is wrong with the device clock, if anything. offsetMs is null when the server could not be asked. */
export function clockProblem(offsetMs: number | null, deviceNow: Date): ClockProblem {
  if (offsetMs !== null) {
    return Math.abs(offsetMs) > CLOCK_TOLERANCE_MS ? { kind: 'offset', minutes: Math.round(-offsetMs / 60_000) } : null
  }
  return deviceNow.getFullYear() < EARLIEST_PLAUSIBLE_YEAR ? { kind: 'unset', year: deviceNow.getFullYear() } : null
}

function amount(minutes: number) {
  const m = Math.abs(minutes)
  if (m < 90) return `${m} minute${m === 1 ? '' : 's'}`
  const hours = Math.round(m / 60)
  if (hours < 48) return `${hours} hours`
  return `${Math.round(hours / 24)} days`
}

/** The warning shown on screen: a positive offset in minutes means the device is fast. */
export function describeClockProblem(problem: NonNullable<ClockProblem>) {
  if (problem.kind === 'unset') return `This screen's date is set to ${problem.year}.`
  return `This screen's clock is ${amount(problem.minutes)} ${problem.minutes > 0 ? 'fast' : 'slow'}.`
}
