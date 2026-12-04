import type { Picture } from '../lib/pictures'
import { t } from '../i18n'

/** One picture announcement, taking the hadith's place for its turn. */
export function PictureSlide({ picture, isDark }: { picture: Picture; isDark: boolean }) {
  const d = isDark
  return (
    <figure className={`flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border p-2 ${d ? 'bg-[#132628]/80 border-[#11999e]/20' : 'bg-white/80 border-[#11999e]/15'}`}>
      <img src={picture.image} alt={picture.caption || t('Picture announcement')} className="min-h-0 w-full flex-1 object-contain" />
      {picture.caption && (
        <figcaption dir="auto" className={`pt-2 text-center text-[clamp(0.85rem,1.1vw,1.25rem)] font-semibold ${d ? 'text-[#f0ebe0]' : 'text-[#1a3035]'}`}>{picture.caption}</figcaption>
      )}
    </figure>
  )
}
