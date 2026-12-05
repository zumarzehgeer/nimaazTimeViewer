import { createContext, useContext, useState } from 'react'

/** Something typed into one of Settings' "add" forms: kept across tabs, and not lost silently. */
export interface Entry { value: unknown; unadded: string | null }

export const Entries = createContext<{
  read: (name: string) => Entry | undefined
  write: (name: string, entry: Entry) => void
} | null>(null)

/**
 * A form's fields. `unadded` names the entry when it holds something not yet added, so saving can
 * ask about it. Without a surrounding Settings window the form simply keeps its own state.
 */
export function useEntry<T extends object>(name: string, empty: T, unadded: (value: T) => string | null) {
  const store = useContext(Entries)
  const [own, setOwn] = useState(empty)
  const value = store ? (store.read(name)?.value as T | undefined) ?? empty : own
  const set = (changed: Partial<T>) => {
    const next = { ...value, ...changed }
    if (store) store.write(name, { value: next, unadded: unadded(next) })
    else setOwn(next)
  }
  return { value, set }
}
