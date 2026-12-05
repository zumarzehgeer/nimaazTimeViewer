import { useRef, useEffect } from 'react'
import type { DisplayHadith } from '../types'
import { isRtl, ltr, t } from '../i18n'
import { useReducedMotion } from '../shared/useReducedMotion'

const STEP_MS = 8_000

/** Where the scrolling had got to: a picture takes the card's place for a while, then it returns. */
let reached = { hadith: '', at: 0 }

interface HadithCardProps {
  hadith: DisplayHadith | null
  loading: boolean
  isTransitioning: boolean
  showArabic: boolean
}

export function HadithCard({ hadith, loading, isTransitioning, showArabic }: HadithCardProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let stopped = false
    let scrollStarted = false

    const clearLoop = () => {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null }
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
    }

    // Without movement, a long hadith turns its pages instead of gliding.
    if (still) {
      el.scrollTop = 0
      const pages = setInterval(() => {
        const end = el.scrollHeight - el.clientHeight
        el.scrollTop = el.scrollTop >= end - 1 ? 0 : el.scrollTop + el.clientHeight * 0.8
      }, STEP_MS)
      return () => clearInterval(pages)
    }

    const id = `${hadith?.source}#${hadith?.number}`

    const startScroll = () => {
      clearLoop()
      if (stopped) return

      el.scrollTop = 0
      const overflow = el.scrollHeight - el.clientHeight
      if (overflow <= 0) return

      scrollStarted = true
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

    const ro = new ResizeObserver(() => {
      if (!scrollStarted) startScroll()
    })
    ro.observe(el)

    return () => {
      stopped = true
      clearLoop()
      ro.disconnect()
    }
  }, [hadith, still])

  if (loading && !hadith) {
    return (
      <div className="card animate-pulse px-[clamp(0.75rem,1.5vw,1.5rem)] py-[clamp(0.5rem,1vw,1rem)]">
        <div className="h-3 rounded w-1/3 mb-3 bg-tint" />
        <div className="h-3 rounded w-3/4 mb-2 ml-auto bg-tint" />
        <div className="h-3 rounded w-full mb-1 bg-tint" />
        <div className="h-3 rounded w-5/6 mb-1 bg-tint" />
        <div className="h-3 rounded w-4/6 bg-tint" />
      </div>
    )
  }

  if (!hadith?.english) return null

  return (
    <div
      className={`card px-[clamp(0.75rem,1.5vw,1.5rem)] py-[clamp(0.5rem,1vw,1rem)] transition-opacity duration-300 max-h-full min-h-0 flex flex-col ${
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

      <div ref={containerRef} className='flex-1 min-h-0 overflow-y-scroll' style={{ scrollbarWidth: 'none' }}>
        {showArabic && hadith.arabic && (
          <p
            className='text-right text-screen-heading leading-loose mb-2 text-ink'
            dir='rtl'
            lang='ar'
            style={{ fontFamily: "'Noto Naskh Arabic', 'Traditional Arabic', serif" }}
          >
            {hadith.arabic}
          </p>
        )}
        <p dir='ltr' lang='en' className='text-screen-body leading-relaxed text-justify text-ink'>
          {hadith.english}
        </p>
      </div>
    </div>
  )
}
