// The full-page states before the mosque display can be shown.
import { LocationPicker } from './settings/LocationPicker'
import type { LocationState } from './types'
import { t } from './i18n'
import { useEffect } from 'react'

/** While the sign-in is read from the browser, which takes a moment. */
export function StartingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center">
      <div className="text-4xl animate-pulse">🕌</div>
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4">
      <div className="text-center" role="status">
        <div className="text-4xl animate-pulse mb-4">🕌</div>
        <p className="text-sm text-gray-300">
          {status === 'loading'
            ? t('Loading your mosque settings…')
            : t('Your mosque settings could not be loaded. Check the connection, then try again.')}
        </p>
        {status === 'error' && (
          <button type="button" onClick={() => window.location.reload()} className="mt-5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300">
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
    <div className='min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4'>
      <div className='w-full max-w-sm sm:max-w-md text-center'>
        <div className='text-5xl md:text-6xl mb-4'>🕌</div>
        <h1 className='text-2xl md:text-3xl font-bold text-white mb-2'>Nimaaz Time Viewer</h1>
        <p className='text-sm md:text-base text-gray-400 mb-8'>{t('Set your mosque location to get started')}</p>
        <LocationPicker value={null} onChange={onChange} tone='dark' />
      </div>
    </div>
  )
}

/** While the first day's times are fetched. */
export function TimesLoadingScreen({ background, dark }: { background: string; dark: boolean }) {
  return (
    <div className={`min-h-screen bg-gradient-to-br ${background} flex items-center justify-center`}>
      <div className='text-center'>
        <div className='text-4xl md:text-5xl mb-4 animate-pulse'>🕌</div>
        <p className={`text-sm md:text-base ${dark ? 'text-gray-300' : 'text-gray-500'}`}>
          {t('Loading prayer times...')}
        </p>
      </div>
    </div>
  )
}

/** When no prayer times can be had at all. */
export function TimesErrorScreen({ error, onRetry, onOpenSettings }: { error: string; onRetry: () => void; onOpenSettings: () => void }) {
  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4'>
      <div className='text-center text-white max-w-md' role='alert'>
        <div className='text-5xl mb-4'>⚠️</div>
        <p className='text-lg font-semibold'>{t('Prayer times could not be loaded.')}</p>
        <p className='mt-2 text-sm text-gray-300'>{t('Check the internet connection. This screen tries again every 30 seconds.')}</p>
        <p className='mt-1 text-xs text-gray-500'>{t('Details: {error}', { error })}</p>
        <button type='button' onClick={onRetry} className='mt-5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300'>
          {t('Try again now')}
        </button>
        {/* A wrong location or method can be changed back without a connection. */}
        <button type='button' onClick={onOpenSettings} className='mt-5 ms-3 px-5 py-2.5 rounded-xl border border-white/30 text-sm font-semibold text-white hover:bg-white/10'>
          {t('Settings')}
        </button>
      </div>
    </div>
  )
}
