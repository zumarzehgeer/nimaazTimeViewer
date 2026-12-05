import { format } from 'date-fns';
import { clockText } from '../shared/format';
import { useRef, type ReactNode } from 'react';
import { IconMapPin, IconSun, IconMoon, IconSettings } from '@tabler/icons-react';
import { PrayerColumn, PrayerColumnHeadings } from './PrayerColumn';
import { useFit } from './useFit';
import { AnnouncementTicker } from './AnnouncementTicker';
import { Countdown } from './Countdown';
import { HadithCard } from './HadithCard';
import { FullscreenButton } from './FullscreenButton';
import { useWakeLock } from './useWakeLock';
import type { PrayerEntry, HijriDate, MosqueSettings, NextHijriHoliday, DisplayHadith } from '../types';
import { isRtl, locale, t } from '../i18n';

const SCREEN_BUTTON = 'btn-icon p-[clamp(0.35rem,1.1vh,0.625rem)]';

interface MosqueDisplayProps {
  infoContent?: ReactNode;
  /** Time-limited panels (Ramadan, Eid) shown under the clock. */
  highlights?: ReactNode;
  /** A picture announcement taking the hadith's place for now. */
  picture?: ReactNode;
  now: Date;
  prayers: PrayerEntry[];
  nextPrayer: PrayerEntry | null;
  countdown: string;
  isTomorrow: boolean;
  hijri: HijriDate | null;
  nextHoliday: NextHijriHoliday | null;
  hadith: DisplayHadith | null;
  hadithLoading: boolean;
  hadithTransitioning: boolean;
  settings: MosqueSettings;
  method: string | null;
  onOpenSettings: () => void;
  syncing?: boolean;
  syncProgress?: number;
  syncTotal?: number;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function MosqueDisplay({
  infoContent,
  highlights,
  picture,
  now,
  prayers,
  nextPrayer,
  countdown,
  isTomorrow,
  hijri,
  nextHoliday,
  hadith,
  hadithLoading,
  hadithTransitioning,
  settings,
  method,
  onOpenSettings,
  syncing,
  syncProgress,
  syncTotal,
  isDark,
  onToggleTheme,
}: MosqueDisplayProps) {

  useWakeLock();
  // A column too short for every card drops to one line a card, then leaves out the night times,
  // then closes the gaps and the margins around them.
  const column = useRef<HTMLDivElement>(null);
  const fit = useFit(column, prayers.map((p) => p.key).join(), 3);
  const panels = useRef<HTMLDivElement>(null);
  const squeeze = useFit(panels, `${Boolean(highlights)}|${Boolean(syncing)}`, 1);
  const listed = fit < 2 ? prayers : prayers.filter((p) => p.key !== 'Midnight' && p.key !== 'Lastthird');
  return (
    <div
      className='page lattice flex flex-col wide:h-screen wide:min-h-0 wide:overflow-hidden pb-[clamp(2.5rem,4vw,4rem)] transition-colors duration-300'
    >
      {/* Two-column layout */}
      <div className='flex flex-col wide:flex-row flex-1 min-h-0'>
        {/* Left column — info panel */}
        <div className='w-full wide:w-[55%] flex flex-col px-[clamp(1rem,3vw,3rem)] py-[clamp(0.5rem,min(2vw,2.5vh),2rem)] min-h-0'>
          <div className='flex flex-col min-h-0 flex-1'>
            {/* Dates row */}
            <div className='flex justify-between gap-4 items-start'>
              <div>
                {settings.mosqueName && (
                  <p
                    className='text-screen-title font-bold leading-tight mb-1 text-heritage'
                  >
                    {settings.mosqueName}
                  </p>
                )}
                {settings.location && (
                  <p className='text-screen-small text-accent-ink mb-2 flex items-center gap-1'>
                    <IconMapPin size={12} strokeWidth={2} />
                    {settings.location.label}
                  </p>
                )}
                <p
                  className='text-screen-date font-semibold text-ink'
                >
                  {isRtl ? new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now) : format(now, 'EEEE, d MMMM yyyy')}
                </p>
                {hijri && (
                  <p
                    className='text-screen-body font-medium mt-0.5 text-heritage'
                  >
                    {t('{day} {month} {year} AH', { day: hijri.day, month: t(hijri.month.en), year: hijri.year })}
                  </p>
                )}
                {nextHoliday && nextHoliday.daysUntil >= 0 && (
                  <p
                    className='text-screen-small font-medium mt-0.5 text-heritage'
                  >
                    {nextHoliday.daysUntil === 0
                      ? t(nextHoliday.night ? '✦ {name} — Tonight' : '✦ {name} — Today!', { name: t(nextHoliday.name) })
                      : t(nextHoliday.daysUntil === 1 ? '✦ {name} in 1 day' : '✦ {name} in {days} days', { name: t(nextHoliday.name), days: nextHoliday.daysUntil })}
                  </p>
                )}
                {method && (
                  <p
                    className='text-screen-small mt-2 font-medium tracking-wide text-muted'
                  >
                    {method}
                  </p>
                )}
              </div>

              {/* Clock + Countdown */}
              <div className='flex-shrink-0 flex flex-col items-end'>
                <div dir='ltr' className='text-right whitespace-nowrap'>
                  <span
                    className='text-screen-clock font-bold tracking-tight tabular-nums text-ink'
                  >
                    {clockText(now).time}
                  </span>
                  <span className='text-screen-body font-semibold text-accent-ink ml-1.5 align-baseline'>
                    {clockText(now).period}
                  </span>
                </div>
                <div className='mt-[clamp(0.25rem,min(1vw,1.2vh),1.5rem)] w-full'>
                  <Countdown nextPrayer={nextPrayer} countdown={countdown} isTomorrow={isTomorrow} />
                </div>
              </div>
            </div>

            {highlights && <div ref={panels} data-fit={squeeze} className='highlights'>{highlights}</div>}

            {/* Optional display content; account mode retains the daily hadith. */}
            {infoContent ? (
              <div className='fill-slot hidden wide:block w-full mt-[clamp(0.5rem,min(1.5vw,2vh),1.5rem)] wide:h-0 wide:flex-1 wide:overflow-hidden'>{infoContent}</div>
            ) : picture ? (
              <div className='fill-slot w-full mt-[clamp(0.5rem,min(1.5vw,2vh),2rem)] h-72 wide:h-0 wide:flex-1'>{picture}</div>
            ) : settings.hadith.enabled && (
              <div className='fill-slot w-full mt-[clamp(0.5rem,min(1.5vw,2vh),2rem)] flex-1 h-0'>
                <HadithCard
                  hadith={hadith}
                  loading={hadithLoading}
                  isTransitioning={hadithTransitioning}
                  showArabic={settings.hadith.showArabic}
                />
              </div>
            )}
          </div>

          {/* Prayer times — mobile only */}
          <div className='wide:hidden w-full mt-[clamp(1rem,2vw,2rem)] flex flex-col gap-[clamp(0.4rem,1vw,0.75rem)]'>
            {prayers.map((prayer) => (
              <PrayerColumn key={prayer.key} prayer={prayer} isNext={prayer.key === nextPrayer?.key} />
            ))}
          </div>

          {/* Screen buttons: below the left column; at the top on a narrow screen. */}
          <div className='flex flex-shrink-0 items-center gap-2 order-first self-end mb-2 wide:order-last wide:self-start wide:mb-0 wide:mt-2'>
            {/* Theme toggle */}
            <button
              type='button'
              onClick={onToggleTheme}
              className={SCREEN_BUTTON}
              title={isDark ? t('Switch to light theme') : t('Switch to dark theme')}
              aria-label={isDark ? t('Switch to light theme') : t('Switch to dark theme')}
            >
              {isDark ? <IconSun size={16} /> : <IconMoon size={16} />}
            </button>

            <FullscreenButton className={SCREEN_BUTTON} />

            {/* Settings */}
            <button type='button' onClick={onOpenSettings} className={`relative ${SCREEN_BUTTON}`} title={t('Settings')} aria-label={t('Settings')}>
              <IconSettings size={16} />
              {/* A school has not been chosen yet; Settings explains. */}
              {settings.school === null && (
                <span aria-hidden='true' className='absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-warn' />
              )}
            </button>
          </div>
        </div>

        {/* Right column — prayer times (desktop) */}
        <div
          ref={column}
          className={`hidden wide:flex w-full wide:w-[45%] flex-col justify-center ${fit < 3 ? 'gap-[clamp(0.2rem,min(1vw,1.1vh),1rem)]' : 'gap-px'} px-[clamp(1rem,2vw,3rem)] ${fit < 3 ? 'py-[clamp(0.5rem,min(2vw,2vh),2rem)]' : 'py-0.5'} min-h-0 transition-colors border-line`}
        >
          {fit > 0 && <PrayerColumnHeadings />}
          {listed.map((prayer) => (
            <PrayerColumn key={prayer.key} prayer={prayer} isNext={prayer.key === nextPrayer?.key} dense={fit > 0} tight={fit > 2} />
          ))}
        </div>
      </div>

      {/* Sync progress */}
      {syncing && syncProgress !== undefined && syncTotal !== undefined && (
        <div className='w-full px-4 py-1 flex items-center gap-3 bg-rail'>
          <div className='flex-1 h-1 rounded-full overflow-hidden bg-tint'>
            <div className='h-full bg-brand rounded-full transition-all duration-500' style={{ width: `${(syncProgress / syncTotal) * 100}%` }} />
          </div>
          <span className='text-screen-micro whitespace-nowrap text-muted'>
            {t('Syncing prayer data {done}/{total}', { done: syncProgress, total: syncTotal })}
          </span>
        </div>
      )}

      <AnnouncementTicker announcements={settings.announcements} />
    </div>
  );
}
