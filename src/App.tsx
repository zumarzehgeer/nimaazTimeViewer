import { useState, useEffect, useMemo } from 'react';
import { MosqueDisplay } from './display/MosqueDisplay';
import { SettingsModal } from './settings/SettingsModal';
import { SetupWizard } from './settings/SetupWizard';
import { AuthScreen } from './account/AuthScreen';
import { getCountdown } from './prayer-times/countdown';
import { useClock } from './display/useClock';
import { useSettings } from './settings/useSettings';
import { useAuth } from './account/useAuth';
import { useEmailVerification } from './account/useEmailVerification';
import { AccountNotices } from './account/AccountNotices';
import { VerifyEmailPrompt } from './account/VerifyEmailPrompt';
import { PrivacyNoticePrompt } from './account/PrivacyNoticePrompt';
import { usePrivacyNotice } from './account/usePrivacyNotice';
import { rememberSettings } from './settings/backup';
import { nextHoliday } from './prayer-times/holidays';
import { useHadith } from './display/useHadith';
import { getTimeOfDay, BACKGROUNDS } from './display/useBackground';
import { upcomingIqamahNotices } from './prayer-times/prayers';
import { ramadanDisplay } from './announcements/ramadan';
import { RamadanPanel } from './announcements/RamadanPanel';
import { EidBanner } from './announcements/EidBanner';
import { JanazahBanner } from './announcements/JanazahBanner';
import { activeNotices } from './announcements/notices';
import { prayerAlert } from './display/alerts';
import { usePictures } from './announcements/usePictures';
import { forgetThisScreen, useScreenHeartbeat } from './screens/useScreenHeartbeat';
import { activePictures, currentPicture } from './announcements/pictures';
import { PictureSlide } from './announcements/PictureSlide';
import { PrayerAlertScreen } from './display/PrayerAlertScreen';
import { activeEidAnnouncements } from './announcements/eid';
import { deviceTimeZone, hijriWithOffset } from './prayer-times/calculate';
import { millisecondsUntil, wallClock } from './prayer-times/time';
import { t } from './i18n'
import { usePrayerSchedule } from './prayer-times/usePrayerSchedule';
import { useScreenTheme } from './display/useScreenTheme';
import { useQuietReload } from './shared/useQuietReload';
import { LocationSetupScreen, SettingsStatusScreen, StartingScreen, TimesErrorScreen, TimesLoadingScreen } from './StatusScreens';
import { SaveFailedPrompt } from './settings/SaveFailedPrompt';
import { chooseLocation } from './settings/chooseLocation';

