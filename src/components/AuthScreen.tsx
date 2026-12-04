import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { IconEye, IconEyeOff } from '@tabler/icons-react'
import { auth } from '../firebase'
import { LocationPicker } from './LocationPicker'
import { SupportButton } from './SupportButton'
import type { LocationState, SchoolPreset, UserProfile } from '../types'
import { newAccountSettings, SCHOOL_PRESETS } from '../lib/settings'
import { clearLocalSettings, createAccountDocuments, writeLocalSettings } from '../lib/accountStore'
import { FEEDBACK_URL, PRIVACY_URL, TERMS_URL, TV_PAIRING_ENABLED } from '../lib/links'
import { readPairingLink } from '../lib/pairing'
import { PairWithPhone } from './PairWithPhone'
import { PRIVACY_VERSION, privacySeenKey } from '../lib/privacyVersion'
import { language, LANGUAGE_LABELS, setLanguage, t } from '../i18n'
import { tRich } from '../i18n/rich'

type Mode = 'signin' | 'signup' | 'reset'

// The same message whether or not the email has an account, so the form cannot be used to discover accounts.
const RESET_SENT = t('If an account uses this email, a password reset link is on its way. Check your inbox and spam folder, and use the newest link if you asked more than once.')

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

function getErrorMessage(code: string): string {
  return AUTH_ERRORS[code] ?? t('Something went wrong. Please try again.')
}

