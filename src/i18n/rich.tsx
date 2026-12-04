import { Fragment, type ReactNode } from 'react'
import { t } from './index'

/** A translated sentence with elements, such as links, in place of its {placeholders}. */
export function tRich(text: string, parts: Record<string, ReactNode>): ReactNode {
  return t(text).split(/(\{\w+\})/).map((piece, i) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1]
    return <Fragment key={i}>{name && name in parts ? parts[name] : piece}</Fragment>
  })
}
