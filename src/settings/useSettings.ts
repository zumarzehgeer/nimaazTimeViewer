import { useState, useCallback, useEffect, useRef } from 'react'
import type { MosqueSettings } from '../types'
import { newAccountSettings } from './settings'
import { createSettings, readLocalSettings, saveSettings, watchSettings, writeLocalSettings } from '../cloud/accountStore'
import { mergeEdits } from './mergeEdits'

/**
 * loading: nothing known yet; never shown as real settings, so setup cannot overwrite them.
 * missing: the server confirmed this account has no settings.
 */
export type SettingsStatus = 'loading' | 'ready' | 'missing' | 'error'

interface State { uid: string | null; settings: MosqueSettings; status: SettingsStatus }

/** A save waiting a moment for further edits. before: what the first of them was made on. */
interface Pending { uid: string; before: MosqueSettings; settings: MosqueSettings; timer: ReturnType<typeof setTimeout> }

function initialState(uid: string | null): State {
  const local = uid ? readLocalSettings(uid) : null
  return local ? { uid, settings: local, status: 'ready' } : { uid, settings: newAccountSettings(), status: 'loading' }
}

export function useSettings(uid: string | null = null) {
  const [state, setState] = useState(() => initialState(uid))
  const pending = useRef<Pending | null>(null)
  /** The account has no stored settings yet, so the next save creates them. */
  const creating = useRef(false)
  const hadSettings = useRef(false)

  /** The account whose latest save was refused, for example by the database rules. */
  const [failedFor, setFailedFor] = useState<string | null>(null)
  const send = useCallback(({ uid: account, before, settings }: Pending) => {
    setFailedFor(null)
    const create = creating.current
    const written = create
      ? createSettings(account, settings, () => { creating.current = false })
      : saveSettings(account, before, settings)
    written.catch((err) => {
      console.error('Could not save settings', err)
      if (create) creating.current = true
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
    creating.current = false
    hadSettings.current = uid !== null && readLocalSettings(uid) !== null
    if (!uid) return
    const unsubscribe = watchSettings(uid, (stored) => {
      const waiting = pending.current?.uid === uid ? pending.current : null
      if (waiting) {
        if (!stored.exists) return
        // Changes from elsewhere arriving now are shown under the edit about to be saved.
        creating.current = false
        hadSettings.current = true
        waiting.settings = mergeEdits(waiting.before, waiting.settings, stored.settings)
        waiting.before = stored.settings
        setState({ uid, settings: waiting.settings, status: 'ready' })
        writeLocalSettings(uid, waiting.settings)
        return
      }
      if (stored.exists) {
        creating.current = false
        hadSettings.current = true
        setState({ uid, settings: stored.settings, status: 'ready' })
        writeLocalSettings(uid, stored.settings)
      } else if (stored.confirmed) {
        // Settings that were here and are gone stay gone: the account was deleted elsewhere.
        if (!hadSettings.current) creating.current = true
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
        const waiting = pending.current
        pending.current = null
        if (waiting) send(waiting)
      }, 500)
      pending.current = { uid, before: pending.current?.before ?? previous, settings: next, timer }
    },
    [uid, send],
  )

  /** Sends a waiting save now, for example before signing out. */
  const flush = useCallback(() => {
    const waiting = pending.current
    if (!waiting) return
    clearTimeout(waiting.timer)
    pending.current = null
    send(waiting)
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
