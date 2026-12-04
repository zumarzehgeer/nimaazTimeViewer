import { LocationPicker } from '../LocationPicker'
import { automaticMethod, CALCULATION_METHODS, deviceTimeZone, hijriWithOffset } from '../../prayer-times/calculate'
import { CalculationCompare } from '../CalculationCompare'
import { TimeZoneSetting } from '../TimeZoneSetting'
import { THEME_MODE_LABELS, type ThemeMode } from '../../display/theme'
import type { AsrMethod, SchoolPreset } from '../../types'
import { MAX_HIJRI_OFFSET_DAYS } from '../../types'
import { applySchool, ASR_METHOD_LABELS, calculationInputs, SCHOOL_PRESETS, setAsrMethod } from '../settings'
import { language, LANGUAGE_LABELS, setLanguage, t, type Language } from '../../i18n'
import { SectionCard } from '../ui'
import type { DraftProps } from './types'
import { wallClock } from '../../prayer-times/time'
import { chooseLocation } from '../chooseLocation'

interface GeneralTabProps extends DraftProps {
  /** Starts the setup steps again, saving the changes made so far. */
  onRunSetup: () => void
  themeMode?: ThemeMode
  onThemeModeChange?: (mode: ThemeMode) => void
}

/** The mosque, its practice and location, and choices for this screen. */
export function GeneralTab({ draft, setDraft, styles, onRunSetup, themeMode, onThemeModeChange }: GeneralTabProps) {
  const { d, inputCls, subLabelCls, mutedText } = styles
  return (
    <>
      <SectionCard title={t('Mosque Name')} isDark={d}>
        <input
          type="text"
          value={draft.mosqueName}
          onChange={(e) => setDraft((prev) => ({ ...prev, mosqueName: e.target.value }))}
          maxLength={200}
          placeholder={t('e.g. Masjid Al-Nur')}
          className={inputCls}
        />
      </SectionCard>

      <SectionCard title={t('School of Practice')} isDark={d}>
        {draft.school === null && (
          <p className="mb-3 text-xs rounded-lg px-3 py-2 border border-amber-400/40 bg-amber-400/10 text-amber-600">
            {t("Choose your mosque's school. Until you do, Asr uses the Standard calculation.")}
          </p>
        )}
        <label htmlFor="settings-school" className={subLabelCls}>{t('Preset')}</label>
        <select
          id="settings-school"
          value={draft.school ?? ''}
          onChange={(e) => setDraft((prev) => applySchool(prev, e.target.value as SchoolPreset))}
          className={`${inputCls} cursor-pointer`}
        >
          {draft.school === null && <option value="" disabled>{t('Not chosen')}</option>}
          {(Object.entries(SCHOOL_PRESETS) as [SchoolPreset, { label: string }][]).map(([key, preset]) => (
            <option key={key} value={key}>{t(preset.label)}</option>
          ))}
        </select>
        <label htmlFor="settings-asr" className={`${subLabelCls} mt-3`}>{t('Asr calculation')}</label>
        <select
          id="settings-asr"
          value={draft.asrMethod}
          onChange={(e) => setDraft((prev) => setAsrMethod(prev, e.target.value as AsrMethod))}
          className={`${inputCls} cursor-pointer`}
        >
          {(Object.entries(ASR_METHOD_LABELS) as [AsrMethod, string][]).map(([key, label]) => (
            <option key={key} value={key}>{t(label)}</option>
          ))}
        </select>
        <p className={`mt-1.5 text-xs ${mutedText}`}>
          {t("A preset only fills in starting values. Set iqamah and Jumu'ah times under Prayers.")}
        </p>
      </SectionCard>

      <SectionCard title={t('Location')} isDark={d}>
        <LocationPicker
          value={draft.location}
          onChange={(location) => { void chooseLocation(location, setDraft) }}
          tone={d ? 'dark' : 'light'}
        />
        <div className="mt-4">
          <TimeZoneSetting
            value={draft.timeZone}
            location={draft.location}
            onChange={(timeZone) => setDraft((prev) => ({ ...prev, timeZone }))}
            inputCls={inputCls}
            subLabelCls={subLabelCls}
            mutedText={mutedText}
          />
        </div>
      </SectionCard>

      <SectionCard title={t('Hijri Date')} isDark={d}>
        <label htmlFor="settings-hijri-offset" className={subLabelCls}>{t('Adjust the date')}</label>
        <select
          id="settings-hijri-offset"
          value={draft.hijriOffset}
          onChange={(e) => setDraft((prev) => ({ ...prev, hijriOffset: Number(e.target.value) }))}
          className={`${inputCls} cursor-pointer`}
        >
          {Array.from({ length: MAX_HIJRI_OFFSET_DAYS * 2 + 1 }, (_, i) => i - MAX_HIJRI_OFFSET_DAYS).map((days) => (
            <option key={days} value={days}>
              {days === 0 ? t('No adjustment (Umm al-Qura)') : t(Math.abs(days) === 1 ? '{sign}1 day' : '{sign}{count} days', { sign: days > 0 ? '+' : '−', count: Math.abs(days) })}
            </option>
          ))}
        </select>
        <p className={`mt-1.5 text-xs ${mutedText}`}>
          {(() => {
            const today = hijriWithOffset(wallClock(new Date(), draft.timeZone ?? deviceTimeZone()), draft.hijriOffset)
            return today ? `${t('Today will show as {date}.', { date: t('{day} {month} {year} AH', { day: today.day, month: t(today.month.en), year: today.year }) })} ` : ''
          })()}
          {t('Choose −1 if your area sights the new moon a day after Saudi Arabia.')}
        </p>
      </SectionCard>

      <SectionCard title={t('Calculation Method')} isDark={d}>
        <label htmlFor="settings-method" className="sr-only">{t('Calculation method')}</label>
        <select
          id="settings-method"
          value={draft.methodId ?? ''}
          onChange={(e) => setDraft((prev) => ({ ...prev, methodId: e.target.value === '' ? null : parseInt(e.target.value) }))}
          className={`${inputCls} cursor-pointer`}
        >
          <option value="">
            {draft.location ? t('Automatic (nearest: {name})', { name: automaticMethod(draft.location.lat, draft.location.lng, draft.timeZone ?? deviceTimeZone()).name }) : t('Automatic')}
          </option>
          {CALCULATION_METHODS.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>

        <fieldset className="mt-4">
          <legend className={subLabelCls}>{t('Where times come from')}</legend>
          {([
            ['online', t('Online (AlAdhan)'), t('Downloaded a month at a time and kept for offline use.')],
            ['device', t('Calculated on this screen'), t('Works offline for any date. Usually within a minute of AlAdhan.')],
          ] as const).map(([value, label, hint]) => (
            <label key={value} className="flex items-start gap-2 py-1 cursor-pointer">
              <input
                type="radio"
                name="calculation-source"
                value={value}
                checked={draft.calculationSource === value}
                onChange={() => setDraft((prev) => ({ ...prev, calculationSource: value }))}
                className="mt-0.5 accent-[#11999e]"
              />
              <span className="text-sm">
                {label}
                <span className={`block text-xs ${mutedText}`}>{hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <CalculationCompare inputs={calculationInputs(draft)} timeZone={draft.timeZone} mutedText={mutedText} />
      </SectionCard>

      <SectionCard title={t('Language on This Screen')} isDark={d}>
        <label className="flex flex-col">
          <span className={`text-xs -mt-1 mb-2 ${mutedText}`}>{t('Changing the language reloads the screen, so save other changes first. Urdu is a draft still being checked.')}</span>
          <select
            aria-label={t('Language on this screen')}
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className={`${inputCls} cursor-pointer`}
          >
            {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => <option key={code} value={code}>{LANGUAGE_LABELS[code]}</option>)}
          </select>
        </label>
      </SectionCard>

      <SectionCard title={t('Setup')} isDark={d}>
        <p className={`text-xs -mt-1 mb-2 ${mutedText}`}>{t('Goes through the mosque, the times and the screen again, one step at a time. Changes made here are saved first.')}</p>
        <button type="button" onClick={onRunSetup} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10">
          {t('Run setup again')}
        </button>
      </SectionCard>

      {themeMode && onThemeModeChange && (
        <SectionCard title={t('Theme on This Screen')} isDark={d}>
          <label className="flex flex-col">
            <span className={`text-xs -mt-1 mb-2 ${mutedText}`}>{t('Applies now, on this screen only. The sun and moon button switches to always light or always dark.')}</span>
            <select
              value={themeMode}
              onChange={(e) => onThemeModeChange(e.target.value as ThemeMode)}
              className={`${inputCls} cursor-pointer`}
              aria-label={t('Theme on this screen')}
            >
              {(Object.keys(THEME_MODE_LABELS) as ThemeMode[]).map((mode) => <option key={mode} value={mode}>{t(THEME_MODE_LABELS[mode])}</option>)}
            </select>
          </label>
        </SectionCard>
      )}

    </>
  )
}
