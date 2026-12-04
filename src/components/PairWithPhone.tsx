import { useEffect, useState } from 'react'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../firebase'
import { confirmationCode, createTvKeys, newPairingId, PAIRING_MINUTES, pairingLink, unseal } from '../lib/pairing'
import { closePairing, openPairing, watchPairing } from '../lib/pairingStore'
import { qrPath } from '../lib/support'
import { t } from '../i18n'

type State =
  | { step: 'preparing' }
  | { step: 'waiting'; link: string; code: string }
  | { step: 'signing-in' }
  | { step: 'ended'; message: string }

/** The TV's side: a QR code to scan with a signed-in phone, so nobody types a password with a remote. */
export function PairWithPhone({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<State>({ step: 'preparing' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let over = false
    let stop = () => {}
    const id = newPairingId()
    const end = (message: string) => {
      if (over) return
      over = true
      stop()
      closePairing(id).catch(() => { /* it expires on its own */ })
      setState({ step: 'ended', message })
    }
    const expiry = setTimeout(() => end(t('This code has expired.')), PAIRING_MINUTES * 60_000)
    setState({ step: 'preparing' })
    const start = async () => {
      const keys = await createTvKeys()
      await openPairing(id)
      if (over) return
      stop = watchPairing(id, (sealed) => {
        if (over) return
        over = true
        stop()
        clearTimeout(expiry)
        setState({ step: 'signing-in' })
        unseal(keys.privateKey, id, sealed)
          .then(async (secret) => {
            // Removed first: nothing is left behind even if signing in fails.
            await closePairing(id)
            await signInWithEmailAndPassword(auth, secret.email, secret.password)
          })
          .catch((err) => {
            console.error('Pairing failed', err)
            setState({ step: 'ended', message: t('Signing in did not work. Try a new code.') })
          })
      }, (err) => { console.error('Pairing failed', err); end(t('Pairing is not available. Sign in with the password instead.')) })
      const [link, code] = [pairingLink(window.location.origin, id, keys.publicKey), await confirmationCode(id, keys.publicKey)]
      if (!over) setState({ step: 'waiting', link, code })
    }
    start().catch((err) => { console.error('Pairing could not start', err); end(t('Pairing is not available. Sign in with the password instead.')) })
    return () => {
      const wasOver = over
      over = true
      stop()
      clearTimeout(expiry)
      if (!wasOver) closePairing(id).catch(() => { /* it expires on its own */ })
    }
  }, [attempt])

  const qr = state.step === 'waiting' ? qrPath(state.link) : null

  return (
    <div className="text-center text-sm text-gray-600">
      <h2 className="text-lg font-bold text-gray-800">{t('Sign in with a phone')}</h2>
      {state.step === 'preparing' && <p className="mt-4" role="status">{t('Preparing a code…')}</p>}
      {state.step === 'signing-in' && <p className="mt-4" role="status">{t('Signing in…')}</p>}
      {state.step === 'waiting' && qr && (
        <>
          <p className="mt-2">{t("Scan this with your phone's camera and sign in there. Then type this code on the phone.")}</p>
          <svg role="img" aria-label={t('Pairing QR code')} data-link={state.link} viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} className="mx-auto my-3 h-56 w-56 bg-white" shapeRendering="crispEdges">
            <path d={qr.path} fill="#000" />
          </svg>
          <p className="font-mono text-3xl font-bold tracking-[0.3em] text-gray-900" dir="ltr" data-testid="pairing-code">{state.code}</p>
          <p className="mt-2 text-xs text-gray-500">{t('The code works for {count} minutes.', { count: PAIRING_MINUTES })}</p>
        </>
      )}
      {state.step === 'ended' && (
        <>
          <p className="mt-4" role="alert">{state.message}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">{t('New code')}</button>
        </>
      )}
      <button type="button" onClick={onBack} className="mt-5 block w-full text-sm font-semibold text-indigo-600 hover:underline">{t('Back to sign in')}</button>
    </div>
  )
}
