import { useMemo } from 'react'
import type { MosqueSettings } from '../types'
import { calculationInputs } from '../settings/settings'
import { calculationQuery } from './aladhan'
import { calculateDay } from './calculate'
import { buildPrayerList, filterCongregational, listedOn } from './prayers'
import { usePrayerCache } from './usePrayerCache'
import { usePrayerTimes } from './usePrayerTimes'

/**
 * Today's and tomorrow's prayers for a mosque, from whichever source its settings choose.
 * `date` is today on the mosque's clock and must stay the same object until the day changes.
 */
export function usePrayerSchedule(accountUid: string | null, settings: MosqueSettings, date: Date, timeZone: string) {
  const inputs = calculationInputs(settings)

  const tomorrow = useMemo(() => {
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    return d;
  }, [date]);

  // Calculated on this device: no network, any date. Otherwise AlAdhan, cached by month.
  const onDevice = settings.calculationSource === 'device';
  const inputsKey = inputs ? calculationQuery(inputs) : '';
  const deviceDays = useMemo(
    () => (onDevice && inputs ? { today: calculateDay(date, inputs, timeZone), tomorrow: calculateDay(tomorrow, inputs, timeZone) } : null),
    // inputsKey covers every field of inputs, which is rebuilt on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onDevice, inputsKey, date, tomorrow, timeZone],
  );

  const { getTimingsForDate, syncing, syncProgress, syncTotal } = usePrayerCache(accountUid, onDevice ? null : inputs);

  const cachedData = !onDevice && inputs ? getTimingsForDate(date) : null;
  const cachedTomorrow = !onDevice && inputs ? getTimingsForDate(tomorrow) : null;

  // Fall back to live API only when cache doesn't have the day yet
  const { data: apiData, loading, error, retry: retryPrayerTimes } = usePrayerTimes(!onDevice && !cachedData ? date : null, inputs);
  const { data: apiTomorrowData } = usePrayerTimes(!onDevice && !cachedTomorrow ? tomorrow : null, inputs);

  const data = deviceDays?.today ?? cachedData ?? apiData;
  const tomorrowData = deviceDays?.tomorrow ?? cachedTomorrow ?? apiTomorrowData;

  const isFriday = date.getDay() === 5;
  const prayers = data ? listedOn(buildPrayerList(data, settings, date), isFriday) : [];
  const congregationalPrayers = filterCongregational(prayers, isFriday);

  const tomorrowIsFriday = tomorrow.getDay() === 5;
  const tomorrowPrayers = tomorrowData ? listedOn(buildPrayerList(tomorrowData, settings, tomorrow), tomorrowIsFriday) : [];
  const tomorrowCongregationalPrayers = filterCongregational(tomorrowPrayers, tomorrowIsFriday);

  return {
    tomorrow, data, prayers, congregationalPrayers, tomorrowPrayers, tomorrowCongregationalPrayers,
    loading, error, retry: retryPrayerTimes, syncing, syncProgress, syncTotal,
  }
}
