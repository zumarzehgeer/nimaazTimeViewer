import { createReporter } from './errorReport'
import { demoAddress, ERROR_REPORTS_ENABLED } from './links'

const report = createReporter(
  (body) => {
    void fetch(`${import.meta.env.BASE_URL}api/errors`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true,
    }).catch(() => { /* offline: the report is dropped */ })
  },
  () => window.location.pathname,
)

/** Does nothing unless the build turned error reports on, and never reports from the guest demo. */
export function reportError(error: unknown) {
  if (ERROR_REPORTS_ENABLED && !demoAddress(new URL(window.location.href)).isDemo) report(error)
}

export function watchForErrors() {
  window.addEventListener('error', (event) => reportError(event.error ?? event.message))
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
}
