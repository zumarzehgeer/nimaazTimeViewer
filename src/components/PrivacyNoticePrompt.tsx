import { PRIVACY_URL } from '../lib/links'
import { PRIVACY_UPDATED } from '../lib/privacyVersion'
import { t } from '../i18n'

/** Notice to existing accounts when the privacy notice changes. */
export function PrivacyNoticePrompt({ onAcknowledge }: { onAcknowledge: () => void }) {
  return (
    <section aria-label={t('Privacy notice update')} className="rounded-xl border border-[#11999e]/30 bg-white p-4 text-[#1a3035] shadow-lg">
      <h2 className="text-sm font-bold">{t('Our privacy notice was updated')}</h2>
      <p className="mt-1 text-xs">
        {t('The notice of {date} explains what your account stores and why, your rights over that data, how to delete it and how to complain.', { date: PRIVACY_UPDATED })}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <a href={PRIVACY_URL} target="_blank" rel="noopener" className="text-xs font-semibold text-[#0d7a7f] underline underline-offset-2">{t('Read the notice')}</a>
        <button type="button" onClick={onAcknowledge} className="rounded-lg bg-[#11999e] px-3 py-1.5 text-xs font-semibold text-white">{t("OK, I've seen it")}</button>
      </div>
    </section>
  )
}
