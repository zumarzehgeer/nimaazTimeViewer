import { useRef, useLayoutEffect } from 'react'
import type { DisplayHadith } from '../types'
import { isRtl, ltr, t } from '../i18n'
import { useReducedMotion } from '../shared/useReducedMotion'

const STEP_MS = 8_000
/** How far the text may grow beyond its usual size on a mosque screen. */
const MOST_GROWTH_PERCENT = 50

/** Where the scrolling had got to: a picture takes the card's place for a while, then it returns. */
let reached = { hadith: '', at: 0 }

/**
 * The largest text, in steps of 2%, that shows the whole hadith. One too long even at the usual size
 * scrolls. Found by halving, since each try costs a layout: about 7 tries rather than 26.
 */
function fitText(card: HTMLElement, box: HTMLElement) {
  const fitsAt = (step: number) => {
    card.style.setProperty('--hadith-scale', String(1 + (step * 2) / 100))
    return box.scrollHeight <= box.clientHeight + 1
  }
  let fits = 0, tooBig = MOST_GROWTH_PERCENT / 2
  if (fitsAt(tooBig)) return
  while (tooBig - fits > 1) {
    const middle = Math.floor((fits + tooBig) / 2)
    if (fitsAt(middle)) fits = middle
    else tooBig = middle
  }
  fitsAt(fits)
}

interface HadithCardProps {
  hadith: DisplayHadith | null
  loading: boolean
  isTransitioning: boolean
  showArabic: boolean
}

export function HadithCard({ hadith, loading, isTransitioning, showArabic }: HadithCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const still = useReducedMotion()

  useLayoutEffect(() => {
    const card = cardRef.current
    const el = containerRef.current
    if (!card || !el) return

    let stopped = false
    let lastOverflow: number | null = null
    let frame = 0
    let pages: ReturnType<typeof setInterval> | undefined
    const id = `${hadith?.source}#${hadith?.number}`

    const clearLoop = () => {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null }
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
      clearInterval(pages)
    }

    // Without movement, a long hadith turns its pages instead of gliding.
    const turnPages = () => {
      pages = setInterval(() => {
        const end = el.scrollHeight - el.clientHeight
        el.scrollTop = el.scrollTop >= end - 1 ? 0 : el.scrollTop + el.clientHeight * 0.8
      }, STEP_MS)
    }

    const glide = (overflow: number) => {
      const pxPerSecond = 16
      let position = reached.hadith === id && reached.at < overflow ? reached.at : 0
      el.scrollTop = position
      let lastTime: number | null = null

      const tick = (timestamp: number) => {
        if (stopped) return
        if (lastTime === null) { lastTime = timestamp }
        const delta = (timestamp - lastTime) / 1000
        lastTime = timestamp

        position += pxPerSecond * delta
        if (position >= overflow) {
          position = overflow
          el.scrollTop = position
          timerRef.current = setTimeout(() => {
            if (stopped) return
            position = 0
            el.scrollTop = 0
            lastTime = null
            timerRef.current = setTimeout(() => {
              if (stopped) return
              rafRef.current = requestAnimationFrame(tick)
            }, 4000)
          }, 6000)
          return
        }
        el.scrollTop = position
        reached = { hadith: id, at: position }
        rafRef.current = requestAnimationFrame(tick)
      }

      timerRef.current = setTimeout(() => {
        if (stopped) return
        rafRef.current = requestAnimationFrame(tick)
      }, 4000)
    }

    // While more text waits below, the last line fades: the hadith reads as continuing, not cut off.
    const markMore = () => el.toggleAttribute('data-more', el.scrollTop < el.scrollHeight - el.clientHeight - 1)
    el.addEventListener('scroll', markMore, { passive: true })

    const fitAndScroll = () => {
      fitText(card, el)
      const overflow = el.scrollHeight - el.clientHeight
      markMore()
      if (overflow === lastOverflow) return
      lastOverflow = overflow
      clearLoop()
      el.scrollTop = 0
      // A pixel is rounding, not text to scroll to.
      if (overflow <= 1) return
      if (still) turnPages()
      else glide(overflow)
    }

    // A frame later: changing the text size inside the observer itself would make the browser complain.
    const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fitAndScroll) }
    const ro = new ResizeObserver(later)
    ro.observe(card)
    for (const text of el.children) ro.observe(text)
    // The Arabic font may arrive after the text.
    document.fonts?.addEventListener?.('loadingdone', later)
    fitAndScroll()

    return () => {
      stopped = true
      el.removeEventListener('scroll', markMore)
      clearLoop()
      cancelAnimationFrame(frame)
      ro.disconnect()
      document.fonts?.removeEventListener?.('loadingdone', later)
    }
  }, [hadith, still, showArabic])

  if (loading && !hadith) {
    return (
      <div className="card animate-pulse wide:h-full wide:flex wide:flex-col wide:justify-center wide:bg-transparent wide:border-transparent px-[clamp(0.75rem,1.5vw,1.5rem)] py-[clamp(0.5rem,1vw,1rem)]">
        <div className="h-3 rounded w-1/3 mb-3 bg-tint" />
        <div className="h-3 rounded w-3/4 mb-2 ml-auto bg-tint" />
        <div className="h-3 rounded w-full mb-1 bg-tint" />
        <div className="h-3 rounded w-5/6 mb-1 bg-tint" />
        <div className="h-3 rounded w-4/6 bg-tint" />
      </div>
    )
  }

  if (!hadith?.english) return null

  // On a mosque screen the hadith stands on the background itself, centred; on a phone it keeps a card.
  return (
    <div
      ref={cardRef}
      className={`card wide:bg-transparent wide:border-transparent wide:text-center px-[clamp(0.75rem,1.5vw,1.5rem)] py-[clamp(0.5rem,1vw,1rem)] transition-opacity duration-300 max-h-full wide:h-full min-h-0 flex flex-col justify-center ${
        isTransitioning ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className='flex-shrink-0 mb-2'>
        <p className='text-screen-small text-accent-ink font-semibold uppercase tracking-widest'>
          {t('Hadith')}
        </p>
        <p className='text-screen-small font-medium text-heritage'>
          <bdi dir='ltr'>{hadith.source} · #{hadith.number}</bdi>
          {hadith.chapter && <> · <bdi dir={isRtl ? 'rtl' : 'ltr'}>{t('Book of {chapter}', { chapter: ltr(hadith.chapter) })}</bdi></>}
        </p>
      </div>

      <div ref={containerRef} className='min-h-0 overflow-y-scroll' style={{ scrollbarWidth: 'none' }}>
        {showArabic && hadith.arabic && (
          <>
            <p
              className='hadith-arabic text-right wide:text-center leading-loose mb-2 text-ink'
              dir='rtl'
              lang='ar'
              style={{ fontFamily: "'Noto Naskh Arabic', 'Traditional Arabic', serif" }}
            >
              {hadith.arabic}
            </p>
            <div aria-hidden='true' className='hidden wide:block w-24 h-0.5 mx-auto my-[clamp(0.5rem,2vh,1.25rem)] bg-heritage' />
          </>
        )}
        <p dir='ltr' lang='en' className='hadith-english leading-relaxed text-justify wide:text-center wide:max-w-[62ch] wide:mx-auto text-ink'>
          {hadith.english}
        </p>
      </div>
    </div>
  )
}
