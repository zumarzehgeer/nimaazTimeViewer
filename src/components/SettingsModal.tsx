import { useState, useEffect } from 'react'
import {
  IconLoader2, IconX, IconEye, IconEyeOff,
  IconBuildingMosque, IconClock, IconSpeakerphone, IconBook, IconUser
} from '@tabler/icons-react'
import { LocationPicker } from './LocationPicker'
import { DeleteAccount } from './DeleteAccount'
import { SettingsBackup } from './SettingsBackup'
import type { EmailVerification } from '../hooks/useEmailVerification'
import { SupportButton } from './SupportButton'
import { FEEDBACK_URL, MANAGERS_ENABLED, PRIVACY_URL, TERMS_URL } from '../lib/links'
import { automaticMethod, CALCULATION_METHODS, deviceTimeZone, hijriWithOffset } from '../lib/calculate'
import { CalculationCompare } from './CalculationCompare'
import { TimeZoneSetting } from './TimeZoneSetting'
import { IqamahSchedule } from './IqamahSchedule'
import { EidSchedule } from './EidSchedule'
import { ExtraJumuah } from './ExtraJumuah'
import { AlertSettingsFields } from './AlertSettingsFields'
import { NoticeSchedule } from './NoticeSchedule'
import { PictureManager } from './PictureManager'
import { ScreenStatus } from './ScreenStatus'
import { ManagersSettings } from './ManagersSettings'
import { MAX_SEHRI_MARGIN_MINUTES, MAX_TARAWEEH_AFTER_ISHA_MINUTES } from '../lib/ramadan'
import { wallClock } from '../lib/time'
import { THEME_MODE_LABELS, type ThemeMode } from '../lib/theme'
import { fetchHadith } from '../services/hadith'
import type { AsrMethod, MosqueSettings, HadithCollection, DisplayHadith, SchoolPreset } from '../types'
import { ADJUSTABLE_PRAYERS, COLLECTION_LABELS, COLLECTION_COUNTS, MAX_ADJUSTMENT_MINUTES, MAX_HIJRI_OFFSET_DAYS } from '../types'
import { applySchool, ASR_METHOD_LABELS, calculationInputs, SCHOOL_PRESETS, setAdjustment, setAsrMethod, setManualTime } from '../lib/settings'
import { language, LANGUAGE_LABELS, prayerLabel, setLanguage, t, type Language } from '../i18n'
import { tRich } from '../i18n/rich'

// Module-level — safe to reference from module-level components
const sectionLabelCls = 'text-xs font-bold text-[#11999e] uppercase tracking-widest block'

function SectionCard({ title, children, action, isDark }: { title: string; children: React.ReactNode; action?: React.ReactNode; isDark: boolean }) {
  return (
    <div className={`rounded-xl border shadow-sm p-4 transition-colors ${isDark ? 'bg-[#1a3538]/40 border-[#11999e]/15' : 'bg-white/60 border-[#11999e]/10'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 rounded-full bg-[#11999e]" />
          <span className={sectionLabelCls}>{title}</span>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-[1.375rem] rounded-full transition-colors duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 focus:ring-offset-1 ${checked ? 'bg-[#11999e]' : 'bg-[#3c3c3c]/20'}`}
    >
      <span className={`absolute top-[3px] left-[3px] w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${checked ? 'translate-x-[18px]' : 'translate-x-0'}`} />
    </button>
  )
}

interface SettingsModalProps {
  settings: MosqueSettings
  onSave: (settings: MosqueSettings) => void
  onClose: () => void
  onSignOut?: () => void
  onDeleteAccount?: (password: string) => Promise<void>
  verification?: EmailVerification | null
  /** Shows the backup tools for this account. */
  accountUid?: string | null
  /** The signed-in account's own id, which differs from accountUid while managing another mosque. */
  ownUid?: string | null
  onStopManaging?: () => void
  isDark?: boolean
  /** This screen's theme; applied at once, not saved to the account. */
  themeMode?: ThemeMode
  onThemeModeChange?: (mode: ThemeMode) => void
}