export default function App() {
  const instant = useClock();
  const { user, authLoading, signOut, deleteAccount } = useAuth();
  const [signupPending, setSignupPending] = useState(false);
  const accountUid = signupPending ? null : user?.uid ?? null;
  const verification = useEmailVerification(signupPending ? null : user);
  const privacyNotice = usePrivacyNotice(accountUid);
  const pictures = usePictures(accountUid);
  useScreenHeartbeat(accountUid);
  const { settings, status: settingsStatus, setSettings, flush: flushSettings, saveFailed, dismissSaveError } = useSettings(accountUid);
  // Everything below reads the mosque's clock, even on a screen set to another time zone.
  const timeZone = settings.timeZone ?? deviceTimeZone();
  const now = wallClock(instant, timeZone);
  // Countdowns count real time, also across a clock change.
  const until = (target: Date) => millisecondsUntil(target, instant, timeZone);
  const [showSettings, setShowSettings] = useState(false);
  /** The account whose setup steps were asked for again on this device. */
  const [setupAgain, setSetupAgain] = useState<string | null>(null);
  // Today on the mosque's clock; a new object only when the day changes.
  const dayKey = now.toDateString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const date = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [dayKey]);
  const { hadith, loading: hadithLoading, isTransitioning: hadithTransitioning } = useHadith({
    enabled: settings.hadith.enabled,
    rotationIntervalMinutes: settings.hadith.rotationIntervalMinutes,
    enabledCollections: settings.hadith.enabledCollections,
    apiKey: settings.hadith.hadithApiKey,
    pinnedHadith: settings.hadith.pinnedHadith,
  });

  const {
    tomorrow, data, prayers, congregationalPrayers, tomorrowPrayers, tomorrowCongregationalPrayers,
    loading, error, retry, syncing, syncProgress, syncTotal,
  } = usePrayerSchedule(accountUid, settings, date, timeZone);

  const { nextPrayer, countdown, isTomorrow } = getCountdown(congregationalPrayers, date, now, tomorrowCongregationalPrayers, tomorrow, until);

  // Keep a daily copy of changed settings on this screen, for Settings > Account > Backup.
  useEffect(() => {
    if (accountUid && settingsStatus === 'ready' && settings.location) rememberSettings(accountUid, settings);
  }, [accountUid, settingsStatus, settings, dayKey]);

  const runningAgain = accountUid !== null && setupAgain === accountUid;
  const inSetup = !settings.setupDone || runningAgain;

  // Never mid sign-in, during setup or while Settings is open.
  useQuietReload(Boolean(accountUid) && !showSettings && !inSetup, instant, now, prayers);

  const { themeMode, setThemeMode, isDark } = useScreenTheme(now, prayers);

  // The mosque's Hijri date: Umm al-Qura moved by its offset. AlAdhan's date is a fallback for
  // browsers without an Islamic calendar, and only when no offset is set.
  const hijri = hijriWithOffset(date, settings.hijriOffset) ?? (settings.hijriOffset === 0 ? data?.hijri ?? null : null);
  const ramadan = ramadanDisplay({
    settings: settings.ramadan, now, date, tomorrow, hijri,
    tomorrowHijri: hijriWithOffset(tomorrow, settings.hijriOffset),
    prayers, tomorrowPrayers,
  });
  const eids = activeEidAnnouncements(settings.eidAnnouncements, date);
  const holiday = useMemo(() => nextHoliday(date, settings.hijriOffset), [date, settings.hijriOffset]);

  // Iqamah changes in the coming week are announced before the mosque's own notices.
  const scheduled = activeNotices(settings.scheduledNotices, now);
  const notices = [...upcomingIqamahNotices(settings.iqamahChanges, date), ...scheduled.ticker];
  const displaySettings = notices.length ? { ...settings, announcements: [...notices, ...settings.announcements] } : settings;

  // Pictures take turns with the hadith.
  const picture = currentPicture(activePictures(pictures, date), settings.hadith.enabled, instant.getTime());

  const timeOfDay = getTimeOfDay(data?.timings ?? null, now);
  const bgClass = BACKGROUNDS[timeOfDay];
  const loadingScreenDark = ['night', 'dawn', 'sunset', 'evening'].includes(timeOfDay);

  if (authLoading) return <StartingScreen />;
  if (!user || signupPending) return <AuthScreen onSignupPendingChange={setSignupPending} />;
  // Setup must not overwrite settings that have not loaded yet.
  if (settingsStatus === 'loading' || settingsStatus === 'error') return <SettingsStatusScreen status={settingsStatus} />;
  if (!settings.location) return <LocationSetupScreen onChange={(location) => { void chooseLocation(location, setSettings) }} />;
  // Only the display gives way while times are fetched: setup and Settings stay open, since a change
  // made in them is often what started the fetch.
  const waiting = loading && !data ? <TimesLoadingScreen background={bgClass} dark={loadingScreenDark} />
    : error && !data ? <TimesErrorScreen error={error} onRetry={retry} onOpenSettings={() => setShowSettings(true)} />
    : null;

  return (
    <>
      {waiting ?? <MosqueDisplay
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
      />}
      {inSetup && (
        <SetupWizard key={accountUid} again={runningAgain} onDone={() => setSetupAgain(null)} accountUid={accountUid} settings={settings} onSave={(next) => { setSettings(next); flushSettings(); }} isDark={isDark} themeMode={themeMode} onThemeModeChange={setThemeMode} />
      )}
      {!waiting && !showSettings && !inSetup && <PrayerAlertScreen alert={prayerAlert(congregationalPrayers, now, settings.alerts)} isDark={isDark} />}
      <AccountNotices>
        {saveFailed && <SaveFailedPrompt onDismiss={dismissSaveError} />}
        {privacyNotice.due && <PrivacyNoticePrompt onAcknowledge={privacyNotice.acknowledge} />}
        {accountUid && verification && <VerifyEmailPrompt key={accountUid} uid={accountUid} verification={verification} />}
      </AccountNotices>
      {showSettings && (
        <SettingsModal settings={settings} onSave={setSettings} onClose={() => setShowSettings(false)} onRunSetup={() => setSetupAgain(accountUid)} onSignOut={() => { flushSettings(); forgetThisScreen(accountUid); signOut(); }} onDeleteAccount={(password) => { flushSettings(); return deleteAccount(password); }} isDark={isDark} themeMode={themeMode} onThemeModeChange={setThemeMode} verification={verification} accountUid={accountUid} />
      )}
    </>
  );
}
