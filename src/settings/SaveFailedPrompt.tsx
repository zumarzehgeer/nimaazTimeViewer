import { t } from '../i18n'

/** Shown when the account refused a change, which would otherwise disappear without a word. */
export function SaveFailedPrompt({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section role="alert" className="rounded-xl border border-red-300 bg-white p-4 text-[#1a3035] shadow-lg">
      <h2 className="text-sm font-bold text-red-600">{t('Your last change was not saved')}</h2>
      <p className="mt-1 text-xs">{t('The account did not accept it. Open Settings, check the change and save again. If it keeps happening, send feedback.')}</p>
      <button type="button" onClick={onDismiss} className="mt-3 rounded-lg bg-[#11999e] px-3 py-1.5 text-xs font-semibold text-white">{t('Close')}</button>
    </section>
  )
}
