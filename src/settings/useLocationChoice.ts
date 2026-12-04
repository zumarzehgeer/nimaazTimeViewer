import { useRef, useState } from 'react'
import { chooseLocation, type SettingsUpdate } from './chooseLocation'
import type { LocationState } from '../types'

export type ZoneLookup = 'idle' | 'finding' | 'failed'

/** Choosing a location in a form, which should not be saved while the time zone is still being found. */
export function useLocationChoice(update: SettingsUpdate) {
  const [lookup, setLookup] = useState<ZoneLookup>('idle')
  const request = useRef(0)

  const choose = (location: LocationState) => {
    const id = ++request.current
    setLookup('finding')
    void chooseLocation(location, (updater) => { if (id === request.current) update(updater) })
      .then((found) => { if (id === request.current) setLookup(found ? 'idle' : 'failed') })
  }
  /** For a zone picked by hand: a late answer must not replace it. */
  const cancel = () => {
    request.current++
    setLookup('idle')
  }

  return { lookup, choose, cancel }
}

export type LocationChoice = ReturnType<typeof useLocationChoice>
