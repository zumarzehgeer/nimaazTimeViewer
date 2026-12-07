import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MosqueDisplay } from '../display/MosqueDisplay'
import { SupportButton } from '../shared/SupportButton'
import { getCountdown } from '../prayer-times/countdown'
import { Feedback } from '../shared/Feedback'
import { DEMO_URL, HOME_URL, PRIVACY_URL } from '../shared/links'
import { buildPrayerList, filterCongregational, listedOn } from '../prayer-times/prayers'
import type { MosqueSettings } from '../types'
import { createDemoSettings, demoHadith, demoHijri, demoSchedule, scenarios, type Scenario, type ScenarioName } from './fixtures'
import { ramadanDisplay } from '../announcements/ramadan'
import { RamadanPanel } from '../announcements/RamadanPanel'
import { EidBanner } from '../announcements/EidBanner'
import { activeEidAnnouncements } from '../announcements/eid'
import { prayerAlert } from '../display/alerts'
import { PrayerAlertScreen } from '../display/PrayerAlertScreen'
import { isRtl, t } from '../i18n'
import { applyTheme } from '../display/theme'
import './demo.css'

function SampleSettings({ settings, onSave, onClose }: {
  settings: MosqueSettings; onSave: (value: MosqueSettings) => void; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null)
  // Closed by a click on the backdrop, but not by a drag between the backdrop and the form, such as selecting text.
  const pressedOutside = useRef(false)
  const releasedOutside = useRef(false)
  const [name, setName] = useState(settings.mosqueName)
  // Kept as typed, so clearing the field to write a new number does not put a 0 in it.
  const [offset, setOffset] = useState(String(settings.iqamahOffsets.Dhuhr))
  useEffect(() => {
    const element = dialog.current!
    const previous = opener.current
    element.showModal()
    return () => { element.close(); previous?.focus() }
  }, [])
  // The form fills the dialog, so a click on the dialog itself is a click on the backdrop around it.
  return <dialog ref={dialog} className="demo-settings" aria-labelledby="demo-settings-title"
    onCancel={(event) => { event.preventDefault(); onClose() }} onPointerDown={(event) => { pressedOutside.current = event.target === event.currentTarget }}
    onPointerUp={(event) => { releasedOutside.current = event.target === event.currentTarget }}
    onClick={(event) => { if (pressedOutside.current && releasedOutside.current && event.target === event.currentTarget) onClose() }}>
    <form onSubmit={(event) => {
      event.preventDefault()
      onSave({ ...settings, mosqueName: name.trim() || t('Demo Mosque'), iqamahOffsets: { ...settings.iqamahOffsets, Dhuhr: Number(offset) } })
    }}>
      <h2 id="demo-settings-title">{t('Demo display settings')}</h2>
      <p>{t('Changes last only while this demo is open.')}</p>
      <label>{t('Display name')}<input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
      <label>{t('Dhuhr iqamah offset (minutes)')}<input className="field" type="number" min="0" max="60" step="1" required value={offset}
        onChange={(e) => setOffset(e.target.value)} /></label>
      <div className="demo-settings-actions">
        <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>{t('Cancel')}</button>
        <button type="submit" className="btn btn-sm btn-primary">{t('Apply to demo')}</button>
      </div>
    </form>
  </dialog>
}

export default function DemoApp() {
  const [scenarioName, setScenarioName] = useState<ScenarioName>('weekday')
  const scenario: Scenario = scenarios[scenarioName]
  const [now, setNow] = useState(() => new Date(scenarios.weekday.at))
  const [settings, setSettings] = useState(createDemoSettings)
  const [isDark, setIsDark] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  useLayoutEffect(() => applyTheme(isDark), [isDark])
  const [resetVersion, setResetVersion] = useState(0)
  useEffect(() => {
    const started = Date.now(), initial = scenario.at.getTime()
    setNow(new Date(initial))
    const interval = setInterval(() => setNow(new Date(initial + Date.now() - started)), 1000)
    return () => clearInterval(interval)
  }, [scenario, resetVersion])
  // The adhan sample's message starts below the part of the header in view, so another day can be chosen.
  const page = useRef<HTMLDivElement>(null)
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    const update = () => page.current!.style.setProperty('--demo-header-bottom', `${Math.max(0, header.current!.getBoundingClientRect().bottom)}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(header.current!)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { observer.disconnect(); window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const isFriday = now.getDay() === 5
  const allPrayers = buildPrayerList(demoSchedule, settings)
  const prayers = filterCongregational(allPrayers, isFriday)
  const next = getCountdown(prayers, now, now, filterCongregational(allPrayers, tomorrow.getDay() === 5), tomorrow)
  const hijri = demoHijri(scenario, now)
  const ramadan = ramadanDisplay({
    settings: settings.ramadan, now, date: now, tomorrow, hijri, tomorrowHijri: demoHijri(scenario, tomorrow),
    prayers: allPrayers, tomorrowPrayers: allPrayers,
  })
  const eids = activeEidAnnouncements(settings.eidAnnouncements, now)
  const alert = prayerAlert(prayers, now, { ...settings.alerts, enabled: !!scenario.alerts })
  return <div ref={page} className="guest-demo">
    <header ref={header} className="demo-controls" data-not-covered>
      <div><h1>{t('Guest demo')}</h1>
        <p>{t('Sample prayer times on a sample clock, without an account; changes reset when you reload. Settings and the other screen buttons sit beside the mosque name: on a computer, point at the name to show them.')}</p></div>
      <div className="demo-actions">
        <label>{t('Sample day')}<select className="field-sm" value={scenarioName} onChange={(e) => setScenarioName(e.target.value as ScenarioName)}>
          {Object.entries(scenarios).map(([key, value]) => <option key={key} value={key}>{t(value.label)}</option>)}
        </select></label>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setSettings(createDemoSettings()); setIsDark(true); setScenarioName('weekday'); setResetVersion((value) => value + 1) }}>{t('Reset demo')}</button>
        <a className="link" href={`${DEMO_URL}?lang=${isRtl ? 'en' : 'ur'}`}>{isRtl ? 'English' : 'اردو (draft)'}</a>
        <a className="link" href={HOME_URL}>{t('Account sign-in')}</a>
        <a className="link" href={PRIVACY_URL}>{t('Privacy')}</a>
        <Feedback label={t('Feedback')} className="link" />
        <SupportButton className="link" />
      </div>
    </header>
    {/* A new sample day starts afresh, so a squeeze needed by one day's panels does not stay for the next. */}
    <MosqueDisplay key={scenarioName} now={now} prayers={listedOn(allPrayers, isFriday)} nextPrayer={next.nextPrayer} countdown={next.countdown}
      highlights={<>{ramadan && <RamadanPanel ramadan={ramadan} now={now} />}<EidBanner announcements={eids} now={now} /></>}
      isTomorrow={next.isTomorrow} hijri={hijri} nextHoliday={null} hadith={demoHadith} hadithLoading={false}
      hadithTransitioning={false} settings={settings} method={t(demoSchedule.method)} awakeOnlyInFullScreen
      onOpenSettings={() => setShowSettings(true)} isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
    <PrayerAlertScreen alert={alert} suppressed={showSettings} />
    {showSettings && <SampleSettings settings={settings} onClose={() => setShowSettings(false)}
      onSave={(value) => { setSettings(value); setShowSettings(false) }} />}
  </div>
}
