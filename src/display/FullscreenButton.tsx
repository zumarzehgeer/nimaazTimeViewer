import { useEffect, useState } from 'react'
import { IconMaximize, IconMinimize } from '@tabler/icons-react'
import { t } from '../i18n'

/** Enters or leaves full screen. Hidden where the browser has no full screen (iPhone Safari). */
export function FullscreenButton({ className }: { className: string }) {
  const [isFullscreen, setIsFullscreen] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement)
  useEffect(() => {
    const update = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  if (typeof document === 'undefined' || !document.fullscreenEnabled) return null
  const label = isFullscreen ? t('Exit full screen') : t('Enter full screen')
  const toggle = () => {
    const change = isFullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    change.catch(() => { /* refused by the browser; nothing to do */ })
  }
  return (
    <button type="button" onClick={toggle} className={className} title={label} aria-label={label}>
      {isFullscreen ? <IconMinimize size={16} /> : <IconMaximize size={16} />}
    </button>
  )
}
