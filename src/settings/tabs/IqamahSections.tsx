import { ExtraJumuah } from '../ExtraJumuah'
import { prayerLabel, t } from '../../i18n'
import { SectionCard } from '../ui'
import type { DraftProps } from './types'
import { MAX_IQAMAH_OFFSET_MINUTES } from '../settings'
import { NumberInput } from '../NumberInput'
import { changesInEffect } from '../../prayer-times/prayers'
import { wallClock } from '../../prayer-times/time'
import { deviceTimeZone } from '../../prayer-times/calculate'

/** Iqamah after each adhan, and the Friday congregations. */
export function IqamahSections({ draft, setDraft, styles }: DraftProps) {
  const { d, mutedText, rowBg, inlineInput } = styles
  const updateIqamah = (key: string, minutes: number) => {
    const within = Math.max(0, Math.min(MAX_IQAMAH_OFFSET_MINUTES, minutes))
    setDraft((prev) => ({ ...prev, iqamahOffsets: { ...prev.iqamahOffsets, [key]: within } }))
  }

  const today = wallClock(new Date(), draft.timeZone ?? deviceTimeZone())
  const replaced = Object.keys(changesInEffect(draft.iqamahChanges, today)).map((key) => prayerLabel(key === 'Jumuah' ? "Jumu'ah" : key))

  return (
    <>
      <SectionCard title={t('Iqamah Offsets')} isDark={d}>
        <p className={`text-xs mb-3 -mt-1 ${mutedText}`}>{t('Minutes after Adhan for each prayer')}</p>
        {replaced.length > 0 && (
          <p className="mb-3 text-xs rounded-lg px-3 py-2 border border-amber-400/40 bg-amber-400/10 text-amber-600">
            {t('A scheduled iqamah change is in effect for {prayers}. It replaces the usual iqamah until you remove it below.', { prayers: replaced.join(', ') })}
          </p>
        )}
        <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-2">
          {(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).map((key) => (
            <label key={key} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 border ${rowBg}`}>
              <span className="text-xs font-semibold text-[#11999e] w-14 flex-shrink-0">{prayerLabel(key)}</span>
              <NumberInput
                min={0}
                max={MAX_IQAMAH_OFFSET_MINUTES}
                value={draft.iqamahOffsets[key]}
                onValue={(minutes) => updateIqamah(key, minutes)}
                className={`w-14 text-center ${inlineInput}`}
              />
              <span className={`text-xs ${mutedText}`}>{t('min')}</span>
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={t("Jumu'ah")} isDark={d}>
        <div className="flex flex-col gap-2.5">
          <label className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2.5 border ${rowBg}`}>
            <span className="text-xs font-semibold text-[#11999e] w-24 flex-shrink-0">{t('Adhan Time')}</span>
            <input
              type="time"
              value={draft.jumuahAdhan}
              onChange={(e) => setDraft((prev) => ({ ...prev, jumuahAdhan: e.target.value }))}
              className={inlineInput}
            />
            {!draft.jumuahAdhan && <span className={`text-xs italic ${mutedText}`}>{t('defaults to Dhuhr')}</span>}
          </label>
          <label className={`flex items-center gap-3 rounded-lg px-3 py-2.5 border ${rowBg}`}>
            <span className="text-xs font-semibold text-[#11999e] w-24 flex-shrink-0">{t('Iqamah After')}</span>
            <NumberInput
              min={0}
              max={MAX_IQAMAH_OFFSET_MINUTES}
              value={draft.iqamahOffsets.Jumuah}
              onValue={(minutes) => updateIqamah('Jumuah', minutes)}
              className={`w-16 text-center ${inlineInput}`}
            />
            <span className={`text-xs ${mutedText}`}>{t('min')}</span>
          </label>
          <ExtraJumuah
            jamaats={draft.extraJumuah}
            onChange={(extraJumuah) => setDraft((prev) => ({ ...prev, extraJumuah }))}
            inlineInput={inlineInput}
            rowBg={rowBg}
            mutedText={mutedText}
          />
        </div>
      </SectionCard>
    </>
  )
}
