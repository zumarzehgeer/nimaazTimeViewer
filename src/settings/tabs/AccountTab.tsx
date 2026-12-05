import { DeleteAccount } from '../../account/DeleteAccount'
import { SettingsBackup } from '../SettingsBackup'
import type { EmailVerification } from '../../account/useEmailVerification'
import { SupportButton } from '../../shared/SupportButton'
import { PRIVACY_URL, TERMS_URL } from '../../shared/links'
import { Feedback } from '../../shared/Feedback'
import { ScreenStatus } from '../../screens/ScreenStatus'
import type { MosqueSettings } from '../../types'
import { t } from '../../i18n'
import { SectionCard } from '../ui'
import type { SettingsStyles } from '../styles'

interface AccountTabProps {
  /** The saved settings, which backups copy. */
  settings: MosqueSettings
  onRestore: (settings: MosqueSettings) => void
  styles: SettingsStyles
  accountUid?: string | null
  verification?: EmailVerification | null
  onSignOut?: () => void
  onDeleteAccount?: (password: string) => Promise<void>
}

/** Screens, backup, verification, signing out and account deletion. */
export function AccountTab({ settings, onRestore, styles, accountUid, verification, onSignOut, onDeleteAccount }: AccountTabProps) {
  const { inputCls, mutedText, rowBg } = styles
  return (
    <>
      {accountUid && (
        <SectionCard title={t('Mosque Screens')}>
          <ScreenStatus uid={accountUid} inputCls={inputCls} rowBg={rowBg} mutedText={mutedText} />
        </SectionCard>
      )}
      {accountUid && (
        <SectionCard title={t('Backup')}>
          <SettingsBackup uid={accountUid} settings={settings} onRestore={onRestore} mutedText={mutedText} rowBg={rowBg} />
        </SectionCard>
      )}
      <SectionCard title={t('Account')}>
        <p className={`text-xs mb-4 -mt-1 ${mutedText}`}>{t('Manage your mosque account')}</p>
        {verification && (
          <div className="mb-4 text-xs">
            <p className="break-all">{verification.email}: <strong>{verification.verified ? t('verified') : t('not verified')}</strong></p>
            {!verification.verified && (
              <>
                <div className="mt-2 flex gap-4">
                  <button type="button" disabled={verification.busy} onClick={() => { void verification.send() }} className="link font-semibold">{t('Send verification link')}</button>
                  <button type="button" disabled={verification.busy} onClick={() => { void verification.check() }} className="link font-semibold">{t('Check again')}</button>
                </div>
                {verification.message && <p role="status" className={`mt-2 ${mutedText}`}>{verification.message}</p>}
              </>
            )}
          </div>
        )}
        {onSignOut ? (
          <button type="button" onClick={onSignOut} className="btn btn-secondary w-full">
            {t('Sign Out')}
          </button>
        ) : (
          <p className={`text-xs text-center py-4 italic ${mutedText}`}>{t('Not signed in')}</p>
        )}
        {onDeleteAccount && <DeleteAccount onDelete={onDeleteAccount} inputCls={inputCls} mutedText={mutedText} />}
        <p className={`text-xs text-center mt-3 ${mutedText}`}>
          <a href={PRIVACY_URL} target="_blank" rel="noopener" className="underline underline-offset-2">{t('Privacy notice')}</a>
          {' · '}
          <a href={TERMS_URL} target="_blank" rel="noopener" className="underline underline-offset-2">{t('Terms of use')}</a>
          {' · '}
          <Feedback label={t('Send feedback')} className="underline underline-offset-2" />
        </p>
        <p className="text-xs text-center mt-2">
          <SupportButton className="link font-semibold" />
        </p>
      </SectionCard>

    </>
  )
}
