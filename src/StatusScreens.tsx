// The full-page states before the mosque display can be shown.
import { IconAlertTriangle } from '@tabler/icons-react'
import { LocationPicker } from './settings/LocationPicker'
import type { LocationState } from './types'
import { t } from './i18n'
import { useEffect } from 'react'
import { AppMark } from './shared/AppMark'

const CENTRED = 'page flex items-center justify-center px-4'

/** While the sign-in is read from the browser, which takes a moment. */
export function StartingScreen() {
  return (
    <div className={CENTRED}>
      <AppMark pulse />
    </div>
  )
}

const SETTINGS_RETRY_MS = 60_000

/** Settings are never guessed: nothing is shown or changed until they have loaded. */
export function SettingsStatusScreen({ status }: { status: 'loading' | 'error' }) {
  // Nobody may be standing at a mosque screen, so a failed load is tried again.
  useEffect(() => {
    if (status !== 'error') return
    const timer = setTimeout(() => window.location.reload(), SETTINGS_RETRY_MS)
    return () => clearTimeout(timer)
  }, [status])

  return (
    <div className={CENTRED}>
      <div className="max-w-md text-center" role="status">
        <AppMark pulse={status === 'loading'} />
        <p className="mt-4 text-sm">
          {status === 'loading'
            ? t('Loading your mosque settings…')
            : t('Your mosque settings could not be loaded. Check the connection, then try again.')}
        </p>
        {status === 'error' && (
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-5">
            {t('Try again now')}
          </button>
        )}
      </div>
    </div>
  )
}

/** First-time setup for an account without a location. */
export function LocationSetupScreen({ onChange }: { onChange: (location: LocationState) => void }) {
  return (
    <div className={CENTRED}>
      <div className="w-full max-w-sm sm:max-w-md text-center">
        <AppMark />
        <h1 className="mt-4 mb-2 text-2xl font-extrabold">Nimaaz Time Viewer</h1>
        <p className="mb-8 text-sm text-muted">{t('Set your mosque location to get started')}</p>
        <LocationPicker value={null} onChange={onChange} />
      </div>
    </div>
  )
}

/** While the first day's times are fetched. */
export function TimesLoadingScreen({ background }: { background: string }) {
  return (
    <div className={`min-h-screen bg-gradient-to-br ${background} flex items-center justify-center px-4`}>
      {/* On its own surface: the sky behind runs from night to near white. */}
      <div className="card rounded-2xl px-10 py-8 text-center shadow-lg" role="status">
        <AppMark pulse />
        <p className="mt-4 text-sm">{t('Loading prayer times...')}</p>
      </div>
    </div>
  )
}

/** When no prayer times can be had at all. */
export function TimesErrorScreen({ error, onRetry, onOpenSettings }: { error: string; onRetry: () => void; onOpenSettings: () => void }) {
  return (
    <div className={CENTRED}>
      <div className="max-w-md text-center" role="alert">
        <IconAlertTriangle size={48} strokeWidth={1.5} aria-hidden="true" className="mx-auto mb-4 text-warn-ink" />
        <p className="text-lg font-bold">{t('Prayer times could not be loaded.')}</p>
        <p className="mt-2 text-sm">{t('Check the internet connection. This screen tries again every 30 seconds.')}</p>
        <p className="mt-1 text-xs text-muted">{t('Details: {error}', { error })}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onRetry} className="btn btn-primary">
            {t('Try again now')}
          </button>
          {/* A wrong location or method can be changed back without a connection. */}
          <button type="button" onClick={onOpenSettings} className="btn btn-secondary">
            {t('Settings')}
          </button>
        </div>
      </div>
    </div>
  )
}
