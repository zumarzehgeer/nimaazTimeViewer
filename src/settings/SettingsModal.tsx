import { useEffect, useRef, useState } from 'react'
import { IconX, IconBuildingMosque, IconClock, IconSpeakerphone, IconBook, IconUser } from '@tabler/icons-react'
import type { EmailVerification } from '../account/useEmailVerification'
import { type ThemeMode } from '../display/theme'
import type { MosqueSettings } from '../types'
import { t } from '../i18n'
import { settingsStyles } from './styles'
import { GeneralTab } from './tabs/GeneralTab'
import { PrayersTab } from './tabs/PrayersTab'
import { NoticesTab } from './tabs/NoticesTab'
import { HadithTab } from './tabs/HadithTab'
import { AccountTab } from './tabs/AccountTab'
import { mergeEdits, same } from './mergeEdits'
import { iqamahWarnings } from './problems'
import { Entries, type Entry } from './entries'
import { MAX_ANNOUNCEMENTS } from '../types'
import { useLocationChoice } from './useLocationChoice'

interface SettingsModalProps {
  settings: MosqueSettings
  onSave: (settings: MosqueSettings) => void
  onClose: () => void
  /** Opens the setup steps again on this device. */
  onRunSetup: () => void
  onSignOut?: () => void
  onDeleteAccount?: (password: string) => Promise<void>
  verification?: EmailVerification | null
  /** Shows the backup tools for this account. */
  accountUid?: string | null
  isDark?: boolean
  /** This screen's theme; applied at once, not saved to the account. */
  themeMode?: ThemeMode
  onThemeModeChange?: (mode: ThemeMode) => void
}

interface SaveRequest { thenSetup?: boolean; answered?: { unadded?: boolean; iqamah?: string[] } }
type Question =
  | { kind: 'discard' }
  | { kind: 'name' }
  | { kind: 'unadded'; names: string[]; request: SaveRequest }
  | { kind: 'iqamah'; warnings: string[]; request: SaveRequest }

type SettingsTab = 'general' | 'prayers' | 'announcements' | 'hadith' | 'account'

