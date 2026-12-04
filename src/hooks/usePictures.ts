import { useEffect, useState } from 'react'
import { watchPictures } from '../lib/accountStore'
import type { Picture } from '../lib/pictures'

const NONE: Picture[] = []

/** The account's pictures, kept for offline use by Firestore's local cache. */
export function usePictures(uid: string | null) {
  const [state, setState] = useState<{ uid: string | null; pictures: Picture[] }>({ uid: null, pictures: NONE })
  useEffect(() => {
    if (!uid) return
    return watchPictures(uid, (pictures) => setState({ uid, pictures }), (err) => console.error('Could not load pictures', err))
  }, [uid])
  return state.uid === uid ? state.pictures : NONE
}
