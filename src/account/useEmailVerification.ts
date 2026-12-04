import { useCallback, useEffect, useState } from 'react'
import { sendEmailVerification, type User } from 'firebase/auth'
import { t } from '../i18n'
import { accountProblem } from './authMessages'

export interface EmailVerification {
  email: string
  verified: boolean
  busy: boolean
  message: string | null
  send: () => Promise<void>
  check: () => Promise<void>
}

/** Whether the signed-in email is verified, with sending the link and checking again. */
export function useEmailVerification(user: User | null): EmailVerification | null {
  const [state, setState] = useState<{ uid: string | null; verified: boolean; message: string | null }>({ uid: null, verified: false, message: null })
  const [busy, setBusy] = useState(false)
  const uid = user?.uid ?? null
  const current = state.uid === uid ? state : { uid, verified: false, message: null }
  const verified = Boolean(user?.emailVerified) || current.verified

  /** Asks Firebase whether the link has been opened; true if it has. */
  const refresh = useCallback(async () => {
    if (!user) return false
    await user.reload()
    if (user.emailVerified) setState({ uid: user.uid, verified: true, message: null })
    return user.emailVerified
  }, [user])

  // The link is usually opened in another tab or on another device: look again on return.
  useEffect(() => {
    if (!user || verified) return
    const onShow = () => { if (document.visibilityState === 'visible') refresh().catch(() => { /* offline */ }) }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [user, verified, refresh])

  if (!user?.email) return null

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true)
    try {
      const message = await action()
      setState((prev) => ({ uid: user.uid, verified: prev.uid === user.uid && prev.verified, message }))
    } catch (err) {
      const code = (err as { code?: string }).code ?? ''
      const message = code === 'auth/too-many-requests'
        ? t('Too many attempts. Please wait a few minutes and try again.')
        : accountProblem(code) ?? t('That did not work. Check the connection and try again.')
      setState((prev) => ({ uid: user.uid, verified: prev.uid === user.uid && prev.verified, message }))
    } finally {
      setBusy(false)
    }
  }

  return {
    email: user.email,
    verified,
    busy,
    message: current.message,
    send: () => run(async () => {
      await sendEmailVerification(user)
      return t('Link sent. Check your inbox and spam folder.')
    }),
    check: () => run(async () => (await refresh()) ? null : t('Not verified yet. Open the link in the email, then check again.')),
  }
}