type SettingsTab = 'general' | 'prayers' | 'announcements' | 'hadith' | 'account'

export function SettingsModal({ settings, onSave, onClose, onSignOut, onDeleteAccount, isDark = false, themeMode, onThemeModeChange, verification, accountUid, ownUid, onStopManaging }: SettingsModalProps) {
  const d = isDark
  const [draft, setDraft] = useState<MosqueSettings>({ ...settings })
  const [announcementInput, setAnnouncementInput] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [collectionsError, setCollectionsError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')

  const [pinCollection, setPinCollection] = useState<HadithCollection>(
    settings.hadith.pinnedHadith?.collection ?? 'sahih-bukhari'
  )
  const [pinNumber, setPinNumber] = useState<string>(
    settings.hadith.pinnedHadith?.hadithNumber?.toString() ?? ''
  )
  const [pinPreview, setPinPreview] = useState<DisplayHadith | null>(null)
  const [pinLoading, setPinLoading] = useState(false)
  const [pinError, setPinError] = useState<string | null>(null)

  const handleFetchPreview = async () => {
    const n = parseInt(pinNumber)
    const max = COLLECTION_COUNTS[pinCollection]
    if (!n || n < 1 || n > max) { setPinError(t('Enter a number between 1 and {max}', { max })); return }
    if (!draft.hadith.hadithApiKey) { setPinError(t('API key required')); return }
    setPinError(null)
    setPinLoading(true)
    try {
      const result = await fetchHadith(pinCollection, n, draft.hadith.hadithApiKey)
      setPinPreview(result)
    } catch {
      setPinError(t('Failed to fetch — check number and API key'))
    } finally {
      setPinLoading(false)
    }
  }

  const handlePinSave = () => {
    const n = parseInt(pinNumber)
    if (!n || n < 1) return
    setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, pinnedHadith: { collection: pinCollection, hadithNumber: n } } }))
    setPinPreview(null)
  }

  const handlePinClear = () => {
    setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, pinnedHadith: null } }))
    setPinPreview(null)
    setPinError(null)
  }

  useEffect(() => {
  }, [])

  const addAnnouncement = () => {
    const text = announcementInput.trim()
    if (!text) return
    setDraft((prev) => ({ ...prev, announcements: [...prev.announcements, text] }))
    setAnnouncementInput('')
  }

  const removeAnnouncement = (index: number) => {
    setDraft((prev) => ({ ...prev, announcements: prev.announcements.filter((_, i) => i !== index) }))
  }

  const updateIqamah = (key: string, minutes: number) => {
    setDraft((prev) => ({ ...prev, iqamahOffsets: { ...prev.iqamahOffsets, [key]: minutes } }))
  }

  const updateManualTime = (key: string, field: 'adhan' | 'iqamah', value: string) => {
    setDraft((prev) => ({
      ...prev,
      manualTimes: setManualTime(prev.manualTimes, key, field, value),
    }))
  }

  // Theme-aware class helpers
  const modalBg    = d ? 'bg-[#132628] border-[#11999e]/15'          : 'bg-[#FFF8F0] border-[#11999e]/10'
  const sidebarBg  = d ? 'bg-[#0d1e20] border-[#11999e]/15'          : 'bg-[#FFF3E8] border-[#11999e]/10'
  const footerBg   = d ? 'bg-[#0d1e20] border-[#11999e]/15'          : 'bg-[#FFF3E8] border-[#11999e]/10'
  const inputCls   = `w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 focus:border-[#11999e]/50 transition-colors ${
    d ? 'border-[#11999e]/25 bg-[#0d1e20]/80 text-[#f0ebe0] placeholder-[#7ba8ac]'
      : 'border-[#11999e]/20 bg-white/70 text-[#3c3c3c] placeholder-[#3c3c3c]/40'
  }`
  const subLabelCls = `text-xs font-semibold uppercase tracking-wide mb-1.5 block ${d ? 'text-[#7ba8ac]' : 'text-[#3c3c3c]/60'}`
  const mutedText   = d ? 'text-[#7ba8ac]' : 'text-[#3c3c3c]/40'
  const bodyText    = d ? 'text-[#f0ebe0]' : 'text-[#3c3c3c]'
  const rowBg       = d ? 'bg-[#0d1e20] border-[#11999e]/15'          : 'bg-[#FFF8F0] border-[#11999e]/10'
  const inlineInput = `px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#11999e]/30 transition-colors ${
    d ? 'border-[#11999e]/20 bg-[#132628] text-[#f0ebe0]'
      : 'border-[#11999e]/20 bg-white text-[#3c3c3c]'
  }`

  const TABS = [
    { key: 'general'       as SettingsTab, label: t('General'),  Icon: IconBuildingMosque },
    { key: 'prayers'       as SettingsTab, label: t('Prayers'),  Icon: IconClock },
    { key: 'announcements' as SettingsTab, label: t('Notices'),  Icon: IconSpeakerphone },
    { key: 'hadith'        as SettingsTab, label: t('Hadith'),   Icon: IconBook },
    { key: 'account'       as SettingsTab, label: t('Account'),  Icon: IconUser },
  ] as const

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm sm:p-4 animate-backdrop-enter">
      <div className={`settings-window sm:rounded-2xl shadow-2xl w-full max-w-[680px] h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col sm:border animate-modal-enter overflow-hidden transition-colors ${modalBg} ${bodyText}`}>

        {/* Header — always teal gradient, white strokes pattern */}
        <div className="relative overflow-hidden sm:rounded-t-2xl bg-gradient-to-r from-[#11999e] to-[#0d7a7f] px-5 py-4 flex-shrink-0">
          <div className="absolute inset-0 islamic-pattern-dark pointer-events-none" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <IconBuildingMosque size={18} className="text-white" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-base font-bold text-white leading-tight">{t('Settings')}</h2>
                <p className="text-[11px] text-white/60 font-medium">{draft.mosqueName || t('Mosque')}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label={t('Close settings')}
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white/80 hover:text-white transition-colors"
            >
              <IconX size={16} />
            </button>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="flex flex-1 min-h-0 overflow-hidden relative">

          {/* Desktop sidebar */}
          <nav className={`hidden md:flex flex-col w-44 flex-shrink-0 border-r py-3 gap-0.5 px-2 transition-colors ${sidebarBg}`}>
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-all
                  ${activeTab === tab.key
                    ? 'bg-[#11999e] text-white shadow-sm'
                    : d ? 'text-[#7ba8ac] hover:text-[#f0ebe0] hover:bg-[#11999e]/10' : 'text-[#3c3c3c]/60 hover:text-[#3c3c3c] hover:bg-[#11999e]/10'
                  }`}
              >
                <tab.Icon size={16} strokeWidth={activeTab === tab.key ? 2 : 1.75} className="flex-shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
            <div className={`mt-auto px-3 pt-3 border-t ${d ? 'border-[#11999e]/10' : 'border-[#11999e]/10'}`}>
              <p className={`text-[10px] font-medium tracking-wide ${mutedText}`}>Nimaaz Time</p>
            </div>
          </nav>

          {/* Mobile top tab strip */}
          <div className={`md:hidden absolute top-0 left-0 right-0 z-10 border-b transition-colors ${sidebarBg}`}>
            <div className="grid grid-cols-5 px-2 py-1.5 gap-1">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-w-0 min-h-[2.75rem] flex flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold transition-all
                    ${activeTab === tab.key
                      ? 'bg-[#11999e] text-white'
                      : d ? 'text-[#7ba8ac] hover:text-[#f0ebe0]' : 'text-[#3c3c3c]/50 hover:text-[#3c3c3c]'
                    }`}
                >
                  <tab.Icon size={16} aria-hidden="true" />
                  <span className="max-w-full truncate">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 md:pt-4 pt-[4.5rem] min-h-0 flex flex-col gap-4">

            {/* ── General ── */}
            {activeTab === 'general' && (
              <>
                <SectionCard title={t('Mosque Name')} isDark={d}>
                  <input
                    type="text"
                    value={draft.mosqueName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, mosqueName: e.target.value }))}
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
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                  <p className={`mt-1.5 text-xs ${mutedText}`}>
                    {t("A preset only fills in starting values. Set iqamah and Jumu'ah times under Prayers.")}
                  </p>
                </SectionCard>

                <SectionCard title={t('Location')} isDark={d}>
                  <LocationPicker
                    value={draft.location}
                    onChange={(location) => setDraft((prev) => ({ ...prev, location }))}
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
                      const today = hijriWithOffset(new Date(), draft.hijriOffset)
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
                      {draft.location ? t('Automatic (nearest: {name})', { name: automaticMethod(draft.location.lat, draft.location.lng).name }) : t('Automatic')}
                    </option>
                    {CALCULATION_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>

                  <fieldset className="mt-4">
                    <legend className={subLabelCls}>{t('Where times come from')}</legend>
                    {([
                      ['online', t('Online (AlAdhan)'), t('Downloaded a month at a time and kept for offline use.')],
                      ['device', t('Calculated on this screen (new)'), t('Works offline for any date. Matches AlAdhan to within a minute.')],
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
                  <button type="button" onClick={() => { onSave({ ...draft, setupDone: false }); onClose() }} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10">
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
            )}

            {/* ── Prayers ── */}
            {activeTab === 'prayers' && (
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
                          <input
                            type='number'
                            min={-MAX_ADJUSTMENT_MINUTES}
                            max={MAX_ADJUSTMENT_MINUTES}
                            step={1}
                            aria-label={t('{prayer} adjustment (minutes)', { prayer: prayerLabel(key) })}
                            value={draft.adjustments[key] ?? 0}
                            onChange={(e) => setDraft((prev) => setAdjustment(prev, key, Number(e.target.value)))}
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

                <SectionCard title={t('Iqamah Offsets')} isDark={d}>
                  <p className={`text-xs mb-3 -mt-1 ${mutedText}`}>{t('Minutes after Adhan for each prayer')}</p>
                  <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-2">
                    {(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).map((key) => (
                      <label key={key} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 border ${rowBg}`}>
                        <span className="text-xs font-semibold text-[#11999e] w-14 flex-shrink-0">{prayerLabel(key)}</span>
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={draft.iqamahOffsets[key]}
                          onChange={(e) => updateIqamah(key, parseInt(e.target.value) || 0)}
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
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={draft.iqamahOffsets.Jumuah}
                        onChange={(e) => updateIqamah('Jumuah', parseInt(e.target.value) || 0)}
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

                <SectionCard title={t('Full-Screen Prayer Messages')} isDark={d}>
                  <AlertSettingsFields
                    alerts={draft.alerts}
                    onChange={(alerts) => setDraft((prev) => ({ ...prev, alerts }))}
                    inlineInput={inlineInput}
                    mutedText={mutedText}
                  />
                </SectionCard>

                <SectionCard title={t('Scheduled Iqamah Changes')} isDark={d}>
                  <IqamahSchedule
                    changes={draft.iqamahChanges}
                    onChange={(iqamahChanges) => setDraft((prev) => ({ ...prev, iqamahChanges }))}
                    today={wallClock(new Date(), draft.timeZone ?? deviceTimeZone())}
                    inputCls={inputCls}
                    inlineInput={inlineInput}
                    rowBg={rowBg}
                    mutedText={mutedText}
                    subLabelCls={subLabelCls}
                  />
                </SectionCard>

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
            )}

            {/* ── Announcements ── */}
            {activeTab === 'announcements' && (
              <>
              <SectionCard title={t('Announcements')} isDark={d}>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={announcementInput}
                    onChange={(e) => setAnnouncementInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addAnnouncement()}
                    placeholder={t('Add announcement text...')}
                    className={inputCls}
                  />
                  <button onClick={addAnnouncement} className="px-4 py-2 bg-[#11999e] text-white text-sm font-medium rounded-lg hover:bg-[#0d7a7f] transition-colors flex-shrink-0">
                    {t('Add')}
                  </button>
                </div>
                {draft.announcements.length === 0 ? (
                  <p className={`text-xs text-center py-4 italic ${mutedText}`}>{t('No announcements yet')}</p>
                ) : (
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                    {draft.announcements.map((a, i) => (
                      <li key={i} className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg border ${rowBg} ${bodyText}`}>
                        <IconSpeakerphone size={13} className="text-[#11999e] flex-shrink-0" />
                        <span className="flex-1 truncate">{a}</span>
                        <button onClick={() => removeAnnouncement(i)} className={`hover:text-red-400 transition-colors flex-shrink-0 ${mutedText}`}>
                          <IconX size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
              <SectionCard title={t('Scheduled and Janazah Notices')} isDark={d}>
                <NoticeSchedule
                  notices={draft.scheduledNotices}
                  onChange={(scheduledNotices) => setDraft((prev) => ({ ...prev, scheduledNotices }))}
                  now={wallClock(new Date(), draft.timeZone ?? deviceTimeZone())}
                  inputCls={inputCls}
                  rowBg={rowBg}
                  mutedText={mutedText}
                  subLabelCls={subLabelCls}
                />
              </SectionCard>
              {accountUid && (
                <SectionCard title={t('Pictures')} isDark={d}>
                  <PictureManager uid={accountUid} inputCls={inputCls} rowBg={rowBg} mutedText={mutedText} subLabelCls={subLabelCls} />
                </SectionCard>
              )}
              <SectionCard title={t('Eid Prayer')} isDark={d}>
                <EidSchedule
                  announcements={draft.eidAnnouncements}
                  onChange={(eidAnnouncements) => setDraft((prev) => ({ ...prev, eidAnnouncements }))}
                  today={wallClock(new Date(), draft.timeZone ?? deviceTimeZone())}
                  inputCls={inputCls}
                  rowBg={rowBg}
                  mutedText={mutedText}
                  subLabelCls={subLabelCls}
                />
              </SectionCard>
              </>
            )}

            {/* ── Hadith ── */}
            {activeTab === 'hadith' && (
              <>
                {/* Enable toggle */}
                <div className={`rounded-xl border shadow-sm p-4 flex items-center justify-between transition-colors ${d ? 'bg-[#1a3538]/40 border-[#11999e]/15' : 'bg-white/60 border-[#11999e]/10'}`}>
                  <div>
                    <span className="text-xs font-bold text-[#11999e] uppercase tracking-widest block mb-0.5">{t('Daily Hadith')}</span>
                    <p className={`text-xs ${mutedText}`}>{t('Show a rotating hadith on the display')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${mutedText}`}>{draft.hadith.enabled ? t('On') : t('Off')}</span>
                    <Toggle checked={draft.hadith.enabled} onChange={(v) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, enabled: v } }))} />
                  </div>
                </div>

                {draft.hadith.enabled && (
                  <>
                    <SectionCard title={t('Display Options')} isDark={d}>
                      <div className="flex items-center justify-between py-1">
                        <div>
                          <span className={`text-sm font-medium ${bodyText}`}>{t('Show Arabic Text')}</span>
                          <p className={`text-xs mt-0.5 ${mutedText}`}>{t('Display original Arabic alongside translation')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${mutedText}`}>{draft.hadith.showArabic ? t('On') : t('Off')}</span>
                          <Toggle checked={draft.hadith.showArabic} onChange={(v) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, showArabic: v } }))} />
                        </div>
                      </div>
                    </SectionCard>

                    <SectionCard title={t('API Configuration')} isDark={d}>
                      <div className="space-y-4">
                        <div>
                          <span className={subLabelCls}>{t('API Key')}</span>
                          <div className="relative">
                            <input
                              type={showApiKey ? 'text' : 'password'}
                              value={draft.hadith.hadithApiKey}
                              onChange={(e) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, hadithApiKey: e.target.value } }))}
                              placeholder={t('Paste your hadithapi.com key...')}
                              className={`${inputCls} pr-10`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowApiKey((v) => !v)}
                              className={`absolute right-3 top-1/2 -translate-y-1/2 hover:text-[#11999e] transition-colors ${mutedText}`}
                            >
                              {showApiKey ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                            </button>
                          </div>
                          <p className={`mt-1.5 text-xs ${mutedText}`}>
                            {tRich('Free key at {site}', { site: <a href="https://hadithapi.com" target="_blank" rel="noreferrer" className="text-[#11999e] hover:underline font-medium">
                              hadithapi.com ↗
                            </a> })}
                          </p>
                        </div>
                        <div>
                          <span className={subLabelCls}>{t('Rotation Interval')}</span>
                          <select
                            value={draft.hadith.rotationIntervalMinutes}
                            onChange={(e) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, rotationIntervalMinutes: parseInt(e.target.value) } }))}
                            className={`${inputCls} cursor-pointer`}
                          >
                            <option value={15}>{t('Every 15 minutes')}</option>
                            <option value={30}>{t('Every 30 minutes')}</option>
                            <option value={45}>{t('Every 45 minutes')}</option>
                            <option value={60}>{t('Every hour')}</option>
                          </select>
                        </div>
                      </div>
                    </SectionCard>

                    <SectionCard title={t('Pin Specific Hadith')} isDark={d} action={
                      draft.hadith.pinnedHadith ? (
                        <button onClick={handlePinClear} className="text-xs text-red-400 hover:text-red-500 font-medium transition-colors">{t('Clear pin')}</button>
                      ) : undefined
                    }>
                      {draft.hadith.pinnedHadith && (
                        <div className="mb-3 flex items-center gap-2 bg-[#11999e]/8 rounded-lg px-3 py-2 border border-[#11999e]/15">
                          <IconBook size={13} className="text-[#11999e]" />
                          <p className="text-xs text-[#11999e] font-medium">
                            {t('Pinned: {collection} #{number}', { collection: COLLECTION_LABELS[draft.hadith.pinnedHadith.collection], number: draft.hadith.pinnedHadith.hadithNumber })}
                          </p>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 mb-2">
                        <select
                          value={pinCollection}
                          onChange={(e) => { setPinCollection(e.target.value as HadithCollection); setPinPreview(null); setPinError(null) }}
                          className={`flex-1 px-2 py-1.5 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#11999e]/30 cursor-pointer transition-colors ${d ? 'border-[#11999e]/20 bg-[#0d1e20] text-[#f0ebe0]' : 'border-[#11999e]/20 bg-white/70 text-[#3c3c3c]'}`}
                        >
                          {(Object.entries(COLLECTION_LABELS) as [HadithCollection, string][]).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={COLLECTION_COUNTS[pinCollection]}
                          value={pinNumber}
                          onChange={(e) => { setPinNumber(e.target.value); setPinPreview(null); setPinError(null) }}
                          placeholder={`1–${COLLECTION_COUNTS[pinCollection]}`}
                          className={`w-24 px-2 py-1.5 border rounded-lg text-xs text-center focus:outline-none focus:ring-2 focus:ring-[#11999e]/30 transition-colors ${d ? 'border-[#11999e]/20 bg-[#0d1e20] text-[#f0ebe0]' : 'border-[#11999e]/20 bg-white/70 text-[#3c3c3c]'}`}
                        />
                        <button
                          onClick={handleFetchPreview}
                          disabled={pinLoading}
                          className="px-3 py-1.5 bg-[#11999e]/8 border border-[#11999e]/20 hover:bg-[#11999e]/15 text-[#11999e] text-xs rounded-lg disabled:opacity-50 whitespace-nowrap flex items-center gap-1.5 font-medium transition-colors"
                        >
                          {pinLoading ? <IconLoader2 size={13} className="animate-spin" /> : null}
                          {t('Preview')}
                        </button>
                      </div>
                      {pinError && <p className="text-xs text-red-400 mb-2">{pinError}</p>}
                      {pinPreview && (
                        <div className={`rounded-xl p-3 mb-2 border border-[#11999e]/15 transition-colors ${d ? 'bg-[#0d1e20]' : 'bg-[#FFF8F0]'}`}>
                          <p className="text-xs text-[#11999e] font-semibold mb-1">{pinPreview.source} #{pinPreview.number}</p>
                          <p className={`text-xs line-clamp-3 leading-relaxed ${d ? 'text-[#f0ebe0]/70' : 'text-[#3c3c3c]/70'}`}>{pinPreview.english}</p>
                          <button onClick={handlePinSave} className="mt-2.5 px-3 py-1.5 bg-[#11999e] text-white text-xs rounded-lg hover:bg-[#0d7a7f] font-medium transition-colors">
                            {t('Pin this hadith')}
                          </button>
                        </div>
                      )}
                      <p className={`text-xs leading-relaxed ${d ? 'text-[#7ba8ac]/70' : 'text-[#3c3c3c]/35'}`}>{t('When pinned, rotation pauses and this hadith always shows.')}</p>
                    </SectionCard>

                    <SectionCard title={t('Enabled Collections')} isDark={d}>
                      <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-1.5">
                        {(Object.entries(COLLECTION_LABELS) as [HadithCollection, string][]).map(([key, label]) => {
                          const isChecked = draft.hadith.enabledCollections.includes(key)
                          return (
                            <label
                              key={key}
                              className={`flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border transition-all ${
                                isChecked
                                  ? d ? 'border-[#11999e]/40 bg-[#11999e]/15 text-[#11999e]' : 'border-[#11999e]/30 bg-[#11999e]/8 text-[#11999e]'
                                  : d ? 'border-[#11999e]/10 bg-[#0d1e20]/50 text-[#7ba8ac] hover:border-[#11999e]/20' : 'border-[#3c3c3c]/10 bg-white/50 text-[#3c3c3c]/50 hover:border-[#11999e]/15'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...draft.hadith.enabledCollections, key]
                                    : draft.hadith.enabledCollections.filter((c) => c !== key)
                                  if (next.length === 0) { setCollectionsError(t('At least one collection must be enabled')); return }
                                  setCollectionsError(null)
                                  setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, enabledCollections: next } }))
                                }}
                                className="w-3.5 h-3.5 rounded accent-[#11999e] flex-shrink-0"
                              />
                              <span className="truncate text-xs font-medium">{label}</span>
                            </label>
                          )
                        })}
                      </div>
                      {collectionsError && <p className="mt-2 text-xs text-red-400">{collectionsError}</p>}
                    </SectionCard>
                  </>
                )}
              </>
            )}

            {/* ── Account ── */}
            {activeTab === 'account' && (
              <>
              {onStopManaging && (
                <SectionCard title={t('Managers')} isDark={d}>
                  <p className={`mb-3 text-xs ${mutedText}`}>{t('You are managing {mosque} for someone else. Your own account is separate.', { mosque: settings.mosqueName })}</p>
                  <button type="button" onClick={onStopManaging} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10">{t('Stop managing')}</button>
                </SectionCard>
              )}
              {MANAGERS_ENABLED && !onStopManaging && ownUid && (
                <SectionCard title={t('Managers')} isDark={d}>
                  <ManagersSettings uid={ownUid} inputCls={inputCls} rowBg={rowBg} mutedText={mutedText} />
                </SectionCard>
              )}
              {accountUid && (
                <SectionCard title={t('Mosque Screens')} isDark={d}>
                  <ScreenStatus uid={accountUid} inputCls={inputCls} rowBg={rowBg} mutedText={mutedText} />
                </SectionCard>
              )}
              {accountUid && (
                <SectionCard title={t('Backup')} isDark={d}>
                  <SettingsBackup uid={accountUid} settings={settings} onRestore={setDraft} mutedText={mutedText} rowBg={rowBg} />
                </SectionCard>
              )}
              <SectionCard title={t('Account')} isDark={d}>
                <p className={`text-xs mb-4 -mt-1 ${mutedText}`}>{t('Manage your mosque account')}</p>
                {verification && (
                  <div className="mb-4 text-xs">
                    <p className="break-all">{verification.email}: <strong>{verification.verified ? t('verified') : t('not verified')}</strong></p>
                    {!verification.verified && (
                      <>
                        <div className="mt-2 flex gap-4">
                          <button type="button" disabled={verification.busy} onClick={() => { void verification.send() }} className="font-semibold underline underline-offset-2">{t('Send verification link')}</button>
                          <button type="button" disabled={verification.busy} onClick={() => { void verification.check() }} className="font-semibold underline underline-offset-2">{t('Check again')}</button>
                        </div>
                        {verification.message && <p role="status" className={`mt-2 ${mutedText}`}>{verification.message}</p>}
                      </>
                    )}
                  </div>
                )}
                {onSignOut ? (
                  <button onClick={onSignOut} className="w-full py-2.5 rounded-xl text-sm font-semibold text-red-500 border border-red-200/60 bg-red-50/60 hover:bg-red-100/60 hover:border-red-300/60 transition-colors">
                    {t('Sign Out')}
                  </button>
                ) : (
                  <p className={`text-xs text-center py-4 italic ${mutedText}`}>{t('Not signed in')}</p>
                )}
                {onDeleteAccount && <DeleteAccount onDelete={onDeleteAccount} inputCls={inputCls} mutedText={mutedText} />}
                <p className={`text-xs text-center mt-3 ${mutedText}`}>
                  <a href={PRIVACY_URL} target="_blank" rel="noopener" className="underline underline-offset-2">{t('Privacy notice')}</a>
                  {' · '}
                  <a href={TERMS_URL} target="_blank" rel="noopener" className="underline underline-offset-2">{t('Terms of use')}</a>
                  {' · '}
                  <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{t('Send feedback')}</a>
                </p>
                <p className="text-xs text-center mt-2">
                  <SupportButton className="font-semibold text-[#11999e] underline underline-offset-2" />
                </p>
              </SectionCard>
              </>
            )}

          </div>
        </div>

        {/* Footer */}
        <div className={`flex-shrink-0 px-4 py-3.5 border-t sm:rounded-b-2xl flex gap-2.5 transition-colors ${footerBg}`}>
          <button
            onClick={onClose}
            className={`flex-1 px-4 py-2.5 border rounded-xl text-sm font-medium transition-colors ${
              d ? 'border-[#11999e]/15 text-[#7ba8ac] hover:text-[#f0ebe0] hover:bg-[#1a3538]/50' : 'border-[#3c3c3c]/15 text-[#3c3c3c]/60 hover:text-[#3c3c3c] hover:bg-white/50'
            }`}
          >
            {t('Cancel')}
          </button>
          <button
            onClick={() => { onSave(draft); onClose() }}
            className="flex-1 px-4 py-2.5 bg-[#11999e] hover:bg-[#0d7a7f] text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            {t('Save Settings')}
          </button>
        </div>

      </div>
    </div>
  )
}
