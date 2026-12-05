import { useEffect, useRef, useState } from 'react'
import { ADJUSTABLE_PRAYERS, MAX_ADJUSTMENT_MINUTES } from '../types'
import type { IqamahOffsets, MosqueSettings, SchoolPreset } from '../types'
import { applySchool, calculationInputs, MAX_IQAMAH_OFFSET_MINUTES, setAdjustment } from './settings'
import { MethodOptions, SchoolOptions } from './options'
import { calculateDay, deviceTimeZone } from '../prayer-times/calculate'
import { buildPrayerList } from '../prayer-times/prayers'
import { wallClock } from '../prayer-times/time'
import { THEME_MODE_LABELS, type ThemeMode } from '../display/theme'
import { prayerLabel, t } from '../i18n'
import { LocationPicker } from './LocationPicker'
import { TimeZoneSetting } from './TimeZoneSetting'
import { ExtraJumuah } from './ExtraJumuah'
import { twelveHour } from '../shared/format'
import { ScreenStatus } from '../screens/ScreenStatus'
import { mergeEdits } from './mergeEdits'
import { useLocationChoice } from './useLocationChoice'
import { NumberInput } from './NumberInput'
import { iqamahWarnings } from './problems'

const STEPS = ['Your mosque', "Check today's times", 'Iqamah and Jumu\'ah', 'This screen'] as const
const IQAMAH_PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const

interface SetupWizardProps {
  accountUid: string | null
  settings: MosqueSettings
  /** Keeps what has been entered, so a reload does not lose it. */
  onSave: (settings: MosqueSettings) => void
  isDark: boolean
  /** Run again from Settings: only this device shows it, so the account stays set up. */
  again?: boolean
  onDone?: () => void
  themeMode: ThemeMode
  onThemeModeChange: (mode: ThemeMode) => void
}

