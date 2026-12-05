export type ThemeMode = 'auto' | 'light' | 'dark'
export const THEME_MODE_KEY = 'nimaaz-theme-mode'
/** The theme last shown, used in auto mode until today's times load. */
export const LAST_THEME_KEY = 'nimaaz-theme'

export const THEME_MODE_LABELS: Record<ThemeMode, string> = {
  auto: 'Automatic: dark from Maghrib to Fajr',
  light: 'Always light',
  dark: 'Always dark',
}

export function readThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_MODE_KEY)
    if (stored === 'auto' || stored === 'light' || stored === 'dark') return stored
  } catch { /* storage blocked */ }
  return 'auto'
}

export function saveThemeMode(mode: ThemeMode) {
  try { localStorage.setItem(THEME_MODE_KEY, mode) } catch { /* storage blocked */ }
}

/** Dark from Maghrib until Fajr on the mosque's clock; null until both times are known. */
export function isNightTime(now: Date, fajr: string | undefined, maghrib: string | undefined): boolean | null {
  const minutes = (time: string | undefined) => {
    const match = time && /^(\d{1,2}):(\d{2})/.exec(time)
    return match ? Number(match[1]) * 60 + Number(match[2]) : null
  }
  const start = minutes(fajr), end = minutes(maghrib)
  if (start === null || end === null) return null
  const current = now.getHours() * 60 + now.getMinutes()
  // Far north in summer, Maghrib can fall after midnight.
  return end < start ? current >= end && current < start : current < start || current >= end
}

/** Every token colour follows this, in dialogs and pages outside the display too. */
export function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1c1e' : '#f2f8f8')
}

/** The theme before today's times are known: the chosen one, or in automatic mode the last shown. */
export function startingTheme() {
  const mode = readThemeMode()
  if (mode !== 'auto') return mode === 'dark'
  try { return localStorage.getItem(LAST_THEME_KEY) !== 'light' } catch { return true }
}
