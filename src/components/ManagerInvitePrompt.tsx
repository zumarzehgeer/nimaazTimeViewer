import type { EmailVerification } from '../hooks/useEmailVerification'
import { t } from '../i18n'
import { tRich } from '../i18n/rich'

interface Props {
  reason: 'unverified' | 'not-listed'
  verification: EmailVerification
  onDismiss: () => void
}

/** Shown to someone who opened a mosque's link but cannot manage it yet. */
export function ManagerInvitePrompt({ reason, verification, onDismiss }: Props) {
  const address = <strong className="break-all" dir="ltr">{verification.email}</strong>
  return (
    <section aria-label={t('Mosque invitation')} className="rounded-2xl border border-[#11999e]/30 bg-white p-4 text-xs text-slate-700 shadow-xl">
      <h2 className="text-sm font-bold text-slate-900">{t('Mosque invitation')}</h2>
      <p className="mt-1">
        {reason === 'unverified'
          ? tRich('To manage that mosque, first verify {email} using the link emailed to you.', { email: address })
          : tRich("{email} is not on that mosque's list of managers. Ask them to add exactly this address.", { email: address })}
      </p>
      {verification.message && reason === 'unverified' && <p role="status" className="mt-2 text-[#0d7a7f]">{verification.message}</p>}
      <div className="mt-2 flex flex-wrap gap-3 font-semibold">
        {reason === 'unverified' && (
          <>
            <button type="button" disabled={verification.busy} onClick={() => { void verification.send() }} className="underline underline-offset-2">{t('Send link')}</button>
            <button type="button" disabled={verification.busy} onClick={() => { void verification.check() }} className="underline underline-offset-2">{t("I've verified")}</button>
          </>
        )}
        <button type="button" onClick={onDismiss} className="underline underline-offset-2">{t('Dismiss invitation')}</button>
      </div>
    </section>
  )
}
