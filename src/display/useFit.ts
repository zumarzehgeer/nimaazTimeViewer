import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'

/**
 * How much a column of cards has had to be tightened to fit its height: 0 not at all, rising to
 * `levels`. Measured rather than guessed, since the cards' number, language and screen all vary.
 * `content` names what is shown; a change of it or of the window starts again from 0.
 */
export function useFit(column: RefObject<HTMLElement>, content: string, levels: number) {
  const [size, setSize] = useState('')
  useEffect(() => {
    const measure = () => setSize(`${window.innerWidth}x${window.innerHeight}`)
    measure()
    window.addEventListener('resize', measure)
    // Text can grow once its typeface has arrived.
    void document.fonts?.ready.then(() => setSize((current) => `${current} fonts`))
    return () => window.removeEventListener('resize', measure)
  }, [])

  const key = `${content}|${size}`
  const [fit, setFit] = useState({ key, level: 0 })
  const level = fit.key === key ? fit.level : 0

  // After every render: the cards can change height without anything here changing. It settles, since
  // the level only rises, and only as far as `levels`.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const element = column.current
    const first = element?.firstElementChild as HTMLElement | null
    const last = element?.lastElementChild as HTMLElement | null
    if (!element || !first || !last || element.clientHeight === 0) return
    const style = getComputedStyle(element)
    const room = element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    const needed = last.offsetTop + last.offsetHeight - first.offsetTop
    // Offsets are whole pixels and the padding may not be: a column filled exactly can read 2 over.
    if (needed > room + 2 && level < levels) setFit({ key, level: level + 1 })
    else if (fit.key !== key) setFit({ key, level })
  })

  return level
}