/** The first run of a new account: the few things a display needs to be right, one step at a time. */
export function SetupWizard({ accountUid, settings, onSave, isDark: d, themeMode, onThemeModeChange, again = false, onDone }: SetupWizardProps) {
  const [draft, setDraft] = useState(settings)
  const [start] = useState(settings)
  /** The form as it was last saved, so that a value changed back since then is saved too. */
  const [kept, setKept] = useState(settings)
  // Everything entered since setup opened is saved at each step, whatever the account's copy says
  // at that moment; only values left alone follow changes made on another device.
  const keep = (entered: MosqueSettings) => {
    onSave(mergeEdits(kept, entered, mergeEdits(start, entered, settings)))
    setKept(entered)
  }
  const [step, setStep] = useState(0)
  const locationChoice = useLocationChoice(setDraft)
  const finding = locationChoice.lookup === 'finding'
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [step])

  const surface = d ? 'bg-[#132628] border-[#11999e]/15 text-[#f0ebe0]' : 'bg-[#FFF8F0] border-[#11999e]/10 text-[#3c3c3c]'
  const rowBg = d ? 'bg-[#0d1e20] border-[#11999e]/15' : 'bg-white/70 border-[#11999e]/10'
  const mutedText = d ? 'text-[#7ba8ac]' : 'text-[#3c3c3c]/60'
  const field = `border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 ${d ? 'border-[#11999e]/25 bg-[#0d1e20] text-[#f0ebe0]' : 'border-[#11999e]/20 bg-white text-[#3c3c3c]'}`
  const inputCls = `w-full px-3 py-2 ${field}`
  const inlineInput = `px-2 py-1 ${field}`
  const subLabelCls = `text-xs font-semibold uppercase tracking-wide mb-1.5 block ${mutedText}`
  const secondary = `rounded-xl border px-4 py-2.5 text-sm font-medium ${d ? 'border-[#11999e]/25 text-[#7ba8ac]' : 'border-[#3c3c3c]/15 text-[#3c3c3c]/70'}`

  // Worked out on this device, so the preview needs no connection and follows every change at once.
  const timeZone = draft.timeZone ?? deviceTimeZone()
  const today = wallClock(new Date(), timeZone)
  const inputs = calculationInputs(draft)
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const prayers = inputs ? buildPrayerList(calculateDay(date, inputs, timeZone), draft, date) : []
  const find = (key: string) => prayers.find((p) => p.key === key)
  const shown = (time: string | null | undefined) => (time ? twelveHour(time.split(' ')[0]) : '—')

  const setOffset = (key: keyof IqamahOffsets, minutes: number) =>
    setDraft((prev) => ({ ...prev, iqamahOffsets: { ...prev.iqamahOffsets, [key]: Math.max(0, Math.min(MAX_IQAMAH_OFFSET_MINUTES, minutes || 0)) } }))

  const finish = () => {
    keep({ ...draft, mosqueName: draft.mosqueName.trim() || settings.mosqueName, setupDone: true })
    onDone?.()
  }
  const named = draft.mosqueName.trim() !== ''
  const next = () => {
    keep({ ...draft, setupDone: again })
    setStep(step + 1)
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="setup-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
      <div className={`settings-window flex h-full w-full max-w-[560px] flex-col overflow-hidden shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl sm:border ${surface}`}>
        <div className="flex-shrink-0 bg-gradient-to-r from-[#11999e] to-[#0d7a7f] px-5 py-4 text-white">
          <p className="text-xs font-semibold text-white/70">{t('Setup · step {number} of {total}', { number: step + 1, total: STEPS.length })}</p>
          <h2 id="setup-title" ref={heading} tabIndex={-1} className="text-lg font-bold outline-none">{t(STEPS[step])}</h2>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
          {step === 0 && (
            <>
              <label className="flex flex-col">
                <span className={subLabelCls}>{t('Mosque Name')}</span>
                <input maxLength={200} value={draft.mosqueName} onChange={(e) => setDraft((prev) => ({ ...prev, mosqueName: e.target.value }))} className={inputCls} />
              </label>
              <label className="flex flex-col">
                <span className={subLabelCls}>{t('School of practice')}</span>
                <select value={draft.school ?? ''} onChange={(e) => setDraft((prev) => applySchool(prev, e.target.value as SchoolPreset))} className={inputCls}>
                  {draft.school === null && <option value="" disabled>{t('Not chosen')}</option>}
                  <SchoolOptions />
                </select>
              </label>
              <div>
                <span className={subLabelCls}>{t('Location')}</span>
                <LocationPicker value={draft.location} onChange={locationChoice.choose} tone={d ? 'dark' : 'light'} />
              </div>
              <TimeZoneSetting lookup={locationChoice.lookup} value={draft.timeZone} location={draft.location} onChange={(value) => { locationChoice.cancel(); setDraft((prev) => ({ ...prev, timeZone: value })) }} inputCls={inputCls} subLabelCls={subLabelCls} mutedText={mutedText} />
            </>
          )}

          {step === 1 && (
            <>
              <p className={`text-sm ${mutedText}`}>{t("Compare these with your mosque's printed timetable. If a prayer is a minute or two off, change its minutes here.")}</p>
              <label className="flex flex-col">
                <span className={subLabelCls}>{t('Calculation method')}</span>
                <select value={draft.methodId ?? ''} onChange={(e) => setDraft((prev) => ({ ...prev, methodId: e.target.value === '' ? null : Number(e.target.value) }))} className={inputCls}>
                  <MethodOptions location={draft.location} timeZone={timeZone} />
                </select>
              </label>
              <ul className="flex flex-col gap-2" aria-label={t("Today's times")}>
                {ADJUSTABLE_PRAYERS.map((key) => (
                  <li key={key} className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${rowBg}`}>
                    <span className="flex-1 text-sm font-semibold text-[#11999e]">{prayerLabel(key)}</span>
                    <span className="text-sm font-bold tabular-nums">{shown(find(key)?.time)}</span>
                    <NumberInput min={-MAX_ADJUSTMENT_MINUTES} max={MAX_ADJUSTMENT_MINUTES} aria-label={t('{prayer} adjustment (minutes)', { prayer: prayerLabel(key) })} value={draft.adjustments[key] ?? 0} onValue={(minutes) => setDraft((prev) => setAdjustment(prev, key, minutes))} className={`${inlineInput} w-16 text-right`} />
                    <span className={`text-xs ${mutedText}`}>{t('min')}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {step === 2 && (
            <>
              <p className={`text-sm ${mutedText}`}>{t('How many minutes after each adhan does the congregation start?')}</p>
              <ul className="flex flex-col gap-2">
                {IQAMAH_PRAYERS.map((key) => (
                  <li key={key} className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${rowBg}`}>
                    <span className="flex-1 text-sm font-semibold text-[#11999e]">{prayerLabel(key)}</span>
                    <span className="text-sm font-bold tabular-nums">{shown(find(key)?.iqamahTime)}</span>
                    <NumberInput min={0} max={MAX_IQAMAH_OFFSET_MINUTES} aria-label={t('{prayer} iqamah minutes', { prayer: prayerLabel(key) })} value={draft.iqamahOffsets[key]} onValue={(minutes) => setOffset(key, minutes)} className={`${inlineInput} w-16 text-right`} />
                    <span className={`text-xs ${mutedText}`}>{t('min')}</span>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col">
                  <span className={subLabelCls}>{t("Jumu'ah adhan")}</span>
                  <input type="time" value={draft.jumuahAdhan} onChange={(e) => setDraft((prev) => ({ ...prev, jumuahAdhan: e.target.value }))} className={inputCls} />
                </label>
                <label className="flex flex-col">
                  <span className={subLabelCls}>{t("Jumu'ah iqamah (minutes)")}</span>
                  <NumberInput min={0} max={MAX_IQAMAH_OFFSET_MINUTES} value={draft.iqamahOffsets.Jumuah} onValue={(minutes) => setOffset('Jumuah', minutes)} className={inputCls} />
                </label>
              </div>
              <ExtraJumuah jamaats={draft.extraJumuah} onChange={(extraJumuah) => setDraft((prev) => ({ ...prev, extraJumuah }))} inlineInput={inlineInput} rowBg={rowBg} mutedText={mutedText} />
              {iqamahWarnings(draft).map((warning) => <p key={warning} role="alert" className="text-xs text-amber-600">{warning}</p>)}
            </>
          )}

          {step === 3 && (
            <>
              <label className="flex flex-col">
                <span className={subLabelCls}>{t('Theme on this screen')}</span>
                <select value={themeMode} onChange={(e) => onThemeModeChange(e.target.value as ThemeMode)} className={inputCls}>
                  {(Object.keys(THEME_MODE_LABELS) as ThemeMode[]).map((mode) => <option key={mode} value={mode}>{t(THEME_MODE_LABELS[mode])}</option>)}
                </select>
              </label>
              {accountUid && <ScreenStatus uid={accountUid} inputCls={inputCls} rowBg={rowBg} mutedText={mutedText} />}
              <ul className={`list-disc space-y-2 ps-5 text-sm ${mutedText}`}>
                <li>{t('On the mosque screen, press the full screen button beside the sun and moon button.')}</li>
                <li>{t("Turn off the device's sleep and screen saver, and keep its date and time automatic.")}</li>
                <li>{t('Announcements, Eid, Ramadan and more are in Settings, behind the gear button.')}</li>
              </ul>
            </>
          )}
        </div>

        <div className={`flex flex-shrink-0 flex-wrap items-center gap-2 border-t px-4 py-3 ${d ? 'border-[#11999e]/15' : 'border-[#11999e]/10'}`}>
          <button type="button" onClick={finish} className={`me-auto text-sm underline underline-offset-2 ${mutedText}`}>{t('Skip setup')}</button>
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className={secondary}>{t('Back')}</button>}
          {step < STEPS.length - 1
            ? <button type="button" onClick={next} disabled={!draft.location || !named || finding} className="rounded-xl bg-[#11999e] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{t('Continue')}</button>
            : <button type="button" onClick={finish} disabled={finding} className="rounded-xl bg-[#11999e] px-5 py-2.5 text-sm font-semibold text-white">{t('Finish setup')}</button>}
        </div>
      </div>
    </div>
  )
}