export function SettingsModal({ settings, onSave, onClose, onRunSetup, onSignOut, onDeleteAccount, isDark = false, themeMode, onThemeModeChange, verification, accountUid }: SettingsModalProps) {
  const d = isDark
  const [draft, setDraft] = useState<MosqueSettings>({ ...settings })
  /** What the form started from, to tell its edits from changes made elsewhere since. */
  const [base, setBase] = useState(settings)
  const edited = () => mergeEdits(base, draft, settings)
  const restore = (restored: MosqueSettings) => { setBase(settings); setDraft(restored) }
  const [announcementInput, setAnnouncementInput] = useState('')
  const locationChoice = useLocationChoice(setDraft)
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')

  const styles = settingsStyles(d)
  const { modalBg, sidebarBg, footerBg, mutedText, bodyText } = styles
  const tab = { draft, setDraft, styles }

  /** What stands in the way of closing or saving, shown above the buttons. */
  const [question, setQuestion] = useState<Question | null>(null)
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const store = {
    read: (name: string) => entries[name],
    write: (name: string, entry: Entry) => setEntries((prev) => ({ ...prev, [name]: entry })),
  }
  const unadded = Object.values(entries).flatMap((entry) => (entry.unadded ? [entry.unadded] : []))
  const dirty = !same(base, draft) || announcementInput.trim() !== '' || unadded.length > 0
  const close = () => {
    if (dirty) setQuestion({ kind: 'discard' })
    else onClose()
  }
  /**
   * Saves and closes, unless something needs an answer first: an emptied name, an entry typed but
   * not added, or a typed iqamah that looks wrong. `answered` holds what has been confirmed.
   */
  const save = ({ thenSetup = false, answered = {} }: SaveRequest = {}) => {
    if (draft.mosqueName !== base.mosqueName && !draft.mosqueName.trim()) {
      setActiveTab('general')
      setQuestion({ kind: 'name' })
      return
    }
    if (unadded.length && !answered.unadded) {
      setQuestion({ kind: 'unadded', names: unadded, request: { thenSetup, answered: { ...answered, unadded: true } } })
      return
    }
    const next = edited()
    // An announcement still in its box is plainly meant to be shown.
    const typed = announcementInput.trim()
    if (typed && next.announcements.length < MAX_ANNOUNCEMENTS) next.announcements = [...next.announcements, typed]
    const warnings = dirty ? iqamahWarnings(next) : []
    if (warnings.length && !same(answered.iqamah, warnings)) {
      setQuestion({ kind: 'iqamah', warnings, request: { thenSetup, answered: { ...answered, iqamah: warnings } } })
      return
    }
    onSave(next)
    if (thenSetup) onRunSetup()
    onClose()
  }
  const confirming = question?.kind === 'iqamah' || question?.kind === 'unadded' ? question : null
  // A question is about the forms as they were; editing them again withdraws it.
  useEffect(() => { setQuestion(null) }, [draft, entries])

  const windowRef = useRef<HTMLDivElement>(null)
  const escape = useRef(close)
  escape.current = () => (question ? setQuestion(null) : close())
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    windowRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) escape.current() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); opener?.focus() }
  }, [])

  const TABS = [
    { key: 'general'       as SettingsTab, label: t('General'),  Icon: IconBuildingMosque },
    { key: 'prayers'       as SettingsTab, label: t('Prayers'),  Icon: IconClock },
    { key: 'announcements' as SettingsTab, label: t('Notices'),  Icon: IconSpeakerphone },
    { key: 'hadith'        as SettingsTab, label: t('Hadith'),   Icon: IconBook },
    { key: 'account'       as SettingsTab, label: t('Account'),  Icon: IconUser },
  ] as const

  return (
    <Entries.Provider value={store}>
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm sm:p-4 animate-backdrop-enter">
      <div
        ref={windowRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        className={`settings-window outline-none sm:rounded-2xl shadow-2xl w-full max-w-[680px] h-full sm:h-auto sm:max-h-[92vh] flex flex-col sm:border animate-modal-enter overflow-hidden transition-colors ${modalBg} ${bodyText}`}
      >

        {/* Header — always teal gradient, white strokes pattern */}
        <div className="relative overflow-hidden sm:rounded-t-2xl bg-gradient-to-r from-[#11999e] to-[#0d7a7f] px-5 py-4 flex-shrink-0">
          <div className="absolute inset-0 islamic-pattern-dark pointer-events-none" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <IconBuildingMosque size={18} className="text-white" strokeWidth={1.75} />
              </div>
              <div>
                <h2 id="settings-title" className="text-base font-bold text-white leading-tight">{t('Settings')}</h2>
                <p className="text-[11px] text-white/60 font-medium">{draft.mosqueName || t('Mosque')}</p>
              </div>
            </div>
            <button
              onClick={close}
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

            {activeTab === 'general' && (
              <GeneralTab {...tab} locationChoice={locationChoice} onRunSetup={() => save({ thenSetup: true })} themeMode={themeMode} onThemeModeChange={onThemeModeChange} />
            )}
            {activeTab === 'prayers' && <PrayersTab {...tab} />}
            {activeTab === 'announcements' && (
              <NoticesTab {...tab} announcementInput={announcementInput} setAnnouncementInput={setAnnouncementInput} accountUid={accountUid} />
            )}
            {activeTab === 'hadith' && <HadithTab {...tab} />}
            {activeTab === 'account' && (
              <AccountTab settings={settings} onRestore={restore} styles={styles} accountUid={accountUid} verification={verification} onSignOut={onSignOut} onDeleteAccount={onDeleteAccount} />
            )}

          </div>
        </div>

        {question && (
          <div role="alert" className="flex-shrink-0 max-h-40 overflow-y-auto border-t border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm">
            {question.kind === 'discard' && (
              <div className="flex flex-wrap items-center gap-2">
                <p className="me-auto">{t('Discard the changes you have not saved?')}</p>
                <button type="button" onClick={() => setQuestion(null)} className="rounded-lg border border-[#11999e]/40 px-3 py-1.5 text-xs font-semibold text-[#11999e]">{t('Keep editing')}</button>
                <button type="button" onClick={onClose} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">{t('Discard changes')}</button>
              </div>
            )}
            {question.kind === 'name' && <p>{t('Please enter your mosque name.')}</p>}
            {question.kind === 'unadded' && (
              <p>{t('Typed but not added: {entries}. Press its add button, or choose Save without it.', { entries: question.names.join(', ') })}</p>
            )}
            {question.kind === 'iqamah' && (
              <>
                {question.warnings.map((warning) => <p key={warning}>{warning}</p>)}
                <p className="mt-1 font-semibold">{t('Correct it, or choose Save anyway.')}</p>
              </>
            )}
          </div>
        )}

        {/* Footer */}
        <div className={`flex-shrink-0 px-4 py-3.5 border-t sm:rounded-b-2xl flex gap-2.5 transition-colors ${footerBg}`}>
          <button
            onClick={close}
            className={`flex-1 px-4 py-2.5 border rounded-xl text-sm font-medium transition-colors ${
              d ? 'border-[#11999e]/15 text-[#7ba8ac] hover:text-[#f0ebe0] hover:bg-[#1a3538]/50' : 'border-[#3c3c3c]/15 text-[#3c3c3c]/60 hover:text-[#3c3c3c] hover:bg-white/50'
            }`}
          >
            {t('Cancel')}
          </button>
          <button
            onClick={() => save(confirming?.request)}
            disabled={locationChoice.lookup === 'finding'}
            className="flex-1 px-4 py-2.5 bg-[#11999e] hover:bg-[#0d7a7f] disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            {question?.kind === 'iqamah' ? t('Save anyway') : question?.kind === 'unadded' ? t('Save without it') : t('Save Settings')}
          </button>
        </div>

      </div>
    </div>
    </Entries.Provider>
  )
}
