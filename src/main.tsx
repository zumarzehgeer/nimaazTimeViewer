import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { demoAddress, legalPageFor } from './shared/links'
import { ClockWarning } from './display/ClockWarning'
import { ErrorBoundary } from './shared/ErrorBoundary'
import { applyDocumentLanguage, t } from './i18n'
import { watchForErrors } from './shared/errorReporting'
import { markUpdateReady, UPDATE_CHECK_MS, watchForNewVersion } from './shared/updates'
import { applyTheme, startingTheme } from './display/theme'

// Choose before importing the account application: demo mode never initializes Firebase.
const { isDemo, rewrite } = demoAddress(new URL(window.location.href))
// Before the analytics script, which runs after this one, reads the address.
if (rewrite) window.history.replaceState(null, '', rewrite)
const legalPage = legalPageFor(window.location.pathname)
const LegalPage = lazy(() => import('./legal/LegalPage'))
const App = isDemo
  ? lazy(() => import('./demo/DemoApp'))
  : lazy(() => import('./App'))

// Keep the account application's offline support; a guest visit does not install its cache.
// The development server has no service worker to register.
if (import.meta.env.PROD && !isDemo && !legalPage && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // A display may stay open for months: ask for a new version every hour. The new worker takes
    // over at once; App reloads the page at a quiet moment so the new code runs.
    const watch = watchForNewVersion(navigator.serviceWorker, markUpdateReady)
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registration) => {
        if (registration.active) watch.installed()
        setInterval(() => { registration.update().catch(() => { /* offline: next hour */ }) }, UPDATE_CHECK_MS)
      })
      .catch(console.error)
  })
}

applyDocumentLanguage()
// The guest demo always opens dark; every other page opens in this screen's theme.
applyTheme(isDemo || startingTheme())
watchForErrors()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<p className="page p-6" role="status">{t('Loading Nimaaz…')}</p>}>
        {legalPage ? <LegalPage page={legalPage} /> : <App />}
        {/* The demo runs on a sample clock, so only the real display checks the device's. */}
        {!legalPage && !isDemo && <ClockWarning />}
      </Suspense>
    </ErrorBoundary>
  </StrictMode>,
)
