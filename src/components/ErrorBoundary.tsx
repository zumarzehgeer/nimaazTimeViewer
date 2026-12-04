import { Component, type ReactNode } from 'react'
import { reportError } from '../errorReporting'
import { t } from '../i18n'

export const RELOAD_AFTER_MS = 60_000

/** If the screen fails to draw, say so and reload, since nobody may be there to do it. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  private timer: ReturnType<typeof setTimeout> | undefined

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    reportError(error)
    this.timer = setTimeout(() => window.location.reload(), RELOAD_AFTER_MS)
  }

  componentWillUnmount() {
    clearTimeout(this.timer)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="min-h-screen bg-slate-900 flex flex-col items-center justify-center gap-5 px-4 text-center">
        <p className="text-sm text-gray-200">{t('Something went wrong on this screen. It reloads by itself in a minute.')}</p>
        <button type="button" onClick={() => window.location.reload()} className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold">
          {t('Reload now')}
        </button>
      </div>
    )
  }
}
