import { LocationPicker } from '../settings/LocationPicker'
import { SchoolOptions } from '../settings/options'
import type { LocationState, SchoolPreset } from '../types'
import { t } from '../i18n'

interface MosqueSignUpFieldsProps {
  mosqueName: string
  onMosqueName: (name: string) => void
  school: SchoolPreset | ''
  onSchool: (school: SchoolPreset | '') => void
  location: LocationState | null
  onLocation: (location: LocationState | null) => void
}

/** What sign-up asks about the mosque. */
export function MosqueSignUpFields({ mosqueName, onMosqueName, school, onSchool, location, onLocation }: MosqueSignUpFieldsProps) {
  return (
    <>
      <div className="mb-4">
        <label htmlFor="signup-mosque" className="field-label">
          {t('Mosque Name')}
        </label>
        <input
          id="signup-mosque"
          type="text"
          value={mosqueName}
          onChange={(e) => onMosqueName(e.target.value)}
          maxLength={200}
          placeholder={t('e.g. Masjid Al-Nur')}
          required
          className="field px-4 py-2.5"
        />
      </div>

      <div className="mb-4">
        <label htmlFor="signup-school" className="field-label">
          {t('School of practice')}
        </label>
        <select
          id="signup-school"
          value={school}
          onChange={(e) => onSchool(e.target.value as SchoolPreset | '')}
          className="field px-4 py-2.5"
        >
          <option value="">{t('Choose…')}</option>
          <SchoolOptions />
        </select>
        <p className="text-xs text-muted mt-1 ms-1">{t('Sets the Asr calculation. Every setting can be changed later.')}</p>
      </div>

      <div className="mb-4">
        <span className="field-label">
          {t('Mosque Location')}
        </span>
        <LocationPicker value={location} onChange={onLocation} />
      </div>
    </>
  )
}
