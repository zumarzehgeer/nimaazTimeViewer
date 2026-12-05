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
import { AppMark } from '../shared/AppMark'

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
    <div className="page flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm sm:max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mb-4"><AppMark /></div>
          <h1 className="text-2xl font-extrabold">Nimaaz Time Viewer</h1>
          <p className="text-sm text-muted mt-1">
            {mode === 'signin' ? t('Sign in to your mosque account') : mode === 'signup' ? t('Create your mosque account') : t('Reset your password')}
          </p>
          <button type="button" onClick={() => setLanguage(language === 'ur' ? 'en' : 'ur')} className="block mx-auto mt-3 text-sm text-muted underline underline-offset-4 hover:text-ink">
            {language === 'ur' ? LANGUAGE_LABELS.en : t('{language} (draft)', { language: LANGUAGE_LABELS.ur })}
          </button>
          <a href={DEMO_URL} className="link inline-block mt-4 text-sm">
            {t('Explore the guest demo')}
          </a>
        </div>

        {/* Card */}
        <div className="card rounded-2xl p-6 shadow-xl sm:p-8">
          <form onSubmit={mode === 'signin' ? handleSignIn : mode === 'signup' ? handleSignUp : handleReset} noValidate>
            {mode === 'reset' && (
              <p className="mb-4 text-sm text-muted">
                {t("Enter the email you use to sign in. We'll send a link to choose a new password.")}
              </p>
            )}
            {mode === 'signup' && (
              <MosqueSignUpFields mosqueName={mosqueName} onMosqueName={setMosqueName} school={school} onSchool={setSchool} location={location} onLocation={setLocation} />
            )}

            {/* Email */}
            <div className="mb-4">
              <label htmlFor="account-email" className="field-label">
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
                className="field px-4 py-2.5"
              />
            </div>

            {/* Password */}
            {mode !== 'reset' && (
            <div className="mb-4">
              <label htmlFor="account-password" className="field-label">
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
                  className="field px-4 py-2.5 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                  tabIndex={-1}
                  aria-label={showPassword ? t('Hide password') : t('Show password')}
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
              {mode === 'signin' && (
                <div className="mt-1.5 text-right">
                  <button type="button" disabled={loading} onClick={() => goTo('reset')} className="link text-xs font-semibold">
                    {t('Forgot password?')}
                  </button>
                </div>
              )}
            </div>
            )}

            {/* Phone — sign-up only, optional */}
            {mode === 'signup' && (
              <div className="mb-5">
                <label htmlFor="account-phone" className="field-label">
                  {t('Phone Number')} <span className="font-normal normal-case">{t('(optional)')}</span>
                </label>
                <input
                  id="account-phone"
                  type="tel"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 000 0000"
                  className="field px-4 py-2.5"
                />
              </div>
            )}

            {/* Error */}
            {error && (
              <div role="alert" className="msg msg-error mb-4">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="msg msg-ok mb-4">
                {notice}
              </div>
            )}

            {mode === 'signup' && (
              <label className="mb-4 flex items-start gap-2 text-xs text-muted">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>
                  {tRich("I am 18 or older, I agree to the {terms}, and I consent to my data being used to run my mosque's display as the {privacy} describes.", {
                    terms: <a href={TERMS_URL} target="_blank" rel="noopener" className="link">{t('Terms of use')}</a>,
                    privacy: <a href={PRIVACY_URL} target="_blank" rel="noopener" className="link">{t('Privacy notice')}</a>,
                  })}
                </span>
              </label>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading
                ? { signin: t('Signing in…'), signup: t('Creating account…'), reset: t('Sending…') }[mode]
                : { signin: t('Sign In'), signup: t('Create Account'), reset: t('Send reset link') }[mode]}
            </button>
          </form>

          {/* Toggle */}
          <p className="mt-5 text-center text-sm text-muted">
            {mode === 'signin' && (
              <>
                {t('New mosque?')}{' '}
                <button type="button" disabled={loading} onClick={() => goTo('signup')} className="link font-semibold">
                  {t('Create account')}
                </button>
              </>
            )}
            {mode === 'signup' && (
              <>
                {t('Already have an account?')}{' '}
                <button type="button" disabled={loading} onClick={() => goTo('signin')} className="link font-semibold">
                  {t('Sign in')}
                </button>
              </>
            )}
            {mode === 'reset' && (
              <button type="button" disabled={loading} onClick={() => goTo('signin')} className="link font-semibold">
                {t('Back to sign in')}
              </button>
            )}
          </p>
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          <a href={PRIVACY_URL} className="underline underline-offset-2 hover:text-ink">{t('Privacy')}</a>
          {' · '}
          <a href={TERMS_URL} className="underline underline-offset-2 hover:text-ink">{t('Terms')}</a>
          {' · '}
          <Feedback label={t('Feedback')} className="underline underline-offset-2 hover:text-ink" />
        </p>
        <p className="mt-3 text-center text-xs">
          <SupportButton className="link" />
        </p>
      </div>
    </div>
  )
}
