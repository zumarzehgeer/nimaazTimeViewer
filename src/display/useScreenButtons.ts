import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

/**
 * Calls up the screen buttons for a few seconds: after a key of a keyboard or TV remote, or after a tap
 * on a touch screen (`area` goes on the part of the screen to tap, `bar` on the buttons). A mouse needs
 * none of this: the style sheet shows the buttons while the pointer is over that area.
 * `keptInView` says the buttons stay in view anyway; `held` is whether they are in view for either reason.
 */
const SHOWN_MS = 5000

export function useScreenButtons(keptInView: boolean) {
  const [called, setCalled] = useState(false)
  const calledNow = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const tap = useRef({ touch: false, unseen: false })
  const bar = useRef<HTMLDivElement>(null)

  // A selected button must not be left to vanish, still answering to Enter with nothing to see.
  // Only on a mosque screen, where the buttons are part of the line and not fixed at the top.
  const letGo = useCallback(() => {
    const held = document.activeElement
    const buttons = bar.current
    if (!(held instanceof HTMLElement) || !buttons?.contains(held) || keptInView) return
    // Placed apart from the line (on a phone, at the top), the buttons never vanish.
    if (getComputedStyle(buttons).position !== 'static') return
    // A mouse still over the area keeps them in view; a finger's leftover hover does not.
    if (matchMedia('(hover: hover)').matches && buttons.closest('[data-screen-area]')?.matches(':hover')) return
    held.blur()
  }, [keptInView])
  const letGoRef = useRef(letGo)
  letGoRef.current = letGo

  const call = useCallback(() => {
    calledNow.current = true
    setCalled(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      calledNow.current = false
      setCalled(false)
      letGoRef.current()
    }, SHOWN_MS)
  }, [])

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      // Typing in Settings, a dialog or a field is not a call for the screen's own buttons.
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open], [role="dialog"]')) return
      tap.current = { touch: false, unseen: false }
      call()
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      clearTimeout(timer.current)
    }
  }, [call])

  const area = {
    'data-screen-area': '',
    // What could be seen as the finger came down.
    onPointerDown: (event: PointerEvent) => {
      const touch = event.pointerType !== 'mouse'
      const unseen = touch && !calledNow.current && bar.current !== null && Number(getComputedStyle(bar.current).opacity) < 0.5
      tap.current = { touch, unseen }
    },
    onPointerCancel: () => { tap.current = { touch: false, unseen: false } },
    // Once the pointer has gone, a button the mouse selected goes with the buttons.
    onPointerLeave: (event: PointerEvent) => { if (event.pointerType === 'mouse' && !calledNow.current) letGo() },
    // The tap that brings the buttons up must not also press one that could not be seen. A key press
    // has already cleared what an earlier touch left, so a click made with the keyboard passes.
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

  return { held: called || keptInView, bar, area }
}
