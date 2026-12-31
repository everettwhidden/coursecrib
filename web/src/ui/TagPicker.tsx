import { useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react"
import { ChevronDown } from "./icons"
import { useDismiss } from "./useDismiss"

interface Props {
  label: string        // for screen readers, "Subjects"
  empty: string        // shown when nothing is picked
  options: string[]
  picked: string[]
  arrow?: boolean      // for when there's no box to show it can be clicked
  typing?: boolean     // type in the box to narrow the list
  nameOf?: (option: string) => string
  onAdd: (option: string) => void
  onRemove: (option: string) => void
  onClear: () => void
}

// a box of tags. clicking it lists what's left, clicking one of those moves it into the box
export function TagPicker({ label, empty, options, picked, arrow, typing, nameOf = (o) => o, onAdd, onRemove, onClear }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const box = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement>(null)
  const close = () => { setOpen(false); setQuery("") }
  useDismiss(box, open, close)

  const left = options.filter((o) => !picked.includes(o))
  const listed = left.filter((o) => nameOf(o).toLowerCase().includes(query.trim().toLowerCase()))

  // whatever was clicked disappears, so put focus back on the box
  const change = (e: MouseEvent, action: () => void) => {
    e.stopPropagation()   // or it also counts as a click on the box
    action()
    setQuery("")
    opener.current?.focus()
  }

  const onBox = () => {
    if (!typing) return setOpen(!open)
    setOpen(true)
    opener.current?.focus()
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && open && listed.length) {
      onAdd(listed[0]!)
      setQuery("")
    } else if (e.key === "Backspace" && !query && picked.length) onRemove(picked.at(-1)!)
  }

  // tabbed away. clicks are useDismiss's job, safari doesn't say what they landed on
  const onBlur = (e: FocusEvent) => {
    if (e.relatedTarget && !box.current?.contains(e.relatedTarget)) close()
  }

  return (
    <div className="tag-picker" ref={box} onBlur={onBlur}>
      <div className="tag-box" onClick={onBox}>
        {picked.map((o) => (
          <span className="tag" key={o}>
            {nameOf(o)}
            <button aria-label={`Remove ${nameOf(o)}`} onClick={(e) => change(e, () => onRemove(o))}>×</button>
          </span>
        ))}
        {typing ? (
          <input
            className="tag-input" ref={(el) => { opener.current = el }} aria-label={label} placeholder={picked.length ? "" : empty} autoComplete="off"
            value={query} onChange={(e) => { setQuery(e.target.value); setOpen(true) }} onKeyDown={onKey}
          />
        ) : (
          // sits behind the tags and fills the box, its click goes up to the box
          <button className="opener" ref={(el) => { opener.current = el }} aria-expanded={open} aria-label={`${label}: ${picked.map(nameOf).join(", ") || "none"}`}>
            {!picked.length && empty}
          </button>
        )}
        {arrow && left.length > 0 && <ChevronDown />}
        {picked.length > 0 && <button className="clear" aria-label={`Clear ${label.toLowerCase()}`} onClick={(e) => change(e, onClear)}>×</button>}
      </div>
      {open && left.length > 0 && (
        <div className="tag-menu" role="group" aria-label={label}>
          {listed.map((o) => <button key={o} onClick={(e) => change(e, () => onAdd(o))}>{nameOf(o)}</button>)}
          {!listed.length && <p>No matches</p>}
        </div>
      )}
    </div>
  )
}
