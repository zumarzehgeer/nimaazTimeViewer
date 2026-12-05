import { useEffect, useState } from 'react'
import { IconSpeakerphone } from '@tabler/icons-react'
import { tickerSeconds } from './ticker'
import { useReducedMotion } from '../shared/useReducedMotion'

const STILL_MS = 8_000

function Notice({ text }: { text: string }) {
  return (
    <span className="mx-[clamp(0.5rem,1.5vw,1.5rem)] inline-flex min-w-0 items-center gap-2 rounded-full border border-line bg-surface px-[clamp(0.6rem,1vw,1rem)] py-[clamp(0.15rem,0.3vw,0.3rem)]">
      <IconSpeakerphone size={13} className="flex-shrink-0 text-accent" strokeWidth={1.75} />
      <span dir="auto" className="truncate text-screen-body font-medium tracking-wide text-ink">{text}</span>
    </span>
  )
}

export function AnnouncementTicker({ announcements }: { announcements: string[] }) {
  const still = useReducedMotion()
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!still) return
    const timer = setInterval(() => setTurn((n) => n + 1), STILL_MS)
    return () => clearInterval(timer)
  }, [still])
  if (announcements.length === 0) return null

  return (
    <div dir="ltr" className="fixed bottom-0 left-0 right-0 z-40 overflow-hidden border-t border-line bg-rail transition-colors">
      {still ? (
        // Without movement the notices take turns instead.
        <div className="flex justify-center whitespace-nowrap py-[clamp(0.4rem,0.8vw,0.85rem)]">
          <Notice text={announcements[turn % announcements.length]} />
        </div>
      ) : (
        <div className="flex w-max animate-marquee whitespace-nowrap py-[clamp(0.4rem,0.8vw,0.85rem)]" style={{ animationDuration: `${tickerSeconds(announcements)}s` }}>
          {[...announcements, ...announcements].map((announcement, i) => <Notice key={i} text={announcement} />)}
        </div>
      )}
    </div>
  )
}
