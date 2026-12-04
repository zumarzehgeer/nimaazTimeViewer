import { useMemo, useState } from 'react'
import { Dialog } from './Dialog'
import { SUPPORT_NAME, SUPPORT_UPI_ID } from './links'
import { qrPath, upiPaymentLink } from './support'
import { t } from '../i18n'

export default function SupportDialog({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const qr = useMemo(() => qrPath(upiPaymentLink(SUPPORT_UPI_ID, SUPPORT_NAME)), [])

  const copy = async () => {
    try { await navigator.clipboard.writeText(SUPPORT_UPI_ID); setCopied(true) } catch { /* the ID stays visible to copy by hand */ }
  }

  return (
    <Dialog titleId="support-title" title={t('Support Nimaaz Time Viewer')} onClose={onClose}>
      <p className="mt-2 text-sm">
        {t('The app is free and stays free. If it helps your mosque, you can support its developer with any amount you choose. Scan this code with any UPI app.')}
      </p>
      <svg
        role="img"
        aria-label={t('UPI payment QR code')}
        viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`}
        className="mx-auto my-4 w-52 h-52 bg-white"
        shapeRendering="crispEdges"
      >
        <path d={qr.path} fill="#000" />
      </svg>
      <div className="flex items-center justify-center gap-2 text-sm">
        <span>{t('UPI ID:')} <span dir="ltr" className="font-mono font-semibold text-slate-900">{SUPPORT_UPI_ID}</span></span>
        <button type="button" onClick={copy} className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50">
          {copied ? t('Copied') : t('Copy')}
        </button>
      </div>
      <ul className="mt-4 list-disc space-y-1 ps-5 text-xs text-slate-500">
        <li>{t('This supports the developer of the app. It is not a donation to a mosque or charity, and it cannot be used for zakat.')}</li>
        <li>{t('It is not tax-deductible, and it does not buy any service, feature or priority.')}</li>
        <li>{t('For now, please send only from an Indian bank account by UPI.')}</li>
        <li>{t('The payment happens in your UPI app. This app never sees your payment details.')}</li>
      </ul>
    </Dialog>
  )
}
