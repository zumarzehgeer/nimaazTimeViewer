// Settings and setup are kept out of the display's first file. They are still fetched as soon as the
// display runs: a screen may stay open past a release, after which the old files are gone.
import { lazy } from 'react'

const loadModal = () => import('./SettingsModal')
const loadWizard = () => import('./SetupWizard')

export const SettingsModal = lazy(() => loadModal().then((module) => ({ default: module.SettingsModal })))
export const SetupWizard = lazy(() => loadWizard().then((module) => ({ default: module.SetupWizard })))

export function preloadSettings() {
  void Promise.all([loadModal(), loadWizard()]).catch(() => { /* tried again when opened */ })
}
