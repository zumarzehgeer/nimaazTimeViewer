import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SUPPORT_NAME, SUPPORT_UPI_ID } from './links'
import { qrPath, upiPaymentLink } from './support'
import { t } from '../i18n'

export default function SupportDialog({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)
  const qr = useMemo(() => qrPath(upiPaymentLink(SUPPORT_UPI_ID, SUPPORT_NAME)), [])

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('keydown', onKey, true); previous?.focus() }
  }, [onClose])

  const copy = async () => {
    try { await navigator.clipboard.writeText(SUPPORT_UPI_ID); setCopied(true) } catch { /* the ID stays visible to copy by hand */ }
  }

  // A portal, so a transformed or scrolling parent (such as Settings) cannot clip the overlay.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={(e) => { e.stopPropagation(); onClose() }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-title"
        className="w-full max-w-sm max-h-full overflow-y-auto rounded-2xl bg-white p-6 text-start text-slate-700 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="support-title" className="text-lg font-bold text-slate-900">{t('Support Nimaaz Time Viewer')}</h2>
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
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          {t('Close')}
        </button>
      </div>
    </div>,
    document.body,
  )
}
