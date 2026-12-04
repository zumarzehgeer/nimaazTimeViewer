import { lazy, Suspense, useState } from 'react'
import { SUPPORT_UPI_ID } from './links'
import { t } from '../i18n'

// Loaded on first use, so the QR code library stays out of the display bundle.
const SupportDialog = lazy(() => import('./SupportDialog'))

/** "Support this app": shown only when VITE_SUPPORT_UPI_ID is set. Never place it on the mosque display. */
export function SupportButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  if (!SUPPORT_UPI_ID) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{t('Support this app')}</button>
      {open && (
        <Suspense fallback={null}>
          <SupportDialog onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
