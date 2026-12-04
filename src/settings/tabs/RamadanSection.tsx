import { MAX_SEHRI_MARGIN_MINUTES, MAX_TARAWEEH_AFTER_ISHA_MINUTES } from '../../announcements/ramadan'
import { t } from '../../i18n'
import { SectionCard } from '../ui'
import type { DraftProps } from './types'

/** When Ramadan times show, and sehri and taraweeh. */
export function RamadanSection({ draft, setDraft, styles }: DraftProps) {
  const { d, inputCls, subLabelCls, mutedText, inlineInput } = styles
  return (
    <>
      <SectionCard title={t('Ramadan')} isDark={d}>
        <p className={`text-xs -mt-1 mb-3 ${mutedText}`}>
          {t('During Ramadan the display shows sehri end, iftar (Maghrib) and taraweeh, with a countdown. It follows the Hijri date, including your offset.')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col col-span-2">
            <span className={subLabelCls}>{t('Show Ramadan times')}</span>
            <select
              value={draft.ramadan.mode}
              onChange={(e) => setDraft((prev) => ({ ...prev, ramadan: { ...prev.ramadan, mode: e.target.value as typeof prev.ramadan.mode } }))}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="auto">{t('Automatically during Ramadan')}</option>
              <option value="on">{t('Always (to check how it looks)')}</option>
              <option value="off">{t('Never')}</option>
            </select>
          </label>
          <label className="flex flex-col">
            <span className={subLabelCls}>{t('Sehri ends before Fajr')}</span>
            <span className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                max={MAX_SEHRI_MARGIN_MINUTES}
                aria-label={t('Minutes sehri ends before Fajr')}
                value={draft.ramadan.sehriMarginMinutes}
                onChange={(e) => setDraft((prev) => ({ ...prev, ramadan: { ...prev.ramadan, sehriMarginMinutes: Math.max(0, Math.min(MAX_SEHRI_MARGIN_MINUTES, parseInt(e.target.value) || 0)) } }))}
                className={`${inlineInput} w-16 py-2`}
              />
              <span className={`text-xs ${mutedText}`}>{t('min')}</span>
            </span>
          </label>
          <label className="flex flex-col">
            <span className={subLabelCls}>{t('Taraweeh')}</span>
            <select
              value={draft.ramadan.taraweehTime !== undefined ? 'time' : draft.ramadan.taraweehAfterIsha !== undefined ? 'after' : 'none'}
              onChange={(e) => setDraft((prev) => {
                const { taraweehTime: _t, taraweehAfterIsha: _a, ...rest } = prev.ramadan
                void _t; void _a
                const choice = e.target.value
                return { ...prev, ramadan: choice === 'time' ? { ...rest, taraweehTime: '20:30' } : choice === 'after' ? { ...rest, taraweehAfterIsha: 15 } : rest }
              })}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="none">{t('Not shown')}</option>
              <option value="time">{t('At a fixed time')}</option>
              <option value="after">{t('After the Isha iqamah')}</option>
            </select>
          </label>
          {draft.ramadan.taraweehTime !== undefined && (
            <label className="flex flex-col col-span-2">
              <span className={subLabelCls}>{t('Taraweeh time')}</span>
              <input
                type="time"
                value={draft.ramadan.taraweehTime}
                onChange={(e) => e.target.value && setDraft((prev) => ({ ...prev, ramadan: { ...prev.ramadan, taraweehTime: e.target.value } }))}
                className={inputCls}
              />
            </label>
          )}
          {draft.ramadan.taraweehAfterIsha !== undefined && (
            <label className="flex flex-col col-span-2">
              <span className={subLabelCls}>{t('Minutes after the Isha iqamah')}</span>
              <input
                type="number"
                min={0}
                max={MAX_TARAWEEH_AFTER_ISHA_MINUTES}
                value={draft.ramadan.taraweehAfterIsha}
                onChange={(e) => setDraft((prev) => ({ ...prev, ramadan: { ...prev.ramadan, taraweehAfterIsha: Math.max(0, Math.min(MAX_TARAWEEH_AFTER_ISHA_MINUTES, parseInt(e.target.value) || 0)) } }))}
                className={`${inlineInput} w-20 py-2`}
              />
            </label>
          )}
        </div>
      </SectionCard>
    </>
  )
}
