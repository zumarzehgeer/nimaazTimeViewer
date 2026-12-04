import { useState } from 'react'
import { backupFileName, backupText, MAX_BACKUP_BYTES, parseBackup, readSnapshots } from '../lib/backup'
import type { MosqueSettings } from '../types'
import { locale, t } from '../i18n'

interface SettingsBackupProps {
  uid: string
  /** The saved settings, which a download contains. */
  settings: MosqueSettings
  /** Puts restored settings into the form; they apply when the user saves. */
  onRestore: (settings: MosqueSettings) => void
  mutedText: string
  rowBg: string
}

const LOADED = t('Loaded into Settings. Press Save Settings to apply it, or Cancel to keep the current settings.')
const action = 'font-semibold text-[#11999e] underline underline-offset-2'

/** Settings → Account: download or restore settings, and the daily copies kept on this screen. */
export function SettingsBackup({ uid, settings, onRestore, mutedText, rowBg }: SettingsBackupProps) {
  const [snapshots] = useState(() => readSnapshots(uid))
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  const download = () => {
    const now = new Date()
    const url = URL.createObjectURL(new Blob([backupText(settings, now)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName(settings, now)
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const restoreFile = async (file: File) => {
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error(t('This file is not a settings backup.'))
      onRestore(parseBackup(await file.text(), settings))
      setMessage({ error: false, text: LOADED })
    } catch (err) {
      setMessage({ error: true, text: (err as Error).message })
    }
  }

  return (
    <div className="text-xs">
      <p className={`mb-3 -mt-1 ${mutedText}`}>
        {t('Download a copy of your settings and keep it somewhere safe. Pictures and the hadith API key are not included.')}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={download} className={action}>{t('Download backup')}</button>
        <label className={`${action} cursor-pointer focus-within:ring-2 focus-within:ring-[#11999e]`}>
          {t('Restore from file')}
          <input
            type="file"
            accept="application/json,.json"
            aria-label={t('Backup file')}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = '' // so the same file can be chosen again
              if (file) void restoreFile(file)
            }}
          />
        </label>
      </div>
      {message && <p role={message.error ? 'alert' : 'status'} className={`mt-2 ${message.error ? 'text-red-500' : mutedText}`}>{message.text}</p>}
      {snapshots.length > 0 && (
        <>
          <p className={`mt-4 mb-2 ${mutedText}`}>{t('Daily copies on this screen, removed when you sign out:')}</p>
          <ul aria-label={t('Automatic copies')} className="space-y-1.5">
            {snapshots.map((snapshot) => (
              <li key={snapshot.at} className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${rowBg}`}>
                <span>{new Date(snapshot.at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })} · {snapshot.settings.mosqueName}</span>
                <button type="button" onClick={() => { onRestore(snapshot.settings); setMessage({ error: false, text: LOADED }) }} className={action}>{t('Restore')}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
