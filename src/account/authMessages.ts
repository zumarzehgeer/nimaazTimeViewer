import { t } from '../i18n/index.ts'

// The same message whether or not the email has an account, so the form cannot be used to discover accounts.
export const RESET_SENT = t('If an account uses this email, a password reset link is on its way. Check your inbox and spam folder, and use the newest link if you asked more than once.')

const AUTH_ERRORS: Record<string, string> = {
  'auth/email-already-in-use': t('An account with this email already exists.'),
  'auth/invalid-credential': t('Incorrect email or password.'),
  'auth/wrong-password': t('Incorrect email or password.'),
  'auth/user-not-found': t('No account found with this email.'),
  'auth/weak-password': t('Password must be at least 6 characters.'),
  'auth/invalid-email': t('Please enter a valid email address.'),
  'auth/network-request-failed': t('No internet connection. Please try again when online.'),
  'auth/too-many-requests': t('Too many attempts. Please try again later.'),
  'setup/rolled-back': t('Setup could not be saved. No account was kept; please try again.'),
  'setup/account-retained': t('Setup could not be confirmed. Your account may exist; sign in with this email instead of creating it again.'),
}

/** The message for a Firebase or setup error code. */
export function getErrorMessage(code: string): string {
  return AUTH_ERRORS[code] ?? t('Something went wrong. Please try again.')
}
