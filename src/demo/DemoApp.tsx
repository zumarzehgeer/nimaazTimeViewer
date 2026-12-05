import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MosqueDisplay } from '../display/MosqueDisplay'
import { SupportButton } from '../shared/SupportButton'
import { getCountdown } from '../prayer-times/countdown'
import { Feedback } from '../shared/Feedback'
import { DEMO_URL, HOME_URL } from '../shared/links'
import { buildPrayerList, filterCongregational, listedOn } from '../prayer-times/prayers'
import type { MosqueSettings } from '../types'
import { createDemoSettings, demoHijri, demoSchedule, scenarios } from './fixtures'
import { ramadanDisplay } from '../announcements/ramadan'
import { RamadanPanel } from '../announcements/RamadanPanel'
import { EidBanner } from '../announcements/EidBanner'
import { activeEidAnnouncements } from '../announcements/eid'
import { prayerAlert } from '../display/alerts'
import { PrayerAlertScreen } from '../display/PrayerAlertScreen'
import { isRtl } from '../i18n'
import { applyTheme } from '../display/theme'
import './demo.css'

function SampleSettings({ settings, onSave, onClose }: {
  settings: MosqueSettings; onSave: (value: MosqueSettings) => void; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null)
  const [name, setName] = useState(settings.mosqueName)
  const [offset, setOffset] = useState(settings.iqamahOffsets.Dhuhr)
  useEffect(() => {
    const element = dialog.current!
    const previous = opener.current
    element.showModal()
    return () => { element.close(); previous?.focus() }
  }, [])
  return <dialog ref={dialog} dir="ltr" className="demo-settings" aria-labelledby="demo-settings-title" onCancel={(event) => { event.preventDefault(); onClose() }}>
    <form onSubmit={(event) => {
      event.preventDefault()
      onSave({ ...settings, mosqueName: name.trim() || 'Demo Mosque', iqamahOffsets: { ...settings.iqamahOffsets, Dhuhr: offset } })
    }}>
      <h2 id="demo-settings-title">Demo display settings</h2>
      <p>Changes last only while this demo is open.</p>
      <label>Display name<input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
      <label>Dhuhr iqamah offset (minutes)<input className="field" type="number" min="0" max="60" step="1" required value={offset}
        onChange={(e) => setOffset(Number(e.target.value))} /></label>
      <div className="demo-settings-actions">
        <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-sm btn-primary">Apply to demo</button>
      </div>
    </form>
  </dialog>
}

export default function DemoApp() {
  const [scenario, setScenario] = useState<keyof typeof scenarios>('weekday')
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
  const allPrayers = buildPrayerList(demoSchedule, settings)
  const prayers = filterCongregational(allPrayers, now.getDay() === 5)
  const next = getCountdown(prayers, now, now, filterCongregational(allPrayers, tomorrow.getDay() === 5), tomorrow)
  const isRamadan = scenario === 'ramadan'
  const ramadan = ramadanDisplay({
    settings: settings.ramadan, now, date: now, tomorrow, hijri: demoHijri(isRamadan, 12), tomorrowHijri: demoHijri(isRamadan, 13),
    prayers: allPrayers, tomorrowPrayers: allPrayers,
  })
  const eids = activeEidAnnouncements(settings.eidAnnouncements, now)
  // Only the adhan sample turns the full-screen messages on, so other samples stay explorable.
  const alert = prayerAlert(prayers, now, { ...settings.alerts, enabled: scenario === 'adhan' })
  return <div className="guest-demo">
    <header className="demo-controls" dir="ltr">
      <div><h1>Guest demo</h1><p>Synthetic prayer times. Explore a sample display without an account.</p></div>
      <div className="demo-actions">
        <label>Sample day<select className="field-sm" value={scenario} onChange={(e) => setScenario(e.target.value as keyof typeof scenarios)}>
          {Object.entries(scenarios).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
        </select></label>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setSettings(createDemoSettings()); setIsDark(true); setScenario('weekday'); setResetVersion((value) => value + 1) }}>Reset demo</button>
        <a className="link" href={`${DEMO_URL}?lang=${isRtl ? 'en' : 'ur'}`}>{isRtl ? 'English' : 'اردو (draft)'}</a>
        <a className="link" href={HOME_URL}>Account sign-in</a>
        <Feedback label="Feedback" className="link" />
        <SupportButton className="link" />
      </div>
    </header>
    <MosqueDisplay now={now} prayers={listedOn(allPrayers, now.getDay() === 5)} nextPrayer={next.nextPrayer} countdown={next.countdown}
      infoContent={<section dir="ltr" tabIndex={0} className="demo-info" aria-labelledby="demo-info-title">
        <h2 id="demo-info-title">Explore the daily display</h2>
        <p>Choose Friday to see Jumu'ah, or After Isha for tomorrow's countdown. Open Settings to change the sample display name or iqamah offset.</p>
        <dl><div><dt>Adhan</dt><dd>The scheduled call to prayer. The countdown follows this time.</dd></div>
          <div><dt>Iqamah</dt><dd>The congregation time, set by an offset or a manual override.</dd></div></dl>
        <p className="demo-info-note">This sample uses an example clock and schedule. Changes reset when you reload.</p>
      </section>}
      highlights={<>{ramadan && <RamadanPanel ramadan={ramadan} now={now} />}<EidBanner announcements={eids} now={now} /></>}
      isTomorrow={next.isTomorrow} hijri={demoHijri(isRamadan, 12)} nextHoliday={null} hadith={null} hadithLoading={false}
      hadithTransitioning={false} settings={settings} method={demoSchedule.method}
      onOpenSettings={() => setShowSettings(true)} isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
    {!showSettings && <PrayerAlertScreen alert={alert} />}
    {showSettings && <SampleSettings settings={settings} onClose={() => setShowSettings(false)}
      onSave={(value) => { setSettings(value); setShowSettings(false) }} />}
  </div>
}
