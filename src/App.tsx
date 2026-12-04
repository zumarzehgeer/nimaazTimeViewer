import { useState, useEffect, useMemo } from 'react';
import { MosqueDisplay } from './components/MosqueDisplay';
import { SettingsModal } from './components/SettingsModal';
import { SetupWizard } from './components/SetupWizard';
import { PairApproval } from './components/PairApproval';
import { useManagedMosque } from './hooks/useManagedMosque';
import { ManagerInvitePrompt } from './components/ManagerInvitePrompt';
import { TV_PAIRING_ENABLED } from './lib/links';
import { LocationPicker } from './components/LocationPicker';
import { AuthScreen } from './components/AuthScreen';
import { usePrayerTimes } from './hooks/usePrayerTimes';
import { useCountdown } from './hooks/useCountdown';
import { useClock } from './hooks/useClock';
import { useSettings } from './hooks/useSettings';
import { useAuth } from './hooks/useAuth';
import { useEmailVerification } from './hooks/useEmailVerification';
import { AccountNotices } from './components/AccountNotices';
import { VerifyEmailPrompt } from './components/VerifyEmailPrompt';
import { PrivacyNoticePrompt } from './components/PrivacyNoticePrompt';
import { usePrivacyNotice } from './hooks/usePrivacyNotice';
import { rememberSettings } from './lib/backup';
import { usePrayerCache } from './hooks/usePrayerCache';
import { useNextHijriHoliday } from './hooks/useNextHijriHoliday';
import { useHadith } from './hooks/useHadith';
import { getTimeOfDay, BACKGROUNDS } from './hooks/useBackground';
import type { LocationState, MosqueSettings } from './types';
import { buildPrayerList, filterCongregational, upcomingIqamahNotices } from './lib/prayers';
import { ramadanDisplay } from './lib/ramadan';
import { RamadanPanel } from './components/RamadanPanel';
import { EidBanner } from './components/EidBanner';
import { JanazahBanner } from './components/JanazahBanner';
import { activeNotices } from './lib/notices';
import { prayerAlert } from './lib/alerts';
import { usePictures } from './hooks/usePictures';
import { forgetThisScreen, useScreenHeartbeat } from './hooks/useScreenHeartbeat';
import { activePictures, currentPicture } from './lib/pictures';
import { PictureSlide } from './components/PictureSlide';
import { PrayerAlertScreen } from './components/PrayerAlertScreen';
import { activeEidAnnouncements } from './lib/eid';
import { calculationInputs } from './lib/settings';
import { calculateDay, deviceTimeZone, hijriWithOffset } from './lib/calculate';
import { millisecondsUntil, wallClock } from './lib/time';
import { isQuietMoment } from './lib/updates';
import { useUpdateReady } from './hooks/useUpdateReady';
import { isNightTime, LAST_THEME_KEY, readThemeMode, saveThemeMode, type ThemeMode } from './lib/theme';
import { t } from './i18n'

