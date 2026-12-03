import type { MonthCache } from '../types/index.ts'

export interface CalculationInputs {
  lat: number
  lng: number
  methodId: number | null
}

/** A cached month is only usable, even as a stale fallback, for the inputs that produced it. */
export function matchesInputs(month: MonthCache, inputs: CalculationInputs): boolean {
  return month.lat === inputs.lat && month.lng === inputs.lng && month.methodId === inputs.methodId
}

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
      method: `${day.method} · estimated from last year`,
    })),
  }
}
