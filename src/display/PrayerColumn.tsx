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
  /** One line per card, for a column with more cards than its height has room for. */
  dense?: boolean;
  /** Smaller figures too, where dense cards still do not fit. */
  tight?: boolean;
}

// Shared by the cards and the headings above them, so the columns line up.
// The max-[359px] sizes are for the narrowest phones, where a card is otherwise wider than the screen.
const GAP = 'gap-[clamp(0.35rem,1vw,1.5rem)] max-[359px]:gap-1';
const SIDES = 'px-[clamp(0.6rem,1.3vw,2rem)] max-[359px]:px-1.5';
const ICON = 'w-[clamp(1.1rem,1.8vw,2.25rem)] flex-shrink-0';
const NAME = 'w-[clamp(4.75rem,7.6vw,9rem)] flex-shrink-0';
const BADGE = 'w-[clamp(2.75rem,3.8vw,5rem)] max-[359px]:w-9 flex-shrink-0 text-center';
const SMALL = 'script-label text-screen-micro leading-tight uppercase tracking-wider';

/** Says once what dense cards no longer say each. */
export function PrayerColumnHeadings() {
  const text = `${SMALL} flex-1 text-center text-muted`;
  return (
    <div className={`flex items-center border border-transparent ${GAP} ${SIDES}`}>
      <span className={ICON} />
      <span data-prayer-name className={NAME} />
      <span className={text}>{t('Adhan')}</span>
      <span className={text}>{t('Iqamah')}</span>
      <span className={BADGE} />
    </div>
  );
}

export function PrayerColumn({ prayer, isNext, dense = false, tight = false }: PrayerColumnProps) {
  const figures = `tabular-nums whitespace-nowrap max-[359px]:text-sm ${tight ? 'text-screen-prayer-time-tight leading-none' : 'text-screen-prayer-time leading-tight'}`;
  const label = `${SMALL} ${isNext ? 'text-next-muted' : 'text-muted'}`;
  const IconComp = ICONS[prayerKind(prayer.key)];

  // Only colours ease: a size that eases is measured half way, and the column is tightened too far.
  return (
    <div
      data-prayer-card
      // In the column the cards share its height, so it starts and ends level with the other column.
      className={`flex flex-grow items-center wide:max-h-[16vh] ${GAP} rounded-prayer ${SIDES} ${dense ? 'py-0' : 'py-[clamp(0.15rem,min(0.6vw,0.8vh),0.9rem)]'} border transition-colors ${
        isNext ? 'bg-next border-next-line text-next-ink pulse-glow' : 'bg-surface border-line text-ink'
      }`}
    >
      <div className={`${ICON} flex justify-center`}>
        {IconComp && (
          <IconComp size={20} strokeWidth={1.5} className={`w-[clamp(1rem,1.8vw,1.8rem)] h-[clamp(1rem,1.8vw,1.8rem)] ${isNext ? 'text-next-iqamah' : 'text-accent'}`} />
        )}
      </div>

      <p data-prayer-name className={`script-label ${NAME} whitespace-nowrap text-screen-name font-bold uppercase tracking-wider ${dense ? (tight ? 'leading-none' : 'leading-tight') : ''}`}>
        {prayerLabel(prayer.name)}
      </p>

      <div className='flex-1 text-center'>
        {!dense && !NO_ADHAN_KEYS.has(prayer.key) && <p className={label}>{t('Adhan')}</p>}
        <p className={`${figures} font-semibold`}>{twelveHour(prayer.time)}</p>
      </div>

      <div className='flex-1 text-center'>
        {prayer.iqamahTime ? (
          <>
            {!dense && <p className={label}>{t('Iqamah')}</p>}
            <p className={`${figures} font-semibold ${isNext ? 'text-next-iqamah' : 'text-iqamah'}`}>{twelveHour(prayer.iqamahTime)}</p>
          </>
        ) : !dense && (
          // Styled as the label it stands in for, so the card is as tall as the others in every language.
          <div className='invisible'>
            <p className={SMALL}>{t('Iqamah')}</p>
            <p className='text-screen-prayer-time max-[359px]:text-sm leading-tight whitespace-nowrap'>{t('00:00 AM')}</p>
          </div>
        )}
      </div>

      <div className={BADGE}>
        {isNext ? (
          <span className='script-label rounded-full border border-badge-line bg-badge px-[clamp(0.35rem,0.7vw,0.75rem)] py-0.5 text-screen-micro font-bold uppercase tracking-wider text-badge-ink'>
            {t('Next')}
          </span>
        ) : (
          <span className='text-screen-micro invisible px-2 py-0.5'>{t('Next')}</span>
        )}
      </div>
    </div>
  );
}
