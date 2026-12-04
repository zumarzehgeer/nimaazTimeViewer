import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import type { MonthCache } from '../types'

/** An account's cached months of prayer times, one document each, keyed "yyyy-MM". */
export const monthRef = (uid: string, key: string) => doc(db, 'users', uid, 'prayerCache', key)

/** The stored month, or null if there is none or it cannot be read. */
export async function readMonth(uid: string, key: string): Promise<MonthCache | null> {
  try {
    const snapshot = await getDoc(monthRef(uid, key))
    return snapshot.exists() ? (snapshot.data() as MonthCache) : null
  } catch {
    return null
  }
}

/** Queues the save; offline saves are sent when the connection returns. */
export function writeMonth(uid: string, key: string, month: MonthCache) {
  setDoc(monthRef(uid, key), month).catch(console.error)
}
