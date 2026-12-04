import { useState } from 'react'
import { CONTACT_EMAIL, FEEDBACK_URL } from './links'
import { Dialog } from './Dialog'
import { t } from '../i18n'
import { tRich } from '../i18n/rich'

const action = 'mt-2 block w-full rounded-xl border border-slate-300 py-2.5 text-center text-sm font-semibold text-slate-900 hover:bg-slate-50'

/**
 * Sending feedback: by email where the build has a contact address, since that needs no account;
 * otherwise straight to the public form on GitHub.
 */
export function Feedback({ label, className }: { label: string; className?: string }) {
  const [open, setOpen] = useState(false)
  if (!CONTACT_EMAIL) return <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{label}</button>
      {open && (
        <Dialog titleId="feedback-title" title={t('Send feedback')} onClose={() => setOpen(false)}>
          {/* The address is shown in full: a mosque screen may have no email app to open. */}
          <p className="mt-2 text-sm">
            {tRich('Write to {address}. Say which mosque screen or device you mean, and never include a password.', {
              address: <strong className="break-all" dir="ltr">{CONTACT_EMAIL}</strong>,
            })}
          </p>
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Nimaaz Time Viewer feedback')}`} className={action}>{t('Open an email')}</a>
          <p className="mt-4 text-xs text-slate-500">{t('Or post it on GitHub, where it is public and needs a GitHub account.')}</p>
          <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={action}>{t('Open GitHub')}</a>
        </Dialog>
      )}
    </>
  )
}