export function AuthScreen({ onSignupPendingChange }: { onSignupPendingChange: (pending: boolean) => void }) {
  const [mode, setMode] = useState<Mode>('signin')
  const [pairing, setPairing] = useState(false)
  // A phone that scanned a TV's code signs in first; the approval follows.
  const pairingRequest = TV_PAIRING_ENABLED && readPairingLink(window.location.search, window.location.hash) !== null

  // Sign-in fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Sign-up extra fields
  const [mosqueName, setMosqueName] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState<LocationState | null>(null)
  const [school, setSchool] = useState<SchoolPreset | ''>('')

  const [consent, setConsent] = useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const reset = () => {
    setError(null)
    setEmail('')
    setPassword('')
    setMosqueName('')
    setPhone('')
    setLocation(null)
    setSchool('')
    setConsent(false)
    setShowPassword(false)
  }

  const goTo = (next: Mode) => {
    const typedEmail = email
    reset()
    setNotice(null)
    // Moving between sign-in and reset keeps the email already typed.
    if (next === 'reset' || mode === 'reset') setEmail(typedEmail)
    setMode(next)
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const address = email.trim()
    if (!address) {
      setError(t('Please enter the email for your mosque account.'))
      return
    }
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, address)
      setNotice(RESET_SENT)
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      if (code === 'auth/user-not-found') setNotice(RESET_SENT)
      else setError(getErrorMessage(code))
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      // onAuthStateChanged in useAuth will pick up the new user — no need to navigate manually
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      setError(getErrorMessage(code))
    } finally {
      setLoading(false)
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!mosqueName.trim()) {
      setError(t('Please enter your mosque name.'))
      return
    }
    if (!school) {
      setError(t("Please choose your mosque's school of practice."))
      return
    }
    if (!location) {
      setError(t('Please select your mosque location.'))
      return
    }
    if (!consent) {
      setError(t('Please tick the box to agree before creating the account.'))
      return
    }

    setLoading(true)
    onSignupPendingChange(true)
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
      const { uid } = credential.user

      const profile: UserProfile = {
        uid,
        email: email.trim(),
        mosqueName: mosqueName.trim(),
        phoneNumber: phone.trim(),
        location,
        createdAt: Date.now(),
        privacy: { version: PRIVACY_VERSION, at: Date.now(), kind: 'consented' },
      }

      const initialSettings = newAccountSettings({ mosqueName: mosqueName.trim(), location, school })

      // Firestore commits both documents or neither. Keep the signup screen
      // mounted until setup finishes, even though Auth has already signed in.
      try {
        await createAccountDocuments(uid, profile, initialSettings)
      } catch (firestoreErr: unknown) {
        clearLocalSettings(uid)
        const code = (firestoreErr as { code?: string }).code ?? ''
        let rolledBack = false
        // Only a definitive rejection permits deleting this newly created user.
        // A lost acknowledgment must not delete an account whose batch may exist.
        if (['permission-denied', 'unauthenticated', 'invalid-argument'].includes(code)) {
          try { await deleteUser(credential.user); rolledBack = true } catch { /* retain a recoverable account */ }
        }
        await signOut(auth)
        throw { code: rolledBack ? 'setup/rolled-back' : 'setup/account-retained' }
      }
      // Local cache is optional; a successful cloud setup must not be rolled back
      // just because browser storage is full or disabled.
      writeLocalSettings(uid, initialSettings)
      try { localStorage.setItem(privacySeenKey(uid), PRIVACY_VERSION) } catch { /* read from the profile instead */ }
      // The display prompts until the address is verified, with a button to send this again.
      sendEmailVerification(credential.user).catch((err) => console.error('Could not send the verification email', err))
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      setError(getErrorMessage(code))
    } finally {
      setLoading(false)
      onSignupPendingChange(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-sm sm:max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🕌</div>
          <h1 className="text-2xl font-bold text-white">Nimaaz Time Viewer</h1>
          <p className="text-sm text-gray-400 mt-1">
            {mode === 'signin' ? t('Sign in to your mosque account') : mode === 'signup' ? t('Create your mosque account') : t('Reset your password')}
          </p>
          <button type="button" onClick={() => setLanguage(language === 'ur' ? 'en' : 'ur')} className="block mx-auto mt-3 text-sm text-gray-300 underline underline-offset-4">
            {language === 'ur' ? LANGUAGE_LABELS.en : `${LANGUAGE_LABELS.ur} (draft)`}
          </button>
          <a href="?demo=1" className="inline-block mt-4 text-sm text-teal-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
            {t('Explore the guest demo')}
          </a>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
          {pairing ? <PairWithPhone onBack={() => setPairing(false)} /> : (<>
          {pairingRequest && <p role="status" className="mb-4 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{t('Sign in on this phone to continue with the screen.')}</p>}
          <form onSubmit={mode === 'signin' ? handleSignIn : mode === 'signup' ? handleSignUp : handleReset} noValidate>
            {mode === 'reset' && (
              <p className="mb-4 text-sm text-gray-500">
                {t("Enter the email you use to sign in. We'll send a link to choose a new password.")}
              </p>
            )}
            {/* Sign-up only fields */}
            {mode === 'signup' && (
              <>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    {t('Mosque Name')}
                  </label>
                  <input
                    type="text"
                    value={mosqueName}
                    onChange={(e) => setMosqueName(e.target.value)}
                    placeholder={t('e.g. Masjid Al-Nur')}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="signup-school" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    {t('School of practice')}
                  </label>
                  <select
                    id="signup-school"
                    value={school}
                    onChange={(e) => setSchool(e.target.value as SchoolPreset | '')}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">{t('Choose…')}</option>
                    {(Object.entries(SCHOOL_PRESETS) as [SchoolPreset, { label: string }][]).map(([key, preset]) => (
                      <option key={key} value={key}>{t(preset.label)}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-400 mt-1 ml-1">{t('Sets the Asr calculation. Every setting can be changed later.')}</p>
                </div>

                <div className="mb-4">
                  <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    {t('Mosque Location')}
                  </span>
                  <LocationPicker value={location} onChange={setLocation} />
                </div>
              </>
            )}

            {/* Email */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                {t('Email')}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('admin@mosque.com')}
                required
                autoComplete="email"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* Password */}
            {mode !== 'reset' && (
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                {t('Password')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? t('At least 6 characters') : '••••••••'}
                  required
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="w-full px-4 py-2.5 pr-10 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
              {mode === 'signin' && (
                <div className="mt-1.5 text-right">
                  <button type="button" disabled={loading} onClick={() => goTo('reset')} className="text-xs text-indigo-600 font-semibold hover:underline">
                    {t('Forgot password?')}
                  </button>
                </div>
              )}
            </div>
            )}

            {/* Phone — sign-up only, optional */}
            {mode === 'signup' && (
              <div className="mb-5">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  {t('Phone Number')} <span className="font-normal normal-case text-gray-400">{t('(optional)')}</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 000 0000"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            )}

            {/* Error */}
            {error && (
              <div role="alert" className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
                {notice}
              </div>
            )}

            {mode === 'signup' && (
              <label className="mb-4 flex items-start gap-2 text-xs text-gray-500">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 flex-shrink-0 accent-indigo-600" />
                <span>
                  {tRich("I am 18 or older, I agree to the {terms}, and I consent to my data being used to run my mosque's display as the {privacy} describes.", {
                    terms: <a href={TERMS_URL} target="_blank" rel="noopener" className="text-indigo-600 underline">{t('Terms of use')}</a>,
                    privacy: <a href={PRIVACY_URL} target="_blank" rel="noopener" className="text-indigo-600 underline">{t('Privacy notice')}</a>,
                  })}
                </span>
              </label>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {loading
                ? { signin: t('Signing in…'), signup: t('Creating account…'), reset: t('Sending…') }[mode]
                : { signin: t('Sign In'), signup: t('Create Account'), reset: t('Send reset link') }[mode]}
            </button>
          </form>

          {/* Toggle */}
          <p className="mt-5 text-center text-sm text-gray-500">
            {mode === 'signin' && (
              <>
                {t('New mosque?')}{' '}
                <button type="button" disabled={loading} onClick={() => goTo('signup')} className="text-indigo-600 font-semibold hover:underline">
                  {t('Create account')}
                </button>
              </>
            )}
            {mode === 'signup' && (
              <>
                {t('Already have an account?')}{' '}
                <button type="button" disabled={loading} onClick={() => goTo('signin')} className="text-indigo-600 font-semibold hover:underline">
                  {t('Sign in')}
                </button>
              </>
            )}
            {mode === 'reset' && (
              <button type="button" disabled={loading} onClick={() => goTo('signin')} className="text-indigo-600 font-semibold hover:underline">
                {t('Back to sign in')}
              </button>
            )}
          </p>
          {TV_PAIRING_ENABLED && mode === 'signin' && !pairingRequest && (
            <button type="button" disabled={loading} onClick={() => setPairing(true)} className="mt-4 w-full rounded-xl border border-indigo-200 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50">
              {t('Sign in with a phone')}
            </button>
          )}
          </>)}
        </div>
        <p className="mt-6 text-center text-xs text-gray-400">
          <a href={PRIVACY_URL} className="underline underline-offset-2 hover:text-gray-200">{t('Privacy')}</a>
          {' · '}
          <a href={TERMS_URL} className="underline underline-offset-2 hover:text-gray-200">{t('Terms')}</a>
          {' · '}
          <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gray-200">{t('Feedback')}</a>
        </p>
        <p className="mt-3 text-center text-xs">
          <SupportButton className="text-teal-300 underline underline-offset-2 hover:text-teal-200" />
        </p>
      </div>
    </div>
  )
}
