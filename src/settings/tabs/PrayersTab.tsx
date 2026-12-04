import { PrayerTimesSections } from './PrayerTimesSections'
import { IqamahSections } from './IqamahSections'
import { RamadanSection } from './RamadanSection'
import { deviceTimeZone } from '../../prayer-times/calculate'
import { IqamahSchedule } from '../IqamahSchedule'
import { AlertSettingsFields } from '../AlertSettingsFields'
import { wallClock } from '../../prayer-times/time'
import { t } from '../../i18n'
import { SectionCard } from '../ui'
import type { DraftProps } from './types'

/** Prayer and iqamah times. */
export function PrayersTab({ draft, setDraft, styles }: DraftProps) {
  const { d, inputCls, subLabelCls, mutedText, rowBg, inlineInput } = styles
  return (
    <>
      <PrayerTimesSections draft={draft} setDraft={setDraft} styles={styles} />
      <IqamahSections draft={draft} setDraft={setDraft} styles={styles} />

      <SectionCard title={t('Full-Screen Prayer Messages')} isDark={d}>
        <AlertSettingsFields
          alerts={draft.alerts}
          onChange={(alerts) => setDraft((prev) => ({ ...prev, alerts }))}
          inlineInput={inlineInput}
          mutedText={mutedText}
        />
      </SectionCard>

      <SectionCard title={t('Scheduled Iqamah Changes')} isDark={d}>
        <IqamahSchedule
          changes={draft.iqamahChanges}
          onChange={(iqamahChanges) => setDraft((prev) => ({ ...prev, iqamahChanges }))}
          today={wallClock(new Date(), draft.timeZone ?? deviceTimeZone())}
          inputCls={inputCls}
          inlineInput={inlineInput}
          rowBg={rowBg}
          mutedText={mutedText}
          subLabelCls={subLabelCls}
        />
      </SectionCard>

      <RamadanSection draft={draft} setDraft={setDraft} styles={styles} />
    </>
  )
}
