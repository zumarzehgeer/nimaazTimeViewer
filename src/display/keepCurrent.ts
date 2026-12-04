export const CHECK_MS = 60_000
const LONGEST_WAIT_MS = 30 * 60_000

interface Source<Target, Value> {
  /** What should be showing now. */
  target: () => Target
  /** The same key means the same thing, which need not be loaded again. */
  key: (target: Target) => string
  load: (target: Target) => Promise<Value>
  show: (value: Value) => void
}

/**
 * Keeps something loaded from the network up to date on a screen nobody watches. A failed load is
 * tried again, less and less often, and at once when the connection returns.
 */
export function keepCurrent<Target, Value>(
  { target, key, load, show }: Source<Target, Value>,
  network: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | undefined = globalThis.window,
) {
  let shown: string | null = null
  let loading: string | null = null
  let failed: { key: string; times: number; retryAt: number } | null = null
  let ended = false

  const check = () => {
    const wanted = target()
    const name = key(wanted)
    if (name === shown || name === loading) return
    if (failed?.key === name && Date.now() < failed.retryAt) return
    loading = name
    load(wanted).then((value) => {
      // A slower answer for something no longer wanted must not replace what is.
      if (ended || loading !== name) return
      loading = null
      shown = name
      failed = null
      show(value)
    }, (error) => {
      if (ended || loading !== name) return
      loading = null
      const times = failed?.key === name ? failed.times + 1 : 1
      failed = { key: name, times, retryAt: Date.now() + Math.min(CHECK_MS * 2 ** (times - 1), LONGEST_WAIT_MS) }
      console.error('Could not load; will try again', error)
    })
  }
  const reconnected = () => { failed = null; check() }

  check()
  const timer = setInterval(check, CHECK_MS)
  network?.addEventListener('online', reconnected)
  return () => {
    ended = true
    clearInterval(timer)
    network?.removeEventListener('online', reconnected)
  }
}
