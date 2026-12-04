import { useState, useCallback, useEffect, useRef } from 'react'
import type { MosqueSettings } from '../types'
import { newAccountSettings } from './settings'
import { readLocalSettings, saveSettings, watchSettings, writeLocalSettings } from '../cloud/accountStore'

/**
 * loading: nothing known yet; never shown as real settings, so setup cannot overwrite them.
 * missing: the server confirmed this account has no settings.
 */
export type SettingsStatus = 'loading' | 'ready' | 'missing' | 'error'

interface State { uid: string | null; settings: MosqueSettings; status: SettingsStatus }

function initialState(uid: string | null): State {
  const local = uid ? readLocalSettings(uid) : null
  return local ? { uid, settings: local, status: 'ready' } : { uid, settings: newAccountSettings(), status: 'loading' }
}

export function useSettings(uid: string | null = null) {
  const [state, setState] = useState(() => initialState(uid))
  const pending = useRef<{ uid: string; settings: MosqueSettings; timer: ReturnType<typeof setTimeout> } | null>(null)

  /** The account whose latest save was refused, for example by the database rules. */
  const [failedFor, setFailedFor] = useState<string | null>(null)
  const send = useCallback((account: string, settings: MosqueSettings) => {
    setFailedFor(null)
    saveSettings(account, settings).catch((err) => {
      console.error('Could not save settings', err)
      setFailedFor(account)
    })
  }, [])

  // A new account must never render the previous account's in-memory settings.
  const current = state.uid === uid ? state : initialState(uid)
  // What a change builds on. A caller may hold setSettings across an await, so it is not captured there.
  const latest = useRef({ uid, settings: current.settings })
  latest.current = { uid, settings: current.settings }

  useEffect(() => {
    setState(initialState(uid))
    if (!uid) return
    const unsubscribe = watchSettings(uid, (stored) => {
      if (pending.current?.uid === uid) return // a local edit is about to replace this
      if (stored.exists) {
        setState({ uid, settings: stored.settings, status: 'ready' })
        writeLocalSettings(uid, stored.settings)
      } else if (stored.confirmed) {
        setState((prev) => (prev.uid === uid && prev.status === 'ready' ? prev : { uid, settings: newAccountSettings(), status: 'missing' }))
      }
    }, (err) => {
      console.error('Could not load account settings', err)
      setState((prev) => (prev.uid === uid && prev.status === 'ready' ? prev : { uid, settings: newAccountSettings(), status: 'error' }))
    })
    return () => {
      unsubscribe()
      if (pending.current) clearTimeout(pending.current.timer)
      pending.current = null
    }
  }, [uid])

  const setSettings = useCallback(
    (updater: MosqueSettings | ((prev: MosqueSettings) => MosqueSettings)) => {
      if (!uid || latest.current.uid !== uid) return // for an account no longer signed in
      const previous = latest.current.settings
      const next = typeof updater === 'function' ? updater(previous) : updater
      if (next === previous) return
      latest.current = { uid, settings: next }
      setState({ uid, settings: next, status: 'ready' })
      writeLocalSettings(uid, next)
      if (pending.current) clearTimeout(pending.current.timer)
      const timer = setTimeout(() => {
        pending.current = null
        send(uid, next)
      }, 500)
      pending.current = { uid, settings: next, timer }
    },
    [uid, send],
  )

  /** Sends a waiting save now, for example before signing out. */
  const flush = useCallback(() => {
    const waiting = pending.current
    if (!waiting) return
    clearTimeout(waiting.timer)
    pending.current = null
    send(waiting.uid, waiting.settings)
  }, [send])

  // Closing or reloading the page must not drop an edit that is still waiting.
  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [flush])

  const saveFailed = uid !== null && failedFor === uid
  const dismissSaveError = useCallback(() => setFailedFor(null), [])

  return { settings: current.settings, status: current.status, setSettings, flush, saveFailed, dismissSaveError }
}
