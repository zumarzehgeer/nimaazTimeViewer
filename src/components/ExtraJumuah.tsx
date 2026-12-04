import { IconX } from '@tabler/icons-react'
import { MAX_EXTRA_JUMUAH, type JumuahJamaat } from '../types'
import { t } from '../i18n'

interface ExtraJumuahProps {
  jamaats: JumuahJamaat[]
  onChange: (jamaats: JumuahJamaat[]) => void
  inlineInput: string
  rowBg: string
  mutedText: string
}

/** Settings → Prayers → Jumu'ah: further Friday congregations, each with its own times. */
export function ExtraJumuah({ jamaats, onChange, inlineInput, rowBg, mutedText }: ExtraJumuahProps) {
  const set = (id: string, field: 'adhan' | 'iqamah', value: string) => {
    if (value) onChange(jamaats.map((j) => (j.id === id ? { ...j, [field]: value } : j)))
  }
  return (
    <>
      {jamaats.map((jamaat, i) => (
        <fieldset key={jamaat.id} className={`flex flex-wrap items-center gap-3 rounded-lg px-3 py-2.5 border ${rowBg}`}>
          <legend className="sr-only">{t("Additional Jumu'ah {number}", { number: i + 1 })}</legend>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#11999e]">
            {t('Adhan')}
            <input type="time" aria-label={t("Additional Jumu'ah {number} adhan", { number: i + 1 })} value={jamaat.adhan} onChange={(e) => set(jamaat.id, 'adhan', e.target.value)} className={inlineInput} />
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#11999e]">
            {t('Iqamah')}
            <input type="time" aria-label={t("Additional Jumu'ah {number} iqamah", { number: i + 1 })} value={jamaat.iqamah} onChange={(e) => set(jamaat.id, 'iqamah', e.target.value)} className={inlineInput} />
          </label>
          <button type="button" aria-label={t("Remove additional Jumu'ah {number}", { number: i + 1 })} onClick={() => onChange(jamaats.filter((j) => j.id !== jamaat.id))} className={`ml-auto p-1 rounded ${mutedText} hover:text-red-500`}>
            <IconX size={13} />
          </button>
        </fieldset>
      ))}
      {jamaats.length < MAX_EXTRA_JUMUAH && (
        <button
          type="button"
          onClick={() => onChange([...jamaats, { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, adhan: '14:00', iqamah: '14:15' }])}
          className="self-start px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#11999e]/40 text-[#11999e] hover:bg-[#11999e]/10"
        >
          {t("Add another Jumu'ah")}
        </button>
      )}
    </>
  )
}
