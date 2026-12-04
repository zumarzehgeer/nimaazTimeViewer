import { useState } from 'react'
import { t } from '../i18n'
import { accountProblem } from './authMessages'

const ERRORS: Record<string, string> = {
  'auth/invalid-credential': t('That password is not correct.'),
  'auth/wrong-password': t('That password is not correct.'),
  'auth/missing-password': t('Enter your password to confirm.'),
  'auth/too-many-requests': t('Too many attempts. Please wait a few minutes and try again.'),
  'auth/network-request-failed': t('You need to be online to delete your account.'),
  unavailable: t('You need to be online to delete your account.'),
}

interface DeleteAccountProps {
  onDelete: (password: string) => Promise<void>
  inputCls: string
  mutedText: string
}

/** Settings → Account: permanent deletion, confirmed with the account password. */
export function DeleteAccount({ onDelete, inputCls, mutedText }: DeleteAccountProps) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-full py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:underline">
        {t('Delete account…')}
      </button>
    )
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) { setError(ERRORS['auth/missing-password']); return }
    setBusy(true)
    setError(null)
    try {
      await onDelete(password)
      // Signed out: the app returns to the sign-in screen and unmounts this form.
    } catch (err) {
      console.error('Account deletion failed', err)
      const code = (err as { code?: string }).code ?? ''
      setError(ERRORS[code] ?? accountProblem(code) ?? t('The account could not be deleted. Please try again.'))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 rounded-xl border border-red-300/60 p-4" noValidate>
      <p className="text-sm font-semibold text-red-600">{t('Delete this account permanently?')}</p>
      <p className={`text-xs mt-1 mb-3 ${mutedText}`}>
        {t('This deletes the sign-in, the mosque settings, the profile, the cached prayer times, the pictures and the list of screens. It cannot be undone.')}
      </p>
      <label htmlFor="delete-password" className={`text-xs font-semibold block mb-1.5 ${mutedText}`}>{t('Password')}</label>
      <input
        id="delete-password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputCls}
        disabled={busy}
      />
      {error && <p role="alert" className="text-xs text-red-600 mt-2">{error}</p>}
      <div className="flex gap-2 mt-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => { setOpen(false); setPassword(''); setError(null) }}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold border border-current/20 ${mutedText}`}
        >
          {t('Cancel')}
        </button>
        <button type="submit" disabled={busy} className="flex-1 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60">
          {busy ? t('Deleting…') : t('Delete permanently')}
        </button>
      </div>
    </form>
  )
}
