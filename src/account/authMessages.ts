import { t } from '../i18n/index.ts'

// The same message whether or not the email has an account, so the form cannot be used to discover accounts.
export const RESET_SENT = t('If an account uses this email, a password reset link is on its way. Check your inbox and spam folder, and use the newest link if you asked more than once. After changing the password, sign in again on every screen.')

const WRONG_CREDENTIALS = t('Incorrect email or password.')
const WEAK_PASSWORD = t('Choose a longer or stronger password.')

// Problems with the account or the address, which read the same wherever they happen.
const ACCOUNT_PROBLEMS: Record<string, string> = {
  'auth/user-disabled': t('This account has been disabled.'),
  'auth/user-token-expired': t('Your sign-in has expired. Sign out and sign in again.'),
}

const AUTH_ERRORS: Record<string, string> = {
  'auth/email-already-in-use': t('An account with this email already exists.'),
  'auth/invalid-credential': WRONG_CREDENTIALS,
  'auth/wrong-password': WRONG_CREDENTIALS,
  'auth/user-not-found': WRONG_CREDENTIALS,
  'auth/missing-password': t('Please enter your password.'),
  'auth/missing-email': t('Please enter your email address.'),
  'auth/weak-password': WEAK_PASSWORD,
  'auth/password-does-not-meet-requirements': WEAK_PASSWORD,
  'auth/invalid-email': t('Please enter a valid email address.'),
  'auth/network-request-failed': t('No internet connection. Please try again when online.'),
  'auth/too-many-requests': t('Too many attempts. Please try again later.'),
  'setup/rolled-back': t('Setup could not be saved. No account was kept; please try again.'),
  'setup/account-retained': t('Setup could not be confirmed. Your account may exist; sign in with this email instead of creating it again.'),
}

// When the API key does not allow this web address (or is wrong), Firebase builds the code from the server's sentence.
const REFUSED = /^auth\/(permission-denied|requests-from-referer|requests-to-this-api|api-key)/

/** The message for a disabled account, an expired sign-in or a refused web address; null for other codes. */
export function accountProblem(code: string): string | null {
  if (REFUSED.test(code)) return t('The sign-in service refused this web address. Open the app at its usual address.')
  return ACCOUNT_PROBLEMS[code] ?? null
}

/** The message for a Firebase or setup error code. */
export function getErrorMessage(code: string): string {
  return AUTH_ERRORS[code] ?? accountProblem(code) ?? t('Something went wrong. Please try again.')
}
