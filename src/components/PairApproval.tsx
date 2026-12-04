import { useState } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { auth } from '../firebase'
import { CODE_LENGTH, confirmationCode, readPairingLink, sameCode, seal } from '../lib/pairing'
import { answerPairing } from '../lib/pairingStore'
import { t } from '../i18n'

const finishPairing = () => window.history.replaceState(null, '', window.location.pathname)

/** The phone's side, shown after opening a TV's QR code while signed in. */
export function PairApproval() {
  const [request, setRequest] = useState(() => readPairingLink(window.location.search, window.location.hash))
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  if (!request) return null

  const close = () => { finishPairing(); setRequest(null) }

  const approve = async (e: React.FormEvent) => {
    e.preventDefault()
    const user = auth.currentUser
    if (!user?.email) return
    setError(null)
    if (!sameCode(code, await confirmationCode(request.id, request.publicKey))) {
      setError(t('That code does not match. Type the code shown on the screen you scanned.'))
      return
    }
    setBusy(true)
    try {
      // Also proves the password is right before it is sent anywhere.
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
      await answerPairing(request.id, await seal(request.publicKey, request.id, { email: user.email, password }))
      setPassword('')
      setDone(true)
    } catch (err) {
      console.error('Could not approve the screen', err)
      const failure = (err as { code?: string }).code ?? ''
      setError(['auth/invalid-credential', 'auth/wrong-password'].includes(failure)
        ? t('That password is not correct.')
        : t('The screen could not be signed in. Scan a new code from it and try again.'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900'
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="pair-title" className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-6 text-sm text-slate-700 shadow-xl">
        <h2 id="pair-title" className="text-lg font-bold text-slate-900">{t('Sign in a screen with this account')}</h2>
        {done ? (
          <>
            <p className="mt-3" role="status">{t('Sent. The screen signs in within a few seconds.')}</p>
            <button type="button" onClick={close} className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 font-semibold text-white">{t('Done')}</button>
          </>
        ) : (
          <form onSubmit={approve}>
            <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900">
              {t('Continue only if you are standing in front of the screen. Never use a code or link that someone sent you: it would give them your account.')}
            </p>
            <label className="mt-4 block">
              <span className="mb-1 block font-semibold">{t('Code on the screen')}</span>
              <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={CODE_LENGTH + 2} autoCapitalize="characters" autoComplete="off" dir="ltr" className={`${input} font-mono uppercase tracking-widest`} />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block font-semibold">{t('Password')}</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={input} />
            </label>
            {error && <p className="mt-3 text-red-600" role="alert">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={close} className="flex-1 rounded-xl border border-slate-300 py-2.5 font-medium">{t('Cancel')}</button>
              <button type="submit" disabled={busy || !code || !password} className="flex-1 rounded-xl bg-indigo-600 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? t('Sending…') : t('Sign in the screen')}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
