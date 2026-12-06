import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

/**
 * Calls up the screen buttons for a few seconds: after a key of a keyboard or TV remote, or after a tap
 * on a touch screen (`area` goes on the part of the screen to tap). A mouse needs none of this: the
 * style sheet shows the buttons while the pointer is over that area.
 */
export function useScreenButtons(ms = 5000) {
  const [called, setCalled] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const tap = useRef({ touch: false, unseen: false })
  const bar = useRef<HTMLDivElement>(null)

  const call = useCallback(() => {
    setCalled(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setCalled(false)
      // A selected button must not be left to vanish, still answering to Enter with nothing to see.
      // Only on a mosque screen, where they are part of the line and not fixed at the top.
      const held = document.activeElement
      if (held instanceof HTMLElement && bar.current?.contains(held) && getComputedStyle(bar.current).position === 'static') held.blur()
    }, ms)
  }, [ms])

  useEffect(() => {
    window.addEventListener('keydown', call)
    return () => {
      window.removeEventListener('keydown', call)
      clearTimeout(timer.current)
    }
  }, [call])

  const area = {
    // What could be seen as the finger came down.
    onPointerDown: (event: PointerEvent) => {
      const touch = event.pointerType !== 'mouse'
      tap.current = { touch, unseen: touch && bar.current !== null && Number(getComputedStyle(bar.current).opacity) < 0.5 }
    },
    // The tap that brings the buttons up must not also press one that could not be seen.
    onClickCapture: (event: MouseEvent) => {
      const { touch, unseen } = tap.current
      tap.current = { touch: false, unseen: false }
      if (unseen) {
        event.preventDefault()
        event.stopPropagation()
      }
      if (touch) call()
    },
  }

  return { called, bar, area }
}
