import { useEffect, useRef, useState, type MouseEvent } from "react"

interface Props {
  subjects: string[]
  picked: string[]   // empty means any subject
  onChange: (picked: string[]) => void
}

export function SubjectFilter({ subjects, picked, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopPropagation()   // or the same press closes the whole panel
      setOpen(false)
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey, true)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey, true)
    }
  }, [open])

  const left = subjects.filter((s) => !picked.includes(s))
  // whatever was clicked disappears, so put focus back on the box
  const change = (next: string[]) => {
    onChange(next)
    opener.current?.focus()
  }
  const remove = (e: MouseEvent, next: string[]) => {
    e.stopPropagation()   // don't open the list too
    change(next)
  }

  return (
    <div className="subjects" ref={box}>
      <div className="subject-box" onClick={() => setOpen(!open)}>
        {picked.map((s) => (
          <span className="tag" key={s}>
            {s}
            <button aria-label={`Remove ${s}`} onClick={(e) => remove(e, picked.filter((p) => p !== s))}>×</button>
          </span>
        ))}
        {/* sits behind the tags and fills the box, its click goes up to the box */}
        <button className="opener" ref={opener} aria-expanded={open} aria-label={`Subjects: ${picked.join(", ") || "any"}`}>
          {!picked.length && "Any subject"}
        </button>
        {picked.length > 0 && <button className="clear" aria-label="Clear subjects" onClick={(e) => remove(e, [])}>×</button>}
      </div>
      {open && left.length > 0 && (
        <div className="subject-menu" role="group" aria-label="Subjects">
          {left.map((s) => <button key={s} onClick={() => change([...picked, s])}>{s}</button>)}
        </div>
      )}
    </div>
  )
}
