import { PRIVACY_URL } from '../shared/links'
import { PRIVACY_UPDATED } from './privacyVersion'
import { t } from '../i18n'

/** Notice to existing accounts when the privacy notice changes. */
export function PrivacyNoticePrompt({ onAcknowledge }: { onAcknowledge: () => void }) {
  return (
    <section aria-label={t('Privacy notice update')} className="prompt">
      <h2 className="text-sm font-bold">{t('Our privacy notice was updated')}</h2>
      <p className="mt-1 text-xs">
        {t('The notice of {date} explains what your account stores and why, your rights over that data, how to delete it and how to complain.', { date: PRIVACY_UPDATED })}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <a href={PRIVACY_URL} target="_blank" rel="noopener" className="link text-xs font-semibold">{t('Read the notice')}</a>
        <button type="button" onClick={onAcknowledge} className="btn btn-sm btn-primary">{t("OK, I've seen it")}</button>
      </div>
    </section>
  )
}
