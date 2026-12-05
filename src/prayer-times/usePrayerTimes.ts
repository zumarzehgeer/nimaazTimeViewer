import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { fetchPrayerTimes, type PrayerTimesResult } from './aladhan';
import type { CalculationInputs } from '../types';

const RETRY_MS = 30_000;

interface UsePrayerTimesResult {
  data: PrayerTimesResult | null;
  loading: boolean;
  error: string | null;
  /** Tries again now instead of waiting for the automatic retry. */
  retry: () => void;
}

interface Outcome {
  key: string;
  data: PrayerTimesResult | null;
  error: string | null;
}

export function usePrayerTimes(date: Date | null, inputs: CalculationInputs | null): UsePrayerTimesResult {
  const key = date && inputs
    ? `${format(date, 'yyyy-MM-dd')}|${inputs.lat}|${inputs.lng}|${inputs.methodId ?? ''}|${inputs.asrMethod}|${inputs.timeZone ?? ''}`
    : null;
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [attempt, setAttempt] = useState(0);

  // A result is only ever shown for the date and place that requested it.
  const current = key !== null && outcome?.key === key ? outcome : null;

  useEffect(() => {
    if (key === null || date === null || inputs === null) return;

    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    fetchPrayerTimes(date, inputs)
      .then((data) => {
        if (!cancelled) setOutcome({ key, data, error: null });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setOutcome({ key, data: null, error: err.message });
        retry = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
      });

    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
    // The key covers every input; Date objects are recreated on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const retry = useCallback(() => {
    setOutcome(null); // show loading while the new attempt runs
    setAttempt((n) => n + 1);
  }, []);

  return { data: current?.data ?? null, loading: key !== null && !current, error: current?.error ?? null, retry };
}
