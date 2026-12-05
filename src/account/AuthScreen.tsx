import { useState } from 'react'
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { IconEye, IconEyeOff } from '@tabler/icons-react'
import { auth } from '../cloud/firebase'
import { SupportButton } from '../shared/SupportButton'
import type { LocationState, SchoolPreset } from '../types'
import { DEMO_URL, PRIVACY_URL, TERMS_URL } from '../shared/links'
import { Feedback } from '../shared/Feedback'
import { getErrorMessage, RESET_SENT } from './authMessages'
import { createMosqueAccount } from './createMosqueAccount'
import { MosqueSignUpFields } from './MosqueSignUpFields'
import { language, LANGUAGE_LABELS, setLanguage, t } from '../i18n'
import { tRich } from '../i18n/rich'

type Mode = 'signin' | 'signup' | 'reset'

/** For new accounts. Firebase's own password policy should require the same (docs/SECURITY-SETUP.md). */
const MIN_PASSWORD_LENGTH = 8

export function AuthScreen({ onSignupPendingChange }: { onSignupPendingChange: (pending: boolean) => void }) {
  const [mode, setMode] = useState<Mode>('signin')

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
    if (!email.trim()) {
      setError(getErrorMessage('auth/missing-email'))
      return
    }
    if (!password) {
      setError(getErrorMessage('auth/missing-password'))
      return
    }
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
    if (!email.trim()) {
      setError(getErrorMessage('auth/missing-email'))
      return
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('Use a password of at least {count} characters.', { count: MIN_PASSWORD_LENGTH }))
      return
    }
    if (!consent) {
      setError(t('Please tick the box to agree before creating the account.'))
      return
    }

    setLoading(true)
    onSignupPendingChange(true)
    try {
      await createMosqueAccount({
        email: email.trim(), password, mosqueName: mosqueName.trim(), phoneNumber: phone.trim(), location, school,
      })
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
            {language === 'ur' ? LANGUAGE_LABELS.en : t('{language} (draft)', { language: LANGUAGE_LABELS.ur })}
          </button>
          <a href={DEMO_URL} className="inline-block mt-4 text-sm text-teal-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
            {t('Explore the guest demo')}
          </a>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
          <form onSubmit={mode === 'signin' ? handleSignIn : mode === 'signup' ? handleSignUp : handleReset} noValidate>
            {mode === 'reset' && (
              <p className="mb-4 text-sm text-gray-500">
                {t("Enter the email you use to sign in. We'll send a link to choose a new password.")}
              </p>
            )}
            {mode === 'signup' && (
              <MosqueSignUpFields mosqueName={mosqueName} onMosqueName={setMosqueName} school={school} onSchool={setSchool} location={location} onLocation={setLocation} />
            )}

            {/* Email */}
            <div className="mb-4">
              <label htmlFor="account-email" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                {t('Email')}
              </label>
              <input
                id="account-email"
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
              <label htmlFor="account-password" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                {t('Password')}
              </label>
              <div className="relative">
                <input
                  id="account-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? t('At least {count} characters', { count: MIN_PASSWORD_LENGTH }) : '••••••••'}
                  required
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="w-full px-4 py-2.5 pr-10 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                  aria-label={showPassword ? t('Hide password') : t('Show password')}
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
                <label htmlFor="account-phone" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  {t('Phone Number')} <span className="font-normal normal-case text-gray-400">{t('(optional)')}</span>
                </label>
                <input
                  id="account-phone"
                  type="tel"
                  maxLength={40}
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
        </div>
        <p className="mt-6 text-center text-xs text-gray-400">
          <a href={PRIVACY_URL} className="underline underline-offset-2 hover:text-gray-200">{t('Privacy')}</a>
          {' · '}
          <a href={TERMS_URL} className="underline underline-offset-2 hover:text-gray-200">{t('Terms')}</a>
          {' · '}
          <Feedback label={t('Feedback')} className="underline underline-offset-2 hover:text-gray-200" />
        </p>
        <p className="mt-3 text-center text-xs">
          <SupportButton className="text-teal-300 underline underline-offset-2 hover:text-teal-200" />
        </p>
      </div>
    </div>
  )
}
