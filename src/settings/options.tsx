import { automaticMethod, CALCULATION_METHODS } from '../prayer-times/calculate'
import type { LocationState, SchoolPreset } from '../types'
import { t } from '../i18n'
import { SCHOOL_PRESETS } from './settings'

export function SchoolOptions() {
  return (Object.entries(SCHOOL_PRESETS) as [SchoolPreset, { label: string }][]).map(([key, preset]) => (
    <option key={key} value={key}>{t(preset.label)}</option>
  ))
}

/** "Automatic", naming the method it would use for this place, then every method. */
export function MethodOptions({ location, timeZone }: { location: LocationState | null; timeZone: string }) {
  return (
    <>
      <option value="">{location ? t('Automatic (nearest: {name})', { name: automaticMethod(location.lat, location.lng, timeZone).name }) : t('Automatic')}</option>
      {CALCULATION_METHODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </>
  )
}
