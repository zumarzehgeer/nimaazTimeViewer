import { MAX_PICTURE_CHARS } from './pictures'
import { t } from '../i18n/index.ts'

const SIZES: [number, number][] = [[1600, 0.82], [1600, 0.65], [1280, 0.65], [1024, 0.6], [800, 0.55]]

/** Shrinks a chosen image to a JPEG small enough to store. Throws with a message to show. */
export async function shrinkImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(t('Choose a JPG, PNG or WebP picture.'))
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error(t('This picture could not be read.')) }
  try {
    for (const [side, quality] of SIZES) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d')
      if (!context) break
      context.fillStyle = '#fff' // JPEG has no transparency
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', quality)
      if (url.length <= MAX_PICTURE_CHARS) return url
    }
  } finally {
    bitmap.close()
  }
  throw new Error(t('This picture is too large. Try a smaller or simpler one.'))
}
