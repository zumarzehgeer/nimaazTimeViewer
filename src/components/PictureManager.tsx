import { useState } from 'react'
import { usePictures } from '../hooks/usePictures'
import { addPicture, removePicture } from '../lib/accountStore'
import { shrinkImage } from '../lib/pictureFile'
import { MAX_CAPTION_LENGTH, MAX_PICTURES } from '../lib/pictures'
import { formatEidDay as formatDay } from './EidSchedule'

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
      addPicture(uid, { image: await shrinkImage(file), caption: caption.trim(), until: until || undefined, createdAt: Date.now() },
        () => setError('The picture could not be saved.'))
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
        Up to {MAX_PICTURES} pictures, such as a poster. They take turns with the hadith and are saved as soon as you add or
        remove them. Do not upload pictures of people without their permission.
      </p>
      {pictures.length > 0 && (
        <ul className="flex flex-col gap-2 mb-3" aria-label="Pictures">
          {pictures.map((p) => (
            <li key={p.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 border text-xs ${rowBg}`}>
              <img src={p.image} alt="" className="h-10 w-14 rounded object-cover" />
              <span className="flex-1 min-w-0 break-words">
                {p.caption || 'No caption'}
                <span className={`block ${mutedText}`}>{p.until ? `Until ${formatDay(p.until)}` : 'Until removed'}</span>
              </span>
              <button type="button" aria-label={`Remove picture: ${p.caption || 'No caption'}`} onClick={() => removePicture(uid, p.id, () => setError('The picture could not be removed.'))} className="font-semibold text-red-500">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {pictures.length < MAX_PICTURES ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col">
            <span className={subLabelCls}>Caption (optional)</span>
            <input aria-label="Picture caption" dir="auto" value={caption} maxLength={MAX_CAPTION_LENGTH} onChange={(e) => setCaption(e.target.value)} className={inputCls} />
          </label>
          <label className="flex flex-col">
            <span className={subLabelCls}>Show until (optional)</span>
            <input type="date" aria-label="Picture last day" value={until} onChange={(e) => setUntil(e.target.value)} className={inputCls} />
          </label>
          <label className="col-span-2 text-xs">
            <span className={subLabelCls}>{busy ? 'Adding…' : 'Choose a picture to add'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Picture file"
              disabled={busy}
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void add(file) }}
              className="block w-full text-xs"
            />
          </label>
        </div>
      ) : <p className={`text-xs ${mutedText}`}>Remove a picture to add another.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
    </>
  )
}
