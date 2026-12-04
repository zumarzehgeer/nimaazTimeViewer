// Addresses shown to visitors. The contact email is a build variable so it is never committed.
const base = import.meta.env.BASE_URL

export const PRIVACY_URL = `${base}privacy`
export const TERMS_URL = `${base}terms`
export const REPO_URL = 'https://github.com/zumarzehgeer/nimaazTimeViewer'
export const ISSUES_URL = `${REPO_URL}/issues`
/** Opens the public feedback form (.github/ISSUE_TEMPLATE/feedback.yml). */
export const FEEDBACK_URL = `${ISSUES_URL}/new?template=feedback.yml`
/** The person or organisation responsible for the data, as named on the privacy notice. */
export const OPERATOR_NAME: string = import.meta.env.VITE_OPERATOR_NAME?.trim() ?? ''
export const CONTACT_EMAIL: string = import.meta.env.VITE_CONTACT_EMAIL?.trim() ?? ''
/** UPI ID for voluntary support of the developer. Unset, no support option is shown anywhere. */
export const SUPPORT_UPI_ID: string = import.meta.env.VITE_SUPPORT_UPI_ID?.trim() ?? ''
export const SUPPORT_NAME: string = import.meta.env.VITE_SUPPORT_NAME?.trim() ?? ''
/** Whether the app sends anonymous error reports to its own server. */
export const ERROR_REPORTS_ENABLED = import.meta.env.VITE_ERROR_REPORTS === 'true'
/** reCAPTCHA Enterprise site key for Firebase App Check; unset, App Check is off. */
export const APP_CHECK_SITE_KEY: string = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim() ?? ''
/** Signing a TV in from a phone. Needs Firestore rules deployed first; see docs/TV-PAIRING.md. */
export const TV_PAIRING_ENABLED = import.meta.env.VITE_TV_PAIRING === 'true'
/** Letting several accounts manage one mosque. Needs Firestore rules deployed first; see docs/MANAGERS.md. */
export const MANAGERS_ENABLED = import.meta.env.VITE_MANAGERS === 'true'
/** Whether the build added Cloudflare Web Analytics (see build/cloudflareAnalytics.ts). */
export const ANALYTICS_ENABLED = Boolean(import.meta.env.VITE_CF_ANALYTICS_TOKEN?.trim())

export type LegalPageName = 'privacy' | 'terms'

/** The legal page for a path such as /privacy, or null for any other path. */
export function legalPageFor(pathname: string): LegalPageName | null {
  const page = pathname.slice(base.length).replace(/\/$/, '')
  return page === 'privacy' || page === 'terms' ? page : null
}
