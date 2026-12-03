import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { fetchPrayerTimes, type PrayerTimesResult } from '../services/aladhan';

const RETRY_MS = 30_000;

interface UsePrayerTimesResult {
  data: PrayerTimesResult | null;
  loading: boolean;
  error: string | null;
}

interface Outcome {
  key: string;
  data: PrayerTimesResult | null;
  error: string | null;
}

export function usePrayerTimes(date: Date | null, lat: number | null, lng: number | null, methodId?: number | null): UsePrayerTimesResult {
  const key = date && lat !== null && lng !== null ? `${format(date, 'yyyy-MM-dd')}|${lat}|${lng}|${methodId ?? ''}` : null;
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [attempt, setAttempt] = useState(0);

  // A result is only ever shown for the date and place that requested it.
  const current = key !== null && outcome?.key === key ? outcome : null;

  useEffect(() => {
    if (key === null || date === null || lat === null || lng === null) return;

    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    fetchPrayerTimes(date, lat, lng, methodId)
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
  }, [key, attempt]);

  return { data: current?.data ?? null, loading: key !== null && !current, error: current?.error ?? null };
}
