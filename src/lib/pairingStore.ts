// The short-lived document through which a phone answers a waiting TV.
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import type { Sealed } from './pairing'

const ref = (id: string) => doc(db, 'pairings', id)

export const openPairing = (id: string) => setDoc(ref(id), { createdAt: serverTimestamp() })
export const answerPairing = (id: string, sealed: Sealed) => updateDoc(ref(id), { ...sealed })
export const closePairing = (id: string) => deleteDoc(ref(id))

export function watchPairing(id: string, onAnswer: (sealed: Sealed) => void, onError: (err: Error) => void) {
  return onSnapshot(ref(id), (snapshot) => {
    const { sender, iv, data } = (snapshot.data() ?? {}) as Partial<Sealed>
    if (typeof sender === 'string' && typeof iv === 'string' && typeof data === 'string') onAnswer({ sender, iv, data })
  }, onError)
}
