import { LocationPicker } from '../settings/LocationPicker'
import { SCHOOL_PRESETS } from '../settings/settings'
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
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          {t('Mosque Name')}
        </label>
        <input
          type="text"
          value={mosqueName}
          onChange={(e) => onMosqueName(e.target.value)}
          maxLength={200}
          placeholder={t('e.g. Masjid Al-Nur')}
          required
          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      <div className="mb-4">
        <label htmlFor="signup-school" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          {t('School of practice')}
        </label>
        <select
          id="signup-school"
          value={school}
          onChange={(e) => onSchool(e.target.value as SchoolPreset | '')}
          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="">{t('Choose…')}</option>
          {(Object.entries(SCHOOL_PRESETS) as [SchoolPreset, { label: string }][]).map(([key, preset]) => (
            <option key={key} value={key}>{t(preset.label)}</option>
          ))}
        </select>
        <p className="text-xs text-gray-400 mt-1 ml-1">{t('Sets the Asr calculation. Every setting can be changed later.')}</p>
      </div>

      <div className="mb-4">
        <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          {t('Mosque Location')}
        </span>
        <LocationPicker value={location} onChange={onLocation} />
      </div>
    </>
  )
}
