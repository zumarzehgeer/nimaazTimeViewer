import { IconX } from '@tabler/icons-react'
import { ADJUSTABLE_PRAYERS, MAX_ADJUSTMENT_MINUTES } from '../../types'
import { setAdjustment, setManualTime } from '../settings'
import { prayerLabel, t } from '../../i18n'
import { SectionCard } from '../ui'
import type { DraftProps } from './types'
import { NumberInput } from '../NumberInput'

/** Moving calculated times by minutes, or replacing them. */
export function PrayerTimesSections({ draft, setDraft, styles }: DraftProps) {
  const { d, mutedText, rowBg, inlineInput } = styles
  const updateManualTime = (key: string, field: 'adhan' | 'iqamah', value: string) => {
    setDraft((prev) => ({
      ...prev,
      manualTimes: setManualTime(prev.manualTimes, key, field, value),
    }))
  }

  return (
    <>
      <SectionCard title={t('Adjust Calculated Times')} isDark={d} action={
        <button
          type='button'
          onClick={() => setDraft((prev) => ({ ...prev, adjustments: {} }))}
          disabled={Object.keys(draft.adjustments).length === 0}
          className={`text-xs px-2 py-1 rounded-md border transition-colors disabled:opacity-40 ${d ? 'border-[#11999e]/20 text-[#7ba8ac] hover:text-[#f0ebe0] hover:bg-[#11999e]/10' : 'border-[#11999e]/20 text-[#5a8a8e] hover:text-[#1a3035] hover:bg-[#11999e]/10'}`}
        >
          {t('Reset all')}
        </button>
      }>
        <p className={`text-xs -mt-1 mb-3 ${mutedText}`}>
          {t('Move a calculated time by whole minutes to match your printed timetable, for example +2 for Maghrib. Use a minus sign for earlier. A manual time below replaces the calculated time instead.')}
        </p>
        <div className='grid grid-cols-1 min-[430px]:grid-cols-2 sm:grid-cols-3 gap-2'>
          {ADJUSTABLE_PRAYERS.map((key) => (
            <label key={key} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 border ${rowBg}`}>
              <span className='text-xs font-semibold text-[#11999e]'>{prayerLabel(key)}</span>
              <span className='flex items-center gap-1'>
                <NumberInput
                  min={-MAX_ADJUSTMENT_MINUTES}
                  max={MAX_ADJUSTMENT_MINUTES}
                  step={1}
                  aria-label={t('{prayer} adjustment (minutes)', { prayer: prayerLabel(key) })}
                  value={draft.adjustments[key] ?? 0}
                  onValue={(minutes) => setDraft((prev) => setAdjustment(prev, key, minutes))}
                  className={`${inlineInput} w-14 text-right`}
                />
                <span className={`text-xs ${mutedText}`}>{t('min')}</span>
              </span>
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={t('Manual Prayer Times')} isDark={d}>
        <div className='flex items-center justify-between -mt-1 mb-3'>
          <p className={`text-xs ${mutedText}`}>{t('Leave blank to use calculated times')}</p>
          <button
            type='button'
            onClick={() => setDraft((prev) => ({ ...prev, manualTimes: {} }))}
            className={`text-xs px-2 py-1 rounded-md border transition-colors ${d ? 'border-[#11999e]/20 text-[#7ba8ac] hover:text-[#f0ebe0] hover:bg-[#11999e]/10' : 'border-[#11999e]/20 text-[#5a8a8e] hover:text-[#1a3035] hover:bg-[#11999e]/10'}`}
          >
            {t('Reset all')}
          </button>
        </div>
        <div className='flex flex-col gap-2'>
          <div className='grid grid-cols-[1fr_1fr_auto] sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 px-3 py-1.5'>
            <span className={`hidden sm:block text-xs font-semibold uppercase tracking-wide ${mutedText}`}>{t('Prayer')}</span>
            <span className={`text-xs font-semibold uppercase tracking-wide ${mutedText}`}>{t('Adhan')}</span>
            <span className={`text-xs font-semibold uppercase tracking-wide ${mutedText}`}>{t('Iqamah')}</span>
            <span />
          </div>
          {(['Fajr', 'Dhuhr', 'Jumuah', 'Asr', 'Maghrib', 'Isha'] as const).map((key) => (
            <div key={key} className={`grid grid-cols-[1fr_1fr_auto] sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center rounded-lg px-3 py-2 border ${rowBg}`}>
              <span className='col-span-3 sm:col-span-1 text-xs font-semibold text-[#11999e]'>{prayerLabel(key === 'Jumuah' ? "Jumu'ah" : key)}</span>
              <input
                type='time'
                aria-label={t('{prayer} manual adhan', { prayer: prayerLabel(key === 'Jumuah' ? "Jumu'ah" : key) })}
                value={draft.manualTimes?.[key]?.adhan ?? ''}
                onChange={(e) => updateManualTime(key, 'adhan', e.target.value)}
                className={inlineInput}
              />
              <input
                type='time'
                aria-label={t('{prayer} manual iqamah', { prayer: prayerLabel(key === 'Jumuah' ? "Jumu'ah" : key) })}
                value={draft.manualTimes?.[key]?.iqamah ?? ''}
                onChange={(e) => updateManualTime(key, 'iqamah', e.target.value)}
                className={inlineInput}
              />
              <button
                type='button'
                onClick={() => setDraft((prev) => {
                  const next = { ...prev.manualTimes }
                  delete next[key]
                  return { ...prev, manualTimes: next }
                })}
                disabled={!draft.manualTimes?.[key]?.adhan && !draft.manualTimes?.[key]?.iqamah}
                title={t('Reset to calculated')}
                className={`p-1 rounded transition-colors disabled:opacity-25 ${d ? 'text-[#7ba8ac] hover:text-[#f0ebe0]' : 'text-[#5a8a8e] hover:text-[#1a3035]'}`}
              >
                <IconX size={13} />
              </button>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  )
}
