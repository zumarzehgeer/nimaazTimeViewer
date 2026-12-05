import { useEffect, useLayoutEffect, useState } from 'react'
import type { PrayerEntry } from '../types'
import { applyTheme, isNightTime, LAST_THEME_KEY, readThemeMode, saveThemeMode, startingTheme, type ThemeMode } from './theme'

/** This screen's theme: the chosen mode, and whether that means dark right now. */
export function useScreenTheme(now: Date, prayers: PrayerEntry[]) {
  // Theme is a choice for this screen, not the account: automatic, or always light or dark.
  const [themeMode, setThemeMode] = useState<ThemeMode>(readThemeMode);
  const [lastDark] = useState(startingTheme);
  useEffect(() => saveThemeMode(themeMode), [themeMode]);
  // Automatic theme: dark from Maghrib until Fajr; the last theme shown until today's times load.
  const night = isNightTime(now, prayers.find(p => p.key === 'Fajr')?.time, prayers.find(p => p.key === 'Maghrib')?.time);
  const isDark = themeMode === 'auto' ? night ?? lastDark : themeMode === 'dark';
  useLayoutEffect(() => applyTheme(isDark), [isDark]);
  useEffect(() => {
    try { localStorage.setItem(LAST_THEME_KEY, isDark ? 'dark' : 'light') } catch { /* ignore */ }
  }, [isDark]);

  return { themeMode, setThemeMode, isDark }
}
