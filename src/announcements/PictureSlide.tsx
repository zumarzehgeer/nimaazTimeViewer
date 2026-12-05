import type { Picture } from './pictures'
import { t } from '../i18n'

/** One picture announcement, taking the hadith's place for its turn. */
export function PictureSlide({ picture }: { picture: Picture }) {
  return (
    <figure className="card flex h-full min-h-0 flex-col overflow-hidden p-2">
      <img src={picture.image} alt={picture.caption || t('Picture announcement')} className="min-h-0 w-full flex-1 object-contain" />
      {picture.caption && (
        <figcaption dir="auto" className="pt-2 text-center text-screen-heading font-semibold text-ink">{picture.caption}</figcaption>
      )}
    </figure>
  )
}