export default function App() {
  const instant = useClock();
  const { user, authLoading, signOut, deleteAccount } = useAuth();
  const [signupPending, setSignupPending] = useState(false);
  const ownUid = signupPending ? null : user?.uid ?? null;
  const verification = useEmailVerification(signupPending ? null : user);
  const privacyNotice = usePrivacyNotice(ownUid);
  // The mosque on screen: this account's own, or one it manages for someone else.
  const managed = useManagedMosque(signupPending ? null : user, verification?.verified ?? false);
  const accountUid = managed.dataUid;
  const pictures = usePictures(accountUid);
  useScreenHeartbeat(accountUid);
  const { settings, status: settingsStatus, setSettings, flush: flushSettings } = useSettings(accountUid);
  const inputs = calculationInputs(settings);
  // Everything below reads the mosque's clock, even on a screen set to another time zone.
  const timeZone = settings.timeZone ?? deviceTimeZone();
  const now = wallClock(instant, timeZone);
  // Countdowns count real time, also across a clock change.
  const until = (target: Date) => millisecondsUntil(target, instant, timeZone);
  const [showSettings, setShowSettings] = useState(false);
  // Theme is a choice for this screen, not the account: automatic, or always light or dark.
  const [themeMode, setThemeMode] = useState<ThemeMode>(readThemeMode);
  const [lastDark] = useState<boolean>(() => {
    try { return localStorage.getItem(LAST_THEME_KEY) !== 'light' } catch { return true }
  });
  useEffect(() => saveThemeMode(themeMode), [themeMode]);
  // Today on the mosque's clock; a new object only when the day changes.
  const dayKey = now.toDateString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const date = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [dayKey]);
  const nextHoliday = useNextHijriHoliday();
  const { hadith, loading: hadithLoading, isTransitioning: hadithTransitioning } = useHadith({
    enabled: settings.hadith.enabled,
    rotationIntervalMinutes: settings.hadith.rotationIntervalMinutes,
    enabledCollections: settings.hadith.enabledCollections,
    apiKey: settings.hadith.hadithApiKey,
    pinnedHadith: settings.hadith.pinnedHadith,
  });

  const tomorrow = useMemo(() => {
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    return d;
  }, [date]);

  // Calculated on this device: no network, any date. Otherwise AlAdhan, cached by month.
  const onDevice = settings.calculationSource === 'device';
  const inputsKey = inputs ? `${inputs.lat}|${inputs.lng}|${inputs.methodId}|${inputs.asrMethod}` : '';
  const deviceDays = useMemo(
    () => (onDevice && inputs ? { today: calculateDay(date, inputs, timeZone), tomorrow: calculateDay(tomorrow, inputs, timeZone) } : null),
    // inputsKey covers every field of inputs, which is rebuilt on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onDevice, inputsKey, date, tomorrow, timeZone],
  );

  const { getTimingsForDate, syncing, syncProgress, syncTotal } = usePrayerCache(accountUid, onDevice ? null : inputs);

  const cachedData = !onDevice && inputs ? getTimingsForDate(date) : null;
  const cachedTomorrow = !onDevice && inputs ? getTimingsForDate(tomorrow) : null;

  // Fall back to live API only when cache doesn't have the day yet
  const { data: apiData, loading, error, retry: retryPrayerTimes } = usePrayerTimes(!onDevice && !cachedData ? date : null, inputs);
  const { data: apiTomorrowData } = usePrayerTimes(!onDevice && !cachedTomorrow ? tomorrow : null, inputs);

  const data = deviceDays?.today ?? cachedData ?? apiData;
  const tomorrowData = deviceDays?.tomorrow ?? cachedTomorrow ?? apiTomorrowData;

  const prayers = data ? buildPrayerList(data, settings, date) : [];
  const isFriday = date.getDay() === 5;
  const congregationalPrayers = filterCongregational(prayers, isFriday);

  const tomorrowIsFriday = tomorrow.getDay() === 5;
  const tomorrowPrayers = tomorrowData ? buildPrayerList(tomorrowData, settings, tomorrow) : [];
  const tomorrowCongregationalPrayers = filterCongregational(tomorrowPrayers, tomorrowIsFriday);

  const { nextPrayer, countdown, isTomorrow } = useCountdown(congregationalPrayers, date, now, tomorrowCongregationalPrayers, tomorrow, until);

  // Keep a daily copy of changed settings on this screen, for Settings > Account > Backup.
  useEffect(() => {
    if (accountUid && settingsStatus === 'ready' && settings.location) rememberSettings(accountUid, settings);
  }, [accountUid, settingsStatus, settings, dayKey]);

  // A new version has taken over: load it on the display (never mid sign-in) once no adhan or
  // iqamah is near and Settings is closed.
  const updateReady = useUpdateReady();
  const minute = Math.floor(instant.getTime() / 60_000);
  useEffect(() => {
    if (updateReady && accountUid && !showSettings && settings.setupDone && isQuietMoment(now, prayers)) window.location.reload();
  }, [updateReady, accountUid, showSettings, settings.setupDone, minute]); // eslint-disable-line react-hooks/exhaustive-deps

  // Automatic theme: dark from Maghrib until Fajr; the last theme shown until today's times load.
  const night = isNightTime(now, prayers.find(p => p.key === 'Fajr')?.time, prayers.find(p => p.key === 'Maghrib')?.time);
  const isDark = themeMode === 'auto' ? night ?? lastDark : themeMode === 'dark';
  useEffect(() => {
    try { localStorage.setItem(LAST_THEME_KEY, isDark ? 'dark' : 'light') } catch { /* ignore */ }
  }, [isDark]);

  // The mosque's Hijri date: Umm al-Qura moved by its offset. AlAdhan's date is a fallback for
  // browsers without an Islamic calendar, and only when no offset is set.
  const hijri = hijriWithOffset(date, settings.hijriOffset) ?? (settings.hijriOffset === 0 ? data?.hijri ?? null : null);
  const ramadan = ramadanDisplay({
    settings: settings.ramadan, now, date, tomorrow, hijri,
    tomorrowHijri: hijriWithOffset(tomorrow, settings.hijriOffset),
    prayers, tomorrowPrayers,
  });
  const eids = activeEidAnnouncements(settings.eidAnnouncements, date);
  // A holiday arrives a day earlier where the month began a day earlier.
  const holiday = nextHoliday && { ...nextHoliday, daysUntil: nextHoliday.daysUntil - settings.hijriOffset };

  // Iqamah changes in the coming week are announced before the mosque's own notices.
  const scheduled = activeNotices(settings.scheduledNotices, now);
  const notices = [...upcomingIqamahNotices(settings.iqamahChanges, date), ...scheduled.ticker];
  const displaySettings = notices.length ? { ...settings, announcements: [...notices, ...settings.announcements] } : settings;

  // Pictures take turns with the hadith.
  const picture = currentPicture(activePictures(pictures, date), settings.hadith.enabled, instant.getTime());

  const timeOfDay = getTimeOfDay(data?.timings ?? null, now);
  const bgClass = BACKGROUNDS[timeOfDay];
  const loadingScreenDark = ['night', 'dawn', 'sunset', 'evening'].includes(timeOfDay);

  const handleSaveSettings = (newSettings: MosqueSettings) => {
    setSettings(newSettings);
  };

  const handleSetupLocation = (loc: LocationState) => {
    setSettings((prev) => ({ ...prev, location: loc }));
  };

  // Auth loading — Firebase resolves from IndexedDB cache in ~50ms
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center">
        <div className="text-4xl animate-pulse">🕌</div>
      </div>
    );
  }

  if (!user || signupPending) {
    return <AuthScreen onSignupPendingChange={setSignupPending} />;
  }

  // Settings are never guessed: setup must not overwrite settings that have not loaded yet.
  if (settingsStatus === 'loading' || settingsStatus === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4">
        <div className="text-center" role="status">
          <div className="text-4xl animate-pulse mb-4">🕌</div>
          <p className="text-sm text-gray-300">
            {settingsStatus === 'loading'
              ? t('Loading your mosque settings…')
              : t('Your mosque settings could not be loaded. Check the connection, then try again.')}
          </p>
          {settingsStatus === 'error' && (
            <button type="button" onClick={() => window.location.reload()} className="mt-5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300">
              {t('Try again now')}
            </button>
          )}
        </div>
      </div>
    );
  }

  // First-time setup: no location configured
  if (!settings.location) {
    return (
      <div className='min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4'>
        <div className='w-full max-w-sm sm:max-w-md text-center'>
          <div className='text-5xl md:text-6xl mb-4'>🕌</div>
          <h1 className='text-2xl md:text-3xl font-bold text-white mb-2'>Nimaaz Time Viewer</h1>
          <p className='text-sm md:text-base text-gray-400 mb-8'>{t('Set your mosque location to get started')}</p>
          <LocationPicker value={null} onChange={handleSetupLocation} tone='dark' />
        </div>
      </div>
    );
  }

  // Loading state
  if (loading && !data) {
    return (
      <div className={`min-h-screen bg-gradient-to-br ${bgClass} flex items-center justify-center`}>
        <div className='text-center'>
          <div className='text-4xl md:text-5xl mb-4 animate-pulse'>🕌</div>
          <p className={`text-sm md:text-base ${loadingScreenDark ? 'text-gray-300' : 'text-gray-500'}`}>
            {t('Loading prayer times...')}
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <div className='min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center px-4'>
        <div className='text-center text-white max-w-md' role='alert'>
          <div className='text-5xl mb-4'>⚠️</div>
          <p className='text-lg font-semibold'>{t('Prayer times could not be loaded.')}</p>
          <p className='mt-2 text-sm text-gray-300'>{t('Check the internet connection. This screen tries again every 30 seconds.')}</p>
          <p className='mt-1 text-xs text-gray-500'>{t('Details: {error}', { error })}</p>
          <button type='button' onClick={retryPrayerTimes} className='mt-5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300'>
            {t('Try again now')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <MosqueDisplay
        now={now}
        prayers={prayers}
        nextPrayer={nextPrayer}
        countdown={countdown}
        isTomorrow={isTomorrow}
        hijri={hijri}
        highlights={(ramadan || eids.length > 0 || scheduled.janazah.length > 0) && (
          <>
            <JanazahBanner notices={scheduled.janazah} now={now} isDark={isDark} />
            {ramadan && <RamadanPanel ramadan={ramadan} now={now} isDark={isDark} until={until} />}
            <EidBanner announcements={eids} now={now} isDark={isDark} />
          </>
        )}
        nextHoliday={holiday}
        picture={picture && <PictureSlide picture={picture} isDark={isDark} />}
        hadith={hadith}
        hadithLoading={hadithLoading}
        hadithTransitioning={hadithTransitioning}
        settings={displaySettings}
        method={data ? `${data.method}${settings.asrMethod === 'hanafi' ? ` · ${t('Hanafi Asr')}` : ''}` : null}
        onOpenSettings={() => setShowSettings(true)}
        syncing={syncing}
        syncProgress={syncProgress}
        syncTotal={syncTotal}
        isDark={isDark}
        onToggleTheme={() => setThemeMode(isDark ? 'light' : 'dark')}
      />
      {!settings.setupDone && !managed.waiting && (
        <SetupWizard key={accountUid} accountUid={accountUid} settings={settings} onSave={(next) => { setSettings(next); flushSettings(); }} isDark={isDark} themeMode={themeMode} onThemeModeChange={setThemeMode} />
      )}
      {TV_PAIRING_ENABLED && <PairApproval />}
      {!showSettings && settings.setupDone && <PrayerAlertScreen alert={prayerAlert(congregationalPrayers, now, settings.alerts)} isDark={isDark} />}
      <AccountNotices>
        {privacyNotice.due && <PrivacyNoticePrompt onAcknowledge={privacyNotice.acknowledge} />}
        {managed.waiting && verification && <ManagerInvitePrompt reason={managed.waiting} verification={verification} onDismiss={managed.stop} />}
        {ownUid && verification && !managed.waiting && <VerifyEmailPrompt key={ownUid} uid={ownUid} verification={verification} />}
      </AccountNotices>
      {showSettings && (
        <SettingsModal settings={settings} onSave={handleSaveSettings} onClose={() => setShowSettings(false)} onSignOut={() => { flushSettings(); forgetThisScreen(accountUid); if (managed.managing) managed.stop(); signOut(); }} onDeleteAccount={(password) => { flushSettings(); return deleteAccount(password); }} isDark={isDark} themeMode={themeMode} onThemeModeChange={setThemeMode} verification={verification} accountUid={accountUid} ownUid={ownUid} onStopManaging={managed.managing ? () => { flushSettings(); forgetThisScreen(accountUid); managed.stop(); setShowSettings(false); } : undefined} />
      )}
    </>
  );
}
