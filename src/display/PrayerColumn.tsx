import {
  IconSunrise,
  IconSunLow,
  IconSun,
  IconSunHigh,
  IconSunset,
  IconMoon,
  IconMoonStars,
  IconStars,
  IconBuildingMosque,
  type Icon,
} from '@tabler/icons-react';
import type { PrayerEntry } from '../types';
import { prayerKind } from '../prayer-times/prayers';
import { prayerLabel, t } from '../i18n';
import { twelveHour } from '../shared/format';

const NO_ADHAN_KEYS = new Set(['Sunrise', 'Midnight', 'Lastthird']);

const ICONS: Record<string, Icon> = {
  Fajr: IconSunrise,
  Sunrise: IconSunLow,
  Dhuhr: IconSun,
  Jumuah: IconBuildingMosque,
  Asr: IconSunHigh,
  Maghrib: IconSunset,
  Isha: IconMoon,
  Midnight: IconMoonStars,
  Lastthird: IconStars,
};

interface PrayerColumnProps {
  prayer: PrayerEntry;
  isNext: boolean;
  isDark: boolean;
  /** One line per card, for a column with more cards than its height has room for. */
  dense?: boolean;
  /** Smaller figures too, where dense cards still do not fit. */
  tight?: boolean;
}

/** Says once what dense cards no longer say each. */
export function PrayerColumnHeadings({ isDark }: { isDark: boolean }) {
  const text = `script-label flex-1 text-center text-[clamp(9px,0.6vw,0.7rem)] leading-tight uppercase tracking-wider ${isDark ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]'}`;
  return (
    <div className='flex items-center gap-[clamp(0.5rem,1vw,1.5rem)] px-[clamp(0.75rem,1.5vw,2rem)]'>
      <span className='w-[clamp(1.25rem,2vw,2.5rem)] flex-shrink-0' />
      <span className='w-[clamp(4rem,6vw,7rem)] flex-shrink-0' />
      <span className={text}>{t('Adhan')}</span>
      <span className={text}>{t('Iqamah')}</span>
      <span className='w-[clamp(3rem,4vw,5rem)] flex-shrink-0' />
    </div>
  );
}

export function PrayerColumn({ prayer, isNext, isDark, dense = false, tight = false }: PrayerColumnProps) {
  const d = isDark;
  const figures = tight ? 'text-[clamp(0.8rem,min(1.6vw,2.6vh),1.6rem)] leading-none' : 'text-[clamp(1rem,min(1.8vw,3.4vh),2rem)] leading-tight';

  const cardBase = d
    ? 'bg-[#132628] border-[#11999e]/15 opacity-75'
    : 'bg-white border-[#11999e]/12 opacity-90';

  const cardNext = d
    ? 'bg-[#0f3d40] border-[#11999e]/60 pulse-glow'
    : 'bg-[#11999e] border-[#11999e] pulse-glow';

  return (
    <div
      className={`
        flex items-center gap-[clamp(0.5rem,1vw,1.5rem)]
        rounded-[clamp(0.75rem,1vw,1.5rem)]
        px-[clamp(0.75rem,1.5vw,2rem)] ${dense ? 'py-0' : 'py-[clamp(0.15rem,min(0.6vw,0.8vh),0.9rem)]'}
        border transition-all
        ${isNext ? cardNext : cardBase}
      `}
    >
      {/* Icon */}
      <div className='w-[clamp(1.25rem,2vw,2.5rem)] flex justify-center flex-shrink-0'>
        {(() => {
          const IconComp = ICONS[prayerKind(prayer.key)];
          return IconComp ? (
            <IconComp
              size={20}
              strokeWidth={1.5}
              className={`w-[clamp(1rem,1.8vw,1.8rem)] h-[clamp(1rem,1.8vw,1.8rem)] ${
                isNext
                  ? (d ? 'text-[#6decb9]' : 'text-white')
                  : 'text-[#11999e]'
              }`}
            />
          ) : null;
        })()}
      </div>

      {/* Prayer name */}
      <p
        className={`script-label text-[clamp(0.7rem,0.95vw,1.15rem)] font-bold uppercase w-[clamp(4rem,6vw,7rem)] flex-shrink-0 ${dense ? `whitespace-nowrap ${tight ? 'leading-none' : 'leading-tight'}` : 'tracking-widest'} ${
          isNext
            ? (d ? 'text-[#f0ebe0]' : 'text-white')
            : (d ? 'text-[#f0ebe0]/70' : 'text-[#1a3035]/70')
        }`}
        style={{ fontFamily: "'Nunito Sans', sans-serif" }}
      >
        {prayerLabel(prayer.name)}
      </p>

      {/* Adhan time */}
      <div className='flex-1 text-center'>
        {!dense && !NO_ADHAN_KEYS.has(prayer.key) && (
          <p className={`script-label text-[clamp(9px,0.6vw,0.7rem)] leading-tight uppercase tracking-wider ${
            isNext
              ? (d ? 'text-[#7ba8ac]' : 'text-white/70')
              : (d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]')
          }`}>
            {t('Adhan')}
          </p>
        )}
        <p
          className={`${figures} font-bold tabular-nums ${
            isNext
              ? (d ? 'text-[#f0ebe0]' : 'text-white')
              : (d ? 'text-[#f0ebe0]/80' : 'text-[#1a3035]/80')
          }`}
          style={{ fontFamily: "'Nunito Sans', sans-serif" }}
        >
          {twelveHour(prayer.time)}
        </p>
      </div>

      {/* Iqamah time */}
      <div className='flex-1 text-center'>
        {prayer.iqamahTime ? (
          <>
            {!dense && <p className={`script-label text-[clamp(9px,0.6vw,0.7rem)] leading-tight uppercase tracking-wider ${
              isNext
                ? (d ? 'text-[#7ba8ac]' : 'text-white/70')
                : (d ? 'text-[#7ba8ac]' : 'text-[#5a8a8e]')
            }`}>
              {t('Iqamah')}
            </p>}
            <p
              className={`${figures} font-semibold tabular-nums ${
                isNext
                  ? (d ? 'text-[#6decb9]' : 'text-white')
                  : (d ? 'text-[#6decb9]' : 'text-[#0a7a6e]')
              }`}
              style={{ fontFamily: "'Nunito Sans', sans-serif" }}
            >
              {twelveHour(prayer.iqamahTime)}
            </p>
          </>
        ) : !dense && (
          <div className='invisible'>
            <p className='text-[clamp(9px,0.6vw,0.7rem)] leading-tight'>{t('Iqamah')}</p>
            <p className='text-[clamp(1rem,min(1.8vw,3.4vh),2rem)] leading-tight'>{t('00:00 AM')}</p>
          </div>
        )}
      </div>

      {/* Next badge */}
      <div className='w-[clamp(3rem,4vw,5rem)] flex-shrink-0 text-center'>
        {isNext ? (
          <span className={`script-label text-[clamp(9px,0.65vw,0.75rem)] font-bold uppercase tracking-widest px-3 py-0.5 rounded-full border ${
            d
              ? 'bg-[#e8c97e]/15 text-[#e8c97e] border-[#e8c97e]/30'
              : 'bg-white/25 text-white border-white/40'
          }`}>
            {t('Next')}
          </span>
        ) : (
          <span className='text-[clamp(9px,0.65vw,0.75rem)] invisible px-3 py-0.5'>{t('Next')}</span>
        )}
      </div>
    </div>
  );
}
