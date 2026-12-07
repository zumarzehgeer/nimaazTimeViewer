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
  // Closed by a click on the backdrop, but not by one that began inside, such as selecting text.
  const pressedOutside = useRef(false)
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
    onClick={(event) => { if (pressedOutside.current && event.target === event.currentTarget) onClose() }}>
    <form onSubmit={(event) => {
      event.preventDefault()
      onSave({ ...settings, mosqueName: name.trim() || 'Demo Mosque', iqamahOffsets: { ...settings.iqamahOffsets, Dhuhr: Number(offset) } })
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
  const [scenario, setScenario] = useState<ScenarioName>('weekday')
  const [now, setNow] = useState(() => new Date(scenarios.weekday.at))
  const [settings, setSettings] = useState(createDemoSettings)
  const [isDark, setIsDark] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  useLayoutEffect(() => applyTheme(isDark), [isDark])
  const [resetVersion, setResetVersion] = useState(0)
  useEffect(() => {
    const started = Date.now(), initial = scenarios[scenario].at.getTime()
    setNow(new Date(initial))
    const interval = setInterval(() => setNow(new Date(initial + Date.now() - started)), 1000)
    return () => clearInterval(interval)
  }, [scenario, resetVersion])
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
  const sample: Scenario = scenarios[scenario]
  const alert = prayerAlert(prayers, now, { ...settings.alerts, enabled: !!sample.alerts })
  return <div className="guest-demo">
    <header className="demo-controls">
      <div><h1>{t('Guest demo')}</h1>
        <p>{t('Sample prayer times on a sample clock, without an account. The theme, full screen and Settings buttons sit beside the mosque name. Changes reset when you reload.')}</p></div>
      <div className="demo-actions">
        <label>{t('Sample day')}<select className="field-sm" value={scenario} onChange={(e) => setScenario(e.target.value as ScenarioName)}>
          {Object.entries(scenarios).map(([key, value]) => <option key={key} value={key}>{t(value.label)}</option>)}
        </select></label>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setSettings(createDemoSettings()); setIsDark(true); setScenario('weekday'); setResetVersion((value) => value + 1) }}>{t('Reset demo')}</button>
        <a className="link" href={`${DEMO_URL}?lang=${isRtl ? 'en' : 'ur'}`}>{isRtl ? 'English' : 'اردو (draft)'}</a>
        <a className="link" href={HOME_URL}>{t('Account sign-in')}</a>
        <a className="link" href={PRIVACY_URL}>{t('Privacy')}</a>
        <Feedback label={t('Feedback')} className="link" />
        <SupportButton className="link" />
      </div>
    </header>
    {/* A new sample day starts afresh, so a squeeze needed by one day's panels does not stay for the next. */}
    <MosqueDisplay key={scenario} now={now} prayers={listedOn(allPrayers, isFriday)} nextPrayer={next.nextPrayer} countdown={next.countdown}
      highlights={<>{ramadan && <RamadanPanel ramadan={ramadan} now={now} />}<EidBanner announcements={eids} now={now} /></>}
      isTomorrow={next.isTomorrow} hijri={hijri} nextHoliday={null} hadith={demoHadith} hadithLoading={false}
      hadithTransitioning={false} settings={settings} method={demoSchedule.method} awakeOnlyInFullScreen
      onOpenSettings={() => setShowSettings(true)} isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
    <PrayerAlertScreen alert={alert} />
    {showSettings && <SampleSettings settings={settings} onClose={() => setShowSettings(false)}
      onSave={(value) => { setSettings(value); setShowSettings(false) }} />}
  </div>
}
