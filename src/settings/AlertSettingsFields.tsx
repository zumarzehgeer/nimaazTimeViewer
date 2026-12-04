import { MAX_ADHAN_MINUTES, MAX_SILENCE_MINUTES } from '../display/alerts'
import type { AlertSettings } from '../types'
import { t } from '../i18n'
import { NumberInput } from './NumberInput'

interface AlertSettingsFieldsProps {
  alerts: AlertSettings
  onChange: (alerts: AlertSettings) => void
  inlineInput: string
  mutedText: string
}

/** Settings → Prayers: the full-screen adhan, iqamah countdown and silence messages. */
export function AlertSettingsFields({ alerts, onChange, inlineInput, mutedText }: AlertSettingsFieldsProps) {
  const minutes = (label: string, key: 'adhanMinutes' | 'silenceMinutes', max: number) => (
    <label className="flex items-center justify-between gap-3 text-xs">
      <span>{label}</span>
      <NumberInput
        min={0}
        max={max}
        value={alerts[key]}
        onValue={(entered) => onChange({ ...alerts, [key]: Math.max(0, Math.min(max, entered)) })}
        className={`${inlineInput} w-16 text-center`}
      />
    </label>
  )
  return (
    <div className="flex flex-col gap-3">
      <p className={`text-xs -mt-1 ${mutedText}`}>
        {t("At each adhan the screen shows the prayer's name, then counts down to the iqamah, then asks people to silence their phones. A button puts it away until the next prayer.")}
      </p>
      <label className="flex items-center gap-2 text-xs font-semibold">
        <input type="checkbox" checked={alerts.enabled} onChange={(e) => onChange({ ...alerts, enabled: e.target.checked })} className="h-4 w-4 accent-[#11999e]" />
        {t('Show full-screen messages around each prayer')}
      </label>
      {alerts.enabled && (
        <>
          {minutes(t('Minutes the adhan message stays'), 'adhanMinutes', MAX_ADHAN_MINUTES)}
          {minutes(t('Minutes the silence message stays'), 'silenceMinutes', MAX_SILENCE_MINUTES)}
        </>
      )}
    </div>
  )
}
