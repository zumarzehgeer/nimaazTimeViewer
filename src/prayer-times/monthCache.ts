import type { CalculationInputs, DayCache, MonthCache } from '../types/index.ts'
import { t } from '../i18n/index.ts'

const zoneOf = (month: MonthCache) => month.days?.[0]?.timeZone

/** Whether a month was asked for in this time zone; if not, it is downloaded again. */
export const sameZone = (month: MonthCache, inputs: CalculationInputs) => zoneOf(month) === inputs.timeZone

/** A cached month is only usable, even as a stale fallback, for the inputs that produced it. */
export function matchesInputs(month: MonthCache, inputs: CalculationInputs): boolean {
  return month.lat === inputs.lat && month.lng === inputs.lng && month.methodId === inputs.methodId
    && (month.asrMethod ?? 'standard') === inputs.asrMethod
    // A month with no zone recorded still serves until it is downloaded again.
    && (zoneOf(month) === undefined || zoneOf(month) === inputs.timeZone)
}

/** The days already stored for these inputs, however old: shown at once, then refreshed. */
export function storedDays(months: (MonthCache | null)[], inputs: CalculationInputs): Record<string, DayCache> {
  const days: Record<string, DayCache> = {}
  for (const month of months) {
    if (month && matchesInputs(month, inputs)) for (const day of month.days ?? []) days[day.date] = day
  }
  return days
}

/** The list rotated to start at an index, so the current month is downloaded first. */
export const startingAt = <T>(list: T[], index: number) => [...list.slice(index), ...list.slice(0, index)]

/**
 * Approximates a missing month from the year before. Prayer times move by only a few minutes,
 * but the Hijri calendar moves about 11 days, so Hijri dates are dropped rather than copied.
 */
export function estimateFromPreviousYear(month: MonthCache, year: number): MonthCache {
  return {
    ...month,
    days: month.days.map((day) => ({
      ...day,
      date: day.date.slice(0, 6) + year, // "DD-MM-YYYY"
      hijri: null,
      method: t('{method} · estimated from last year', { method: day.method }),
    })),
  }
}
