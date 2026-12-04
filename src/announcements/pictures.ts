import { dayKey } from '../prayer-times/prayers.ts'
import { DAY_KEY } from '../shared/clock.ts'

export const MAX_PICTURES = 5
/** Length of the stored data URL; a Firestore document holds up to 1 MB. */
export const MAX_PICTURE_CHARS = 350_000
export const MAX_CAPTION_LENGTH = 100
export const SLIDE_MS = 20_000

/** The first free numbered place for a new picture, or null when all are taken. The rules allow only these names. */
export function freePicturePlace(pictures: { id: string }[]) {
  const taken = new Set(pictures.map((p) => p.id))
  for (let i = 1; i <= MAX_PICTURES; i++) if (!taken.has(`picture-${i}`)) return `picture-${i}`
  return null
}

export interface Picture {
  id: string
  /** a JPEG data URL */
  image: string
  caption: string
  /** "yyyy-MM-dd", last day shown; absent: until removed */
  until?: string
  createdAt: number
}

/** A stored picture document, or null if it is not one this app can show. */
export function cleanPicture(id: string, stored: unknown): Picture | null {
  if (!stored || typeof stored !== 'object') return null
  const { image, caption, until, createdAt } = stored as Record<string, unknown>
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,') || image.length > MAX_PICTURE_CHARS) return null
  const picture: Picture = {
    id, image,
    caption: typeof caption === 'string' ? caption.slice(0, MAX_CAPTION_LENGTH) : '',
    createdAt: typeof createdAt === 'number' ? createdAt : 0,
  }
  if (typeof until === 'string' && DAY_KEY.test(until)) picture.until = until
  return picture
}

export function activePictures(pictures: Picture[], date: Date) {
  const today = dayKey(date)
  return pictures.filter((p) => !p.until || p.until >= today).sort((a, b) => a.createdAt - b.createdAt)
}

/** The picture to show at this moment, or null when it is the hadith's turn (or there are none). */
export function currentPicture(pictures: Picture[], hadithShown: boolean, ms: number): Picture | null {
  if (pictures.length === 0) return null
  const slot = Math.floor(ms / SLIDE_MS) % (pictures.length + (hadithShown ? 1 : 0))
  return pictures[slot] ?? null
}
