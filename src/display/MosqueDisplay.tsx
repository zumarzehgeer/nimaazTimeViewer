import { format } from 'date-fns';
import { clockText } from '../shared/format';
import { useRef, type ReactNode } from 'react';
import { IconMapPin, IconSun, IconMoon } from '@tabler/icons-react';
import { PrayerColumn, PrayerColumnHeadings } from './PrayerColumn';
import { useFit } from './useFit';
import { AnnouncementTicker } from './AnnouncementTicker';
import { Countdown } from './Countdown';
import { HadithCard } from './HadithCard';
import { FullscreenButton } from './FullscreenButton';
import { useWakeLock } from './useWakeLock';
import type { PrayerEntry, HijriDate, MosqueSettings, NextHijriHoliday, DisplayHadith } from '../types';
import { isRtl, locale, t } from '../i18n';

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
  const d = isDark;

  useWakeLock();
  // A column too short for every card drops to one line a card, then leaves out the night times,
  // then closes the gaps and the margins around them.
  const column = useRef<HTMLDivElement>(null);
  const fit = useFit(column, prayers.map((p) => p.key).join(), 3);
  const listed = fit < 2 ? prayers : prayers.filter((p) => p.key !== 'Midnight' && p.key !== 'Lastthird');
  return (
    <div
      className={`flex flex-col min-h-screen wide:h-screen wide:overflow-hidden pb-[clamp(2.5rem,4vw,4rem)] transition-colors duration-300 ${d ? 'bg-[#0f1c1e] islamic-pattern-dark' : 'bg-[#f2f8f8] islamic-pattern-light'}`}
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
                    className={`text-[clamp(1.1rem,1.5vw,2rem)] font-bold leading-tight mb-1 transition-colors ${d ? 'text-[#e8c97e]' : 'text-[#9b6f1a]'}`}
                    style={{ fontFamily: "'Nunito Sans', sans-serif" }}
                  >
                    {settings.mosqueName}
                  </p>
                )}
                {settings.location && (
                  <p className='text-[clamp(0.7rem,0.85vw,0.95rem)] text-[#11999e] mb-2 flex items-center gap-1'>
                    <IconMapPin size={12} strokeWidth={2} />
                    {settings.location.label}
                  </p>
                )}
                <p
                  className={`text-[clamp(0.95rem,1.3vw,1.5rem)] font-semibold transition-colors ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}
                >
                  {isRtl ? new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now) : format(now, 'EEEE, d MMMM yyyy')}
                </p>
                {hijri && (
                  <p
                    className={`text-[clamp(0.8rem,0.95vw,1.1rem)] font-medium mt-0.5 transition-colors ${d ? 'text-[#e8c97e]' : 'text-[#9b6f1a]'}`}
                  >
                    {t('{day} {month} {year} AH', { day: hijri.day, month: t(hijri.month.en), year: hijri.year })}
                  </p>
                )}
                {nextHoliday && nextHoliday.daysUntil >= 0 && (
                  <p
                    className={`text-[clamp(0.65rem,0.8vw,0.85rem)] font-medium mt-0.5 transition-colors ${d ? 'text-[#e8c97e]/60' : 'text-[#9b6f1a]/60'}`}
                  >
                    {nextHoliday.daysUntil === 0
                      ? t(nextHoliday.night ? '✦ {name} — Tonight' : '✦ {name} — Today!', { name: t(nextHoliday.name) })
                      : t(nextHoliday.daysUntil === 1 ? '✦ {name} in 1 day' : '✦ {name} in {days} days', { name: t(nextHoliday.name), days: nextHoliday.daysUntil })}
                  </p>
                )}
                {method && (
                  <p
                    className={`text-[clamp(0.65rem,0.8vw,0.85rem)] mt-2 font-medium tracking-wide transition-colors ${d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`}
                  >
                    {method}
                  </p>
                )}
              </div>

              {/* Clock + Countdown */}
              <div className='flex-shrink-0 flex flex-col items-end'>
                <div dir='ltr' className='text-right whitespace-nowrap'>
                  <span
                    className={`text-[clamp(1.75rem,min(3.5vw,8vh),4.5rem)] font-bold tracking-tight tabular-nums transition-colors ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}
                    style={{ fontFamily: "'Nunito Sans', sans-serif" }}
                  >
                    {clockText(now).time}
                  </span>
                  <span className='text-[clamp(0.8rem,1.1vw,1.3rem)] font-semibold text-[#11999e] ml-1.5 align-baseline'>
                    {clockText(now).period}
                  </span>
                </div>
                <div className='mt-[clamp(0.25rem,min(1vw,1.2vh),1.5rem)] w-full'>
                  <Countdown nextPrayer={nextPrayer} countdown={countdown} isTomorrow={isTomorrow} isDark={d} />
                </div>
              </div>
            </div>

            {highlights && <div className='highlights'>{highlights}</div>}

            {/* Optional display content; account mode retains the daily hadith. */}
            {infoContent ? (
              <div className='hidden wide:block w-full mt-6 wide:flex-1 wide:min-h-0'>{infoContent}</div>
            ) : picture ? (
              <div className='fill-slot w-full mt-[clamp(0.5rem,min(1.5vw,2vh),2rem)] h-72 wide:h-0 wide:flex-1'>{picture}</div>
            ) : settings.hadith.enabled && (
              <div className='fill-slot w-full mt-[clamp(0.5rem,min(1.5vw,2vh),2rem)] flex-1 h-0'>
                <HadithCard
                  hadith={hadith}
                  loading={hadithLoading}
                  isTransitioning={hadithTransitioning}
                  showArabic={settings.hadith.showArabic}
                  isDark={d}
                />
              </div>
            )}
          </div>

          {/* Prayer times — mobile only */}
          <div className='wide:hidden w-full mt-[clamp(1rem,2vw,2rem)] flex flex-col gap-[clamp(0.4rem,1vw,0.75rem)]'>
            {prayers.map((prayer) => (
              <PrayerColumn key={prayer.key} prayer={prayer} isNext={prayer.key === nextPrayer?.key} isDark={d} />
            ))}
          </div>

          {/* Screen buttons: below the left column; at the top on a narrow screen. */}
          <div className='flex flex-shrink-0 items-center gap-2 order-first self-end mb-2 wide:order-last wide:self-start wide:mb-0 wide:mt-2'>
            {/* Theme toggle */}
            <button
              onClick={onToggleTheme}
              className={`p-[clamp(0.35rem,1.1vh,0.625rem)] rounded-lg border transition-colors ${d ? 'bg-[#132628] border-[#11999e]/15 text-[#7ba8ac] hover:text-[#11999e] hover:bg-[#1a3538]' : 'bg-white border-[#11999e]/15 text-[#5a8a8e] hover:text-[#11999e] hover:bg-[#e4f2f2]'}`}
              title={d ? t('Switch to light theme') : t('Switch to dark theme')}
            >
              {d ? <IconSun size={16} /> : <IconMoon size={16} />}
            </button>

            <FullscreenButton
              className={`p-[clamp(0.35rem,1.1vh,0.625rem)] rounded-lg border transition-colors ${d ? 'bg-[#132628] border-[#11999e]/15 text-[#7ba8ac] hover:text-[#11999e] hover:bg-[#1a3538]' : 'bg-white border-[#11999e]/15 text-[#5a8a8e] hover:text-[#11999e] hover:bg-[#e4f2f2]'}`}
            />

            {/* Settings */}
            <button
              onClick={onOpenSettings}
              className={`relative p-[clamp(0.35rem,1.1vh,0.625rem)] rounded-lg border transition-colors ${d ? 'bg-[#132628] border-[#11999e]/15 text-[#7ba8ac] hover:text-[#11999e] hover:bg-[#1a3538]' : 'bg-white border-[#11999e]/15 text-[#5a8a8e] hover:text-[#11999e] hover:bg-[#e4f2f2]'}`}
              title={t('Settings')}
            >
              <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z'
                />
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M15 12a3 3 0 11-6 0 3 3 0 016 0z' />
              </svg>
              {/* A school has not been chosen yet; Settings explains. */}
              {settings.school === null && (
                <span aria-hidden='true' className='absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400' />
              )}
            </button>
          </div>
        </div>

        {/* Right column — prayer times (desktop) */}
        <div
          ref={column}
          className={`hidden wide:flex w-full wide:w-[45%] flex-col justify-center ${fit < 3 ? 'gap-[clamp(0.2rem,min(1vw,1.1vh),1rem)]' : 'gap-px'} px-[clamp(1rem,2vw,3rem)] ${fit < 3 ? 'py-[clamp(0.5rem,min(2vw,2vh),2rem)]' : 'py-0.5'} min-h-0 transition-colors ${d ? 'border-[#11999e]/15' : 'border-[#11999e]/12'}`}
        >
          {fit > 0 && <PrayerColumnHeadings isDark={d} />}
          {listed.map((prayer) => (
            <PrayerColumn key={prayer.key} prayer={prayer} isNext={prayer.key === nextPrayer?.key} isDark={d} dense={fit > 0} tight={fit > 2} />
          ))}
        </div>
      </div>

      {/* Sync progress */}
      {syncing && syncProgress !== undefined && syncTotal !== undefined && (
        <div
          className={`w-full px-4 py-1 flex items-center gap-3 transition-colors ${d ? 'bg-[#0a1618]' : 'bg-[#e4f2f2]'}`}
        >
          <div className={`flex-1 h-1 rounded-full overflow-hidden ${d ? 'bg-[#132628]' : 'bg-[#c8e8e8]'}`}>
            <div
              className='h-full bg-[#11999e] rounded-full transition-all duration-500'
              style={{ width: `${(syncProgress / syncTotal) * 100}%` }}
            />
          </div>
          <span
            className={`text-[0.65rem] whitespace-nowrap transition-colors ${d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`}
          >
            {t('Syncing prayer data {done}/{total}', { done: syncProgress, total: syncTotal })}
          </span>
        </div>
      )}

      <AnnouncementTicker announcements={settings.announcements} isDark={d} />
    </div>
  );
}
