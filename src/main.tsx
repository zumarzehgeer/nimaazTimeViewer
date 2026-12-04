import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { legalPageFor } from './lib/links'
import { ClockWarning } from './components/ClockWarning'
// Set only on a retired host (see README): send visitors to the new address.
const movedTo = import.meta.env.VITE_MOVED_TO
if (movedTo) {
  window.location.replace(new URL(window.location.pathname + window.location.search, movedTo))
}
// Choose before importing the account application: demo mode never initializes Firebase.
const isDemo = new URLSearchParams(window.location.search).get('demo') === '1'
const legalPage = legalPageFor(window.location.pathname)
const LegalPage = lazy(() => import('./pages/LegalPage'))
const App = isDemo
  ? lazy(() => import('./demo/DemoApp'))
  : lazy(() => import('./App'))

// Keep the account application's offline support; a guest visit does not install its cache.
if (!movedTo && !isDemo && !legalPage && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(console.error)
  })
}

if (!movedTo) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Suspense fallback={<p className="p-6" role="status">Loading Nimaaz…</p>}>
        {legalPage ? <LegalPage page={legalPage} /> : <App />}
        {/* The demo runs on a sample clock, so only the real display checks the device's. */}
        {!legalPage && !isDemo && <ClockWarning />}
      </Suspense>
    </StrictMode>,
  )
}
