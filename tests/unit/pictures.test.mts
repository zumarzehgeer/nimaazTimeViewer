import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activePictures, cleanPicture, currentPicture, MAX_PICTURE_CHARS, SLIDE_MS, freePicturePlace } from '../../src/announcements/pictures.ts'

const image = 'data:image/jpeg;base64,AAAA'
const picture = (id: string, createdAt: number, until?: string) => ({ id, image, caption: '', createdAt, until })

test('only small JPEG data URLs are shown', () => {
  assert.ok(cleanPicture('a', { image, caption: 'Poster', createdAt: 1 }))
  for (const bad of [null, {}, { image: 'https://x.test/a.jpg' }, { image: 'data:image/svg+xml;base64,AA' }, { image: image + 'A'.repeat(MAX_PICTURE_CHARS) }]) {
    assert.equal(cleanPicture('a', bad), null)
  }
})

test('pictures show through their last day, oldest first, taking turns with the hadith', () => {
  const list = [picture('b', 2), picture('a', 1, '2026-12-04'), picture('c', 3, '2026-12-03')]
  const shown = activePictures(list, new Date(2026, 11, 4))
  assert.deepEqual(shown.map((p) => p.id), ['a', 'b'])
  const turns = (hadith: boolean) => [0, 1, 2, 3].map((i) => currentPicture(shown, hadith, i * SLIDE_MS)?.id ?? '-').join('')
  assert.equal(turns(false), 'abab')
  assert.equal(turns(true), 'ab-a')
  assert.equal(currentPicture([], true, 0), null)
})

test('a new picture takes the first free numbered place', () => {
  assert.equal(freePicturePlace([]), 'picture-1')
  assert.equal(freePicturePlace([{ id: 'picture-1' }, { id: 'an-old-random-id' }, { id: 'picture-3' }]), 'picture-2')
  assert.equal(freePicturePlace([1, 2, 3, 4, 5].map((n) => ({ id: `picture-${n}` }))), null)
})
