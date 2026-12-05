import type { PrayerEntry } from "../types";
import { prayerLabel, t } from "../i18n";

interface CountdownProps {
  nextPrayer: PrayerEntry | null;
  countdown: string;
  isTomorrow?: boolean;
}

const card = "card rounded-prayer px-[clamp(1.5rem,2vw,3rem)] py-[clamp(0.35rem,min(1.5vw,1.8vh),1.5rem)] text-center";

export function Countdown({ nextPrayer, countdown, isTomorrow }: CountdownProps) {
  if (!nextPrayer) {
    return (
      <div className={card}>
        <p className="text-screen-body text-accent-ink">{t('All prayers completed for today')}</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-between ${card}`}>
      <p className="script-label text-screen-small font-medium uppercase tracking-widest text-muted">
        {isTomorrow ? t("Next Prayer · Tomorrow") : t("Next Prayer")}
      </p>
      <p className="script-label text-screen-heading font-bold uppercase tracking-wider mt-0.5 text-heritage">
        {prayerLabel(nextPrayer.name)}
      </p>
      <p className="text-screen-countdown font-bold tracking-tight leading-tight tabular-nums text-ink">
        {countdown}
      </p>
    </div>
  );
}
