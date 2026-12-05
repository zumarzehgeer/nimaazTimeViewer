import { t } from '../i18n'

/** Shown when the account refused a change, which would otherwise disappear without a word. */
export function SaveFailedPrompt({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section role="alert" className="prompt border-danger">
      <h2 className="text-sm font-bold text-danger-ink">{t('Your last change was not saved')}</h2>
      <p className="mt-1 text-xs">{t('The account did not accept it. Open Settings, check the change and save again. If it keeps happening, send feedback.')}</p>
      <button type="button" onClick={onDismiss} className="btn btn-sm btn-primary mt-3">{t('Close')}</button>
    </section>
  )
}
