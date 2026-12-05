import { IconX, IconSpeakerphone } from '@tabler/icons-react'
import { deviceTimeZone } from '../../prayer-times/calculate'
import { EidSchedule } from '../../announcements/EidSchedule'
import { NoticeSchedule } from '../../announcements/NoticeSchedule'
import { PictureManager } from '../../announcements/PictureManager'
import { wallClock } from '../../prayer-times/time'
import { t } from '../../i18n'
import { SectionCard } from '../ui'
import type { DraftProps } from './types'
import { MAX_ANNOUNCEMENT_LENGTH, MAX_ANNOUNCEMENTS } from '../../types'

interface NoticesTabProps extends DraftProps {
  /** The announcement being typed, kept while other tabs are open. */
  announcementInput: string
  setAnnouncementInput: (text: string) => void
  accountUid?: string | null
}

/** Announcements, scheduled notices, pictures and Eid prayers. */
export function NoticesTab({ draft, setDraft, styles, announcementInput, setAnnouncementInput, accountUid }: NoticesTabProps) {
  const { d, inputCls, subLabelCls, mutedText, bodyText, rowBg } = styles
  const addAnnouncement = () => {
    const text = announcementInput.trim()
    if (!text || draft.announcements.length >= MAX_ANNOUNCEMENTS) return
    setDraft((prev) => ({ ...prev, announcements: [...prev.announcements, text] }))
    setAnnouncementInput('')
  }

  const removeAnnouncement = (index: number) => {
    setDraft((prev) => ({ ...prev, announcements: prev.announcements.filter((_, i) => i !== index) }))
  }

  return (
    <>
      <SectionCard title={t('Announcements')} isDark={d}>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={announcementInput}
            onChange={(e) => setAnnouncementInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addAnnouncement()}
            placeholder={t('Add announcement text...')}
            maxLength={MAX_ANNOUNCEMENT_LENGTH}
            className={inputCls}
          />
          <button onClick={addAnnouncement} className="px-4 py-2 bg-[#11999e] text-white text-sm font-medium rounded-lg hover:bg-[#0d7a7f] transition-colors flex-shrink-0">
            {t('Add')}
          </button>
        </div>
        {draft.announcements.length >= MAX_ANNOUNCEMENTS && <p role="status" className={`text-xs mb-2 ${mutedText}`}>{t('Remove an announcement to add another.')}</p>}
        {draft.announcements.length === 0 ? (
          <p className={`text-xs text-center py-4 italic ${mutedText}`}>{t('No announcements yet')}</p>
        ) : (
          <ul className="space-y-1.5 max-h-48 overflow-y-auto">
            {draft.announcements.map((a, i) => (
              <li key={i} className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg border ${rowBg} ${bodyText}`}>
                <IconSpeakerphone size={13} className="text-[#11999e] flex-shrink-0" />
                <span className="flex-1 truncate">{a}</span>
                <button onClick={() => removeAnnouncement(i)} aria-label={t('Remove announcement: {text}', { text: a })} className={`hover:text-red-400 transition-colors flex-shrink-0 ${mutedText}`}>
                  <IconX size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
      <SectionCard title={t('Scheduled and Janazah Notices')} isDark={d}>
        <NoticeSchedule
          notices={draft.scheduledNotices}
          onChange={(scheduledNotices) => setDraft((prev) => ({ ...prev, scheduledNotices }))}
          now={wallClock(new Date(), draft.timeZone ?? deviceTimeZone())}
          inputCls={inputCls}
          rowBg={rowBg}
          mutedText={mutedText}
          subLabelCls={subLabelCls}
        />
      </SectionCard>
      {accountUid && (
        <SectionCard title={t('Pictures')} isDark={d}>
          <PictureManager uid={accountUid} inputCls={inputCls} rowBg={rowBg} mutedText={mutedText} subLabelCls={subLabelCls} />
        </SectionCard>
      )}
      <SectionCard title={t('Eid Prayer')} isDark={d}>
        <EidSchedule
          announcements={draft.eidAnnouncements}
          onChange={(eidAnnouncements) => setDraft((prev) => ({ ...prev, eidAnnouncements }))}
          today={wallClock(new Date(), draft.timeZone ?? deviceTimeZone())}
          inputCls={inputCls}
          rowBg={rowBg}
          mutedText={mutedText}
          subLabelCls={subLabelCls}
        />
      </SectionCard>

    </>
  )
}
