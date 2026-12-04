import type { Dispatch, SetStateAction } from 'react'
import type { MosqueSettings } from '../../types'
import type { SettingsStyles } from '../styles'

/** What a tab edits: the unsaved copy of the settings. */
export interface DraftProps {
  draft: MosqueSettings
  setDraft: Dispatch<SetStateAction<MosqueSettings>>
  styles: SettingsStyles
}
