import type { AnchorHTMLAttributes, MouseEvent } from "react"
import { go } from "./usePage"

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string
  top?: boolean            // don't go back to the old scroll spot
  before?: () => void      // runs right before leaving
}

// a normal link that doesn't reload the page
export function Link({ to, top, before, ...rest }: Props) {
  const onClick = (e: MouseEvent) => {
    e.stopPropagation()   // it can sit in a table row that's clickable too
    if (e.metaKey || e.ctrlKey || e.shiftKey) return   // new tab, let the browser do it
    e.preventDefault()
    before?.()
    go(to, top)
  }
  return <a href={to} onClick={onClick} {...rest} />
}
