export const FIRST_RETRY_MS = 30_000
export const LONGEST_RETRY_MS = 10 * 60_000

type Network = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>

const live = new Set<() => void>()

/** Ends every subscription, before the database itself is shut down. */
export function stopWatching() {
  for (const end of [...live]) end()
}

/**
 * A live subscription that starts again after an error. Firestore ends a listener on its first
 * error, and a mosque screen would then show old settings until somebody reloaded it.
 */
export function keepWatching(
  listen: (working: () => void, failed: (error: Error) => void) => () => void,
  onError: (error: Error) => void,
  network: Network | undefined = globalThis.window,
) {
  let stop: (() => void) | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let wait = FIRST_RETRY_MS
  let broken = false
  let ended = false

  const start = () => {
    clearTimeout(timer)
    stop?.()
    broken = false
    stop = listen(
      () => { wait = FIRST_RETRY_MS },
      (error) => {
        if (ended) return
        broken = true
        onError(error)
        timer = setTimeout(start, wait)
        wait = Math.min(wait * 2, LONGEST_RETRY_MS)
      },
    )
  }
  const reconnected = () => { if (broken) start() }
  network?.addEventListener('online', reconnected)
  start()

  const end = () => {
    ended = true
    live.delete(end)
    clearTimeout(timer)
    network?.removeEventListener('online', reconnected)
    stop?.()
    stop = undefined
  }
  live.add(end)
  return end
}
