import { useState } from 'react'
import { IconLoader2, IconEye, IconEyeOff, IconBook } from '@tabler/icons-react'
import { fetchHadith } from '../../display/hadith'
import { hadithErrorMessage } from '../../display/hadithError'
import type { HadithCollection, DisplayHadith } from '../../types'
import { COLLECTION_LABELS, COLLECTION_COUNTS } from '../../types'
import { t } from '../../i18n'
import { tRich } from '../../i18n/rich'
import { SectionCard, Toggle } from '../ui'
import type { DraftProps } from './types'

/** Whether hadith show, from which collections, and a pinned one. */
export function HadithTab({ draft, setDraft, styles }: DraftProps) {
  const { d, inputCls, subLabelCls, mutedText, bodyText } = styles
  const [showApiKey, setShowApiKey] = useState(false)
  const [collectionsError, setCollectionsError] = useState<string | null>(null)
  const [pinCollection, setPinCollection] = useState<HadithCollection>(
    draft.hadith.pinnedHadith?.collection ?? 'sahih-bukhari'
  )
  const [pinNumber, setPinNumber] = useState<string>(
    draft.hadith.pinnedHadith?.hadithNumber?.toString() ?? ''
  )
  const [pinPreview, setPinPreview] = useState<DisplayHadith | null>(null)
  const [pinLoading, setPinLoading] = useState(false)
  const [pinError, setPinError] = useState<string | null>(null)

  const handleFetchPreview = async () => {
    const n = parseInt(pinNumber)
    const max = COLLECTION_COUNTS[pinCollection]
    if (!n || n < 1 || n > max) { setPinError(t('Enter a number between 1 and {max}', { max })); return }
    if (!draft.hadith.hadithApiKey) { setPinError(t('API key required')); return }
    setPinError(null)
    setPinLoading(true)
    try {
      const result = await fetchHadith(pinCollection, n, draft.hadith.hadithApiKey)
      setPinPreview(result)
    } catch (err) {
      setPinError(hadithErrorMessage(err))
    } finally {
      setPinLoading(false)
    }
  }

  const handlePinSave = () => {
    const n = parseInt(pinNumber)
    if (!n || n < 1) return
    setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, pinnedHadith: { collection: pinCollection, hadithNumber: n } } }))
    setPinPreview(null)
  }

  const handlePinClear = () => {
    setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, pinnedHadith: null } }))
    setPinPreview(null)
    setPinError(null)
  }

  return (
    <>
      {/* Enable toggle */}
      <div className={`rounded-xl border shadow-sm p-4 flex items-center justify-between transition-colors ${d ? 'bg-[#1a3538]/40 border-[#11999e]/15' : 'bg-white/60 border-[#11999e]/10'}`}>
        <div>
          <span className="text-xs font-bold text-[#11999e] uppercase tracking-widest block mb-0.5">{t('Daily Hadith')}</span>
          <p className={`text-xs ${mutedText}`}>{t('Show a rotating hadith on the display')}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs ${mutedText}`}>{draft.hadith.enabled ? t('On') : t('Off')}</span>
          <Toggle checked={draft.hadith.enabled} onChange={(v) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, enabled: v } }))} />
        </div>
      </div>

      {draft.hadith.enabled && (
        <>
          <SectionCard title={t('Display Options')} isDark={d}>
            <div className="flex items-center justify-between py-1">
              <div>
                <span className={`text-sm font-medium ${bodyText}`}>{t('Show Arabic Text')}</span>
                <p className={`text-xs mt-0.5 ${mutedText}`}>{t('Display original Arabic alongside translation')}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs ${mutedText}`}>{draft.hadith.showArabic ? t('On') : t('Off')}</span>
                <Toggle checked={draft.hadith.showArabic} onChange={(v) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, showArabic: v } }))} />
              </div>
            </div>
          </SectionCard>

          <SectionCard title={t('API Configuration')} isDark={d}>
            <div className="space-y-4">
              <div>
                <span className={subLabelCls}>{t('API Key')}</span>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={draft.hadith.hadithApiKey}
                    onChange={(e) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, hadithApiKey: e.target.value } }))}
                    placeholder={t('Paste your hadithapi.com key...')}
                    className={`${inputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((v) => !v)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 hover:text-[#11999e] transition-colors ${mutedText}`}
                  >
                    {showApiKey ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
                <p className={`mt-1.5 text-xs ${mutedText}`}>
                  {tRich('Free key at {site}', { site: <a href="https://hadithapi.com" target="_blank" rel="noreferrer" className="text-[#11999e] hover:underline font-medium">
                    hadithapi.com ↗
                  </a> })}
                </p>
              </div>
              <div>
                <span className={subLabelCls}>{t('Rotation Interval')}</span>
                <select
                  value={draft.hadith.rotationIntervalMinutes}
                  onChange={(e) => setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, rotationIntervalMinutes: parseInt(e.target.value) } }))}
                  className={`${inputCls} cursor-pointer`}
                >
                  <option value={15}>{t('Every 15 minutes')}</option>
                  <option value={30}>{t('Every 30 minutes')}</option>
                  <option value={45}>{t('Every 45 minutes')}</option>
                  <option value={60}>{t('Every hour')}</option>
                </select>
              </div>
            </div>
          </SectionCard>

          <SectionCard title={t('Pin Specific Hadith')} isDark={d} action={
            draft.hadith.pinnedHadith ? (
              <button onClick={handlePinClear} className="text-xs text-red-400 hover:text-red-500 font-medium transition-colors">{t('Clear pin')}</button>
            ) : undefined
          }>
            {draft.hadith.pinnedHadith && (
              <div className="mb-3 flex items-center gap-2 bg-[#11999e]/8 rounded-lg px-3 py-2 border border-[#11999e]/15">
                <IconBook size={13} className="text-[#11999e]" />
                <p className="text-xs text-[#11999e] font-medium">
                  {t('Pinned: {collection} #{number}', { collection: COLLECTION_LABELS[draft.hadith.pinnedHadith.collection], number: draft.hadith.pinnedHadith.hadithNumber })}
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-2 mb-2">
              <select
                value={pinCollection}
                onChange={(e) => { setPinCollection(e.target.value as HadithCollection); setPinPreview(null); setPinError(null) }}
                className={`flex-1 px-2 py-1.5 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#11999e]/30 cursor-pointer transition-colors ${d ? 'border-[#11999e]/20 bg-[#0d1e20] text-[#f0ebe0]' : 'border-[#11999e]/20 bg-white/70 text-[#3c3c3c]'}`}
              >
                {(Object.entries(COLLECTION_LABELS) as [HadithCollection, string][]).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={COLLECTION_COUNTS[pinCollection]}
                value={pinNumber}
                onChange={(e) => { setPinNumber(e.target.value); setPinPreview(null); setPinError(null) }}
                placeholder={`1–${COLLECTION_COUNTS[pinCollection]}`}
                className={`w-24 px-2 py-1.5 border rounded-lg text-xs text-center focus:outline-none focus:ring-2 focus:ring-[#11999e]/30 transition-colors ${d ? 'border-[#11999e]/20 bg-[#0d1e20] text-[#f0ebe0]' : 'border-[#11999e]/20 bg-white/70 text-[#3c3c3c]'}`}
              />
              <button
                onClick={handleFetchPreview}
                disabled={pinLoading}
                className="px-3 py-1.5 bg-[#11999e]/8 border border-[#11999e]/20 hover:bg-[#11999e]/15 text-[#11999e] text-xs rounded-lg disabled:opacity-50 whitespace-nowrap flex items-center gap-1.5 font-medium transition-colors"
              >
                {pinLoading ? <IconLoader2 size={13} className="animate-spin" /> : null}
                {t('Preview')}
              </button>
            </div>
            {pinError && <p className="text-xs text-red-400 mb-2">{pinError}</p>}
            {pinPreview && (
              <div className={`rounded-xl p-3 mb-2 border border-[#11999e]/15 transition-colors ${d ? 'bg-[#0d1e20]' : 'bg-[#FFF8F0]'}`}>
                <p className="text-xs text-[#11999e] font-semibold mb-1">{pinPreview.source} #{pinPreview.number}</p>
                <p className={`text-xs line-clamp-3 leading-relaxed ${d ? 'text-[#f0ebe0]/70' : 'text-[#3c3c3c]/70'}`}>{pinPreview.english}</p>
                <button onClick={handlePinSave} className="mt-2.5 px-3 py-1.5 bg-[#11999e] text-white text-xs rounded-lg hover:bg-[#0d7a7f] font-medium transition-colors">
                  {t('Pin this hadith')}
                </button>
              </div>
            )}
            <p className={`text-xs leading-relaxed ${d ? 'text-[#7ba8ac]/70' : 'text-[#3c3c3c]/35'}`}>{t('When pinned, rotation pauses and this hadith always shows.')}</p>
          </SectionCard>

          <SectionCard title={t('Enabled Collections')} isDark={d}>
            <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-1.5">
              {(Object.entries(COLLECTION_LABELS) as [HadithCollection, string][]).map(([key, label]) => {
                const isChecked = draft.hadith.enabledCollections.includes(key)
                return (
                  <label
                    key={key}
                    className={`flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border transition-all ${
                      isChecked
                        ? d ? 'border-[#11999e]/40 bg-[#11999e]/15 text-[#11999e]' : 'border-[#11999e]/30 bg-[#11999e]/8 text-[#11999e]'
                        : d ? 'border-[#11999e]/10 bg-[#0d1e20]/50 text-[#7ba8ac] hover:border-[#11999e]/20' : 'border-[#3c3c3c]/10 bg-white/50 text-[#3c3c3c]/50 hover:border-[#11999e]/15'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...draft.hadith.enabledCollections, key]
                          : draft.hadith.enabledCollections.filter((c) => c !== key)
                        if (next.length === 0) { setCollectionsError(t('At least one collection must be enabled')); return }
                        setCollectionsError(null)
                        setDraft((prev) => ({ ...prev, hadith: { ...prev.hadith, enabledCollections: next } }))
                      }}
                      className="w-3.5 h-3.5 rounded accent-[#11999e] flex-shrink-0"
                    />
                    <span className="truncate text-xs font-medium">{label}</span>
                  </label>
                )
              })}
            </div>
            {collectionsError && <p className="mt-2 text-xs text-red-400">{collectionsError}</p>}
          </SectionCard>
        </>
      )}

    </>
  )
}
