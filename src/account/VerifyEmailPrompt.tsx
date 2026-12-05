import { useState } from 'react'
import type { EmailVerification } from './useEmailVerification'
import { readSnoozed, snooze, verifyLaterKey } from './snooze'
import { tRich } from '../i18n/rich'
import { t } from '../i18n'

/** A corner card asking an unverified account to verify its email; it never covers the times for good. */
export function VerifyEmailPrompt({ uid, verification }: { uid: string; verification: EmailVerification }) {
  const [hidden, setHidden] = useState(() => readSnoozed(verifyLaterKey(uid)))
  if (verification.verified || hidden) return null
  return (
    <section aria-label={t('Verify your email')} className="prompt">
      <h2 className="text-sm font-bold">{t('Verify your email')}</h2>
      <p className="mt-1 text-xs">
        {tRich('Open the verification link sent to {email}, or send a new one. A verified email is how you get back in if you forget the password.', { email: <strong className="break-all" dir="ltr">{verification.email}</strong> })}
      </p>
      {verification.message && <p role="status" className="mt-2 text-xs text-accent-ink">{verification.message}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={verification.busy} onClick={() => { void verification.send() }} className="btn btn-sm btn-primary">{t('Send link')}</button>
        <button type="button" disabled={verification.busy} onClick={() => { void verification.check() }} className="btn btn-sm btn-secondary">{t("I've verified")}</button>
        <button type="button" onClick={() => { snooze(verifyLaterKey(uid)); setHidden(true) }} className="btn btn-sm text-muted hover:text-ink">{t('Later')}</button>
      </div>
    </section>
  )
}
