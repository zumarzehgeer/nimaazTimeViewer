import { useState } from 'react'
import type { EmailVerification } from '../hooks/useEmailVerification'
import { readSnoozed, snooze, verifyLaterKey } from '../lib/snooze'
import { tRich } from '../i18n/rich'
import { t } from '../i18n'

const button = 'rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60'

/** A corner card asking an unverified account to verify its email; it never covers the times for good. */
export function VerifyEmailPrompt({ uid, verification }: { uid: string; verification: EmailVerification }) {
  const [hidden, setHidden] = useState(() => readSnoozed(verifyLaterKey(uid)))
  if (verification.verified || hidden) return null
  return (
    <section aria-label={t('Verify your email')} className="rounded-xl border border-[#11999e]/30 bg-white p-4 text-[#1a3035] shadow-lg">
      <h2 className="text-sm font-bold">{t('Verify your email')}</h2>
      <p className="mt-1 text-xs">
        {tRich('Open the verification link sent to {email}, or send a new one. A verified email is how you get back in if you forget the password.', { email: <strong className="break-all" dir="ltr">{verification.email}</strong> })}
      </p>
      {verification.message && <p role="status" className="mt-2 text-xs text-[#0d7a7f]">{verification.message}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={verification.busy} onClick={() => { void verification.send() }} className={`${button} bg-[#11999e] text-white`}>{t('Send link')}</button>
        <button type="button" disabled={verification.busy} onClick={() => { void verification.check() }} className={`${button} border border-[#11999e]/40`}>{t("I've verified")}</button>
        <button type="button" onClick={() => { snooze(verifyLaterKey(uid)); setHidden(true) }} className={`${button} text-[#5a8a8e]`}>{t('Later')}</button>
      </div>
    </section>
  )
}
