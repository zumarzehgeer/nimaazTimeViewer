import { useEffect, useState } from 'react'
import { clockProblem, describeClockProblem, serverOffset, type ClockProblem } from './clock'
import { t } from '../i18n'

const CHECK_EVERY_MS = 6 * 60 * 60_000

async function checkClock(): Promise<ClockProblem> {
  let offset: number | null = null
  try {
    const sentAt = Date.now()
    const response = await fetch(`${import.meta.env.BASE_URL}api/time`, { cache: 'no-store' })
    const receivedAt = Date.now()
    if (response.ok) {
      const body = await response.json() as { now?: unknown }
      if (typeof body.now === 'number') offset = serverOffset(body.now, sentAt, receivedAt)
    }
  } catch {
    // Offline, or a host without /api/time: fall back to the date check alone.
  }
  return clockProblem(offset, new Date())
}

/** Warns when the device clock is wrong, since every prayer time and countdown follows it. */
export function ClockWarning() {
  const [problem, setProblem] = useState<ClockProblem>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    let active = true
    const run = () => { void checkClock().then((result) => { if (active) { setProblem(result); setDismissed(false) } }) }
    run()
    const timer = setInterval(run, CHECK_EVERY_MS)
    window.addEventListener('online', run)
    return () => { active = false; clearInterval(timer); window.removeEventListener('online', run) }
  }, [])

  if (!problem || dismissed) return null
  return (
    // Above the prayer alert, so it stays usable while one shows.
    <div role="alert" data-not-covered className="fixed top-0 inset-x-0 z-[60] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-warn px-4 py-2 text-center text-sm font-semibold text-brand-ink shadow">
      <span>
        {describeClockProblem(problem)} {t('Prayer times and countdowns follow this clock: set the date and time in the device settings, with automatic time on.')}
      </span>
      <button type="button" onClick={() => setDismissed(true)} className="rounded-md border border-black/30 px-2 py-0.5 text-xs hover:bg-white/30">
        {t('Dismiss')}
      </button>
    </div>
  )
}
