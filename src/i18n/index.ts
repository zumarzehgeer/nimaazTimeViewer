// The interface language of this screen. English text is the key; a missing translation shows English.
// Chosen once when the page loads: changing it reloads, so constants may be translated where defined.
import { ur } from './ur.ts'

export type Language = 'en' | 'ur'
export const LANGUAGE_KEY = 'nimaaz-language'
export const LANGUAGE_LABELS: Record<Language, string> = { en: 'English', ur: 'اردو' }

const isLanguage = (value: unknown): value is Language => value === 'en' || value === 'ur'

function chosenLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  // The privacy notice and terms are only in English.
  if (/\/(privacy|terms)\/?$/.test(window.location.pathname)) return 'en'
  // ?lang=ur shows a language once without remembering it, for example to review the demo.
  const asked = new URLSearchParams(window.location.search).get('lang')
  if (isLanguage(asked)) return asked
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY)
    if (isLanguage(stored)) return stored
  } catch { /* storage blocked */ }
  return 'en'
}

export const language = chosenLanguage()
export const isRtl = language === 'ur'
/** For dates; Latin digits keep the times and dates readable together. */
export const locale = isRtl ? 'ur-PK-u-nu-latn' : 'en-GB'

type Vars = Record<string, string | number>

export function translate(to: Language, text: string, vars?: Vars) {
  const found = to === 'ur' ? ur[text] ?? text : text
  return vars ? found.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : found
}

export const t = (text: string, vars?: Vars) => translate(language, text, vars)

/** A prayer's name, keeping the number of a further Jumu'ah. */
export function prayerLabel(name: string) {
  const [, base, number = ''] = /^(.*?)( \d+)?$/.exec(name)!
  return t(base) + number
}

/** Keeps a time such as "5:30 PM" in its own order inside right-to-left text. */
export const ltr = (text: string) => (isRtl ? `⁦${text}⁩` : text)

export function setLanguage(next: Language) {
  try { window.localStorage.setItem(LANGUAGE_KEY, next) } catch { /* applies only through the address */ }
  const url = new URL(window.location.href)
  if (url.searchParams.has('lang')) url.searchParams.set('lang', next)
  window.location.replace(url)
}

/** Sets the page's direction, and loads the Urdu typeface only when it is used. */
export function applyDocumentLanguage() {
  document.documentElement.lang = language
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
  if (!isRtl) return
  const font = document.createElement('link')
  font.rel = 'stylesheet'
  font.href = 'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap'
  document.head.appendChild(font)
}
