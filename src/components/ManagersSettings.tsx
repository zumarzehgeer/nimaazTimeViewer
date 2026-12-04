import { useEffect, useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { addManager, removeManager, watchManagers } from '../lib/accountStore'
import { managerEmail, MAX_MANAGERS, mosqueLink } from '../lib/managers'
import { t } from '../i18n'

interface Props {
  /** The signed-in account's own id. */
  uid: string
  inputCls: string
  rowBg: string
  mutedText: string
}

const failed = (err: unknown) => console.error('Could not update the managers', err)

/** Who else may change this mosque. Changes apply at once. */
export function ManagersSettings({ uid, inputCls, rowBg, mutedText }: Props) {
  const [managers, setManagers] = useState<string[]>([])
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const link = mosqueLink(window.location.origin, uid)

  useEffect(() => watchManagers(uid, setManagers, failed), [uid])

  const add = () => {
    const email = managerEmail(typed)
    if (!email) { setError(t('Please enter a valid email address.')); return }
    if (managers.length >= MAX_MANAGERS) { setError(t('A mosque can have up to {max} managers.', { max: MAX_MANAGERS })); return }
    setError(null)
    setTyped('')
    addManager(uid, email).catch((err) => { failed(err); setError(t('That did not work. Check the connection and try again.')) })
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true) } catch { /* the link stays visible to copy by hand */ }
  }

  return (
    <div className="flex flex-col gap-2 text-xs">
      <p className={mutedText}>{t('Let others change this mosque from their own accounts. They can change settings, pictures and screens, and can see the hadith API key. They cannot see your profile or delete your account. Changes here apply at once.')}</p>
      {managers.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label={t('Managers')}>
          {managers.map((email) => (
            <li key={email} className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${rowBg}`}>
              <span className="min-w-0 flex-1 break-all" dir="ltr">{email}</span>
              <button type="button" aria-label={t('Remove manager {email}', { email })} onClick={() => { removeManager(uid, email).catch(failed) }} className={`rounded p-1 ${mutedText} hover:text-red-500`}>
                <IconX size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input type="email" aria-label={t("Manager's email")} placeholder={t("Manager's email")} value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }} className={inputCls} />
        <button type="button" onClick={add} className="rounded-lg border border-[#11999e]/40 px-3 py-1.5 font-semibold text-[#11999e] hover:bg-[#11999e]/10">{t('Add')}</button>
      </div>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      {managers.length > 0 && (
        <>
          <p className={mutedText}>{t('Send each of them this link. They sign in, or create an account, with the email listed here and verify it.')}</p>
          <p className="break-all font-mono" dir="ltr" data-testid="mosque-link">{link}</p>
          <button type="button" onClick={copy} className="self-start font-semibold underline underline-offset-2">{copied ? t('Copied') : t('Copy link')}</button>
        </>
      )}
    </div>
  )
}
