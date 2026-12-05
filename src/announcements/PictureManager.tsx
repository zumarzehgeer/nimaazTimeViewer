import { useState } from 'react'
import { usePictures } from './usePictures'
import { addPicture, freePictureSlot, removePicture } from '../cloud/accountStore'
import { shrinkImage } from './pictureFile'
import { MAX_CAPTION_LENGTH, MAX_PICTURES } from './pictures'
import { formatDay } from '../shared/format'
import { t } from '../i18n'

interface PictureManagerProps {
  uid: string
  inputCls: string
  rowBg: string
  mutedText: string
  subLabelCls: string
}

/** Settings → Notices: picture announcements. They are saved at once, apart from other settings. */
export function PictureManager({ uid, inputCls, rowBg, mutedText, subLabelCls }: PictureManagerProps) {
  const pictures = usePictures(uid)
  const [caption, setCaption] = useState('')
  const [until, setUntil] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const add = async (file: File) => {
    setBusy(true)
    setError(null)
    try {
      const image = await shrinkImage(file)
      let id: string | null
      try {
        id = await freePictureSlot(uid)
      } catch (err) {
        console.error('Could not look for a free picture place', err)
        setError(t('Connect to the internet to add a picture.'))
        return
      }
      if (!id) { setError(t('Remove a picture to add another.')); return }
      addPicture(uid, { id, image, caption: caption.trim(), until: until || undefined, createdAt: Date.now() },
        () => setError(t('The picture could not be saved.')))
      setCaption('')
      setUntil('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <p className={`text-xs -mt-1 mb-3 ${mutedText}`}>
        {t('Up to {max} pictures, such as a poster. They take turns with the hadith and are saved as soon as you add or remove them. Do not upload pictures of people without their permission.', { max: MAX_PICTURES })}
      </p>
      {pictures.length > 0 && (
        <ul className="flex flex-col gap-2 mb-3" aria-label={t('Pictures')}>
          {pictures.map((p) => (
            <li key={p.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 border text-xs ${rowBg}`}>
              <img src={p.image} alt="" className="h-10 w-14 rounded object-cover" />
              <span className="flex-1 min-w-0 break-words">
                {p.caption || t('No caption')}
                <span className={`block ${mutedText}`}>{p.until ? t('Until {date}', { date: formatDay(p.until) }) : t('Until removed')}</span>
              </span>
              <button type="button" aria-label={t('Remove picture: {caption}', { caption: p.caption || t('No caption') })} onClick={() => removePicture(uid, p.id, () => setError(t('The picture could not be removed.')))} className="font-semibold text-danger-ink">
                {t('Remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
      {pictures.length < MAX_PICTURES ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col">
            <span className={subLabelCls}>{t('Caption (optional)')}</span>
            <input aria-label={t('Picture caption')} dir="auto" value={caption} maxLength={MAX_CAPTION_LENGTH} onChange={(e) => setCaption(e.target.value)} className={inputCls} />
          </label>
          <label className="flex flex-col">
            <span className={subLabelCls}>{t('Show until (optional)')}</span>
            <input type="date" aria-label={t('Picture last day')} value={until} onChange={(e) => setUntil(e.target.value)} className={inputCls} />
          </label>
          <label className="col-span-2 text-xs">
            <span className={subLabelCls}>{busy ? t('Adding…') : t('Choose a picture to add')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={t('Picture file')}
              disabled={busy}
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void add(file) }}
              className="block w-full text-xs"
            />
          </label>
        </div>
      ) : <p className={`text-xs ${mutedText}`}>{t('Remove a picture to add another.')}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-danger-ink">{error}</p>}
    </>
  )
}
