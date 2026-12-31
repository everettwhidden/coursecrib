import { useRef, useState, type MouseEvent } from "react"
import { ChevronDown } from "./icons"
import { useDismiss } from "./useDismiss"

interface Props {
  label: string        // for screen readers, "Subjects"
  empty: string        // shown when nothing is picked
  options: string[]
  picked: string[]
  arrow?: boolean      // for when there's no box to show it can be clicked
  nameOf?: (option: string) => string
  onAdd: (option: string) => void
  onRemove: (option: string) => void
  onClear: () => void
}

// a box of tags. clicking it lists what's left, clicking one of those moves it into the box
export function TagPicker({ label, empty, options, picked, arrow, nameOf = (o) => o, onAdd, onRemove, onClear }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  useDismiss(box, open, () => setOpen(false))

  const left = options.filter((o) => !picked.includes(o))
  // whatever was clicked disappears, so put focus back on the box
  const change = (e: MouseEvent, action: () => void) => {
    e.stopPropagation()   // or it also counts as a click on the box
    action()
    opener.current?.focus()
  }

  return (
    <div className="tag-picker" ref={box}>
      <div className="tag-box" onClick={() => setOpen(!open)}>
        {picked.map((o) => (
          <span className="tag" key={o}>
            {nameOf(o)}
            <button aria-label={`Remove ${nameOf(o)}`} onClick={(e) => change(e, () => onRemove(o))}>×</button>
          </span>
        ))}
        {/* sits behind the tags and fills the box, its click goes up to the box */}
        <button className="opener" ref={opener} aria-expanded={open} aria-label={`${label}: ${picked.map(nameOf).join(", ") || "none"}`}>
          {!picked.length && empty}
        </button>
        {arrow && left.length > 0 && <ChevronDown />}
        {picked.length > 0 && <button className="clear" aria-label={`Clear ${label.toLowerCase()}`} onClick={(e) => change(e, onClear)}>×</button>}
      </div>
      {open && left.length > 0 && (
        <div className="tag-menu" role="group" aria-label={label}>
          {left.map((o) => <button key={o} onClick={(e) => change(e, () => onAdd(o))}>{nameOf(o)}</button>)}
        </div>
      )}
    </div>
  )
}
