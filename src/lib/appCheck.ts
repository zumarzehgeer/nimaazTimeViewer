import type { FirebaseApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

/**
 * Firebase App Check proves that requests come from this app. Off unless the build has a
 * reCAPTCHA Enterprise site key; see docs/APP-CHECK.md before enforcing it in Firebase.
 */
export function startAppCheck(app: FirebaseApp, siteKey: string, debugToken?: string) {
  // A development machine registers a debug token instead of solving reCAPTCHA.
  if (debugToken) (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string }).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true })
}
