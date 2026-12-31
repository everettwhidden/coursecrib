import { useEffect, useRef, useState } from "react"
import { slugOf } from "../engine/coursePage"
import { countAps, countPeriods, coursesIn, electivesFor } from "../engine/plan"
import type { Plan, School } from "../engine/types"
import type { Display } from "./display"
import { Link } from "./Link"
import { TagPicker } from "./TagPicker"
import { coursePath } from "./usePage"
import type { Dispatch } from "./usePlanner"
import { useSwipeClose } from "./useSwipeClose"

interface Props {
  school: School
  display: Display
  plan: Plan
  year: string
  onYear: (year: string) => void
  onClose: () => void
  dispatch: Dispatch
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

export function AddPanel({ school, display, plan, year, onYear, onClose, dispatch }: Props) {
  const [search, setSearch] = useState("")
  const [picked, setPicked] = useState<string[]>([])
  const [fitsOnly, setFitsOnly] = useState(true)
  const sheet = useRef<HTMLElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  useSwipeClose(sheet, backdrop, onClose)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  const here = coursesIn(school, plan, year)
  const room = school.limits.periods - countPeriods(school, here)
  const offers = electivesFor(school, plan, year)
  const subjectOf = (course: string) => display.subject?.(course) ?? ""
  // keep picked ones listed even if this year has none of them
  const subjects = [...new Set([...offers.map((o) => subjectOf(o.course)), ...picked])].filter(Boolean).sort()

  const query = search.trim().toLowerCase()
  const matches = offers.filter(({ course }) => {
    const text = `${course} ${display.summary?.(course) ?? ""}`.toLowerCase()
    return text.includes(query) && (!picked.length || picked.includes(subjectOf(course)))
  })
  const shown = fitsOnly ? matches.filter((o) => !o.blocked) : matches
  const hidden = matches.length - shown.length

  return (
    <>
      <div className="backdrop phone-only" ref={backdrop} onClick={onClose} />
      <aside className="panel" ref={sheet} aria-label="Add courses">
        <div className="grabber phone-only" />
        <header>
          <h2>Add courses</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="tabs">
          {school.years.map((y) => <button key={y} className="tab" aria-pressed={y === year} onClick={() => onYear(y)}>{y}</button>)}
        </div>
        <div className="panel-body">
          <p className="dim">{plural(room, "period")} open · {countAps(school, here)} of {school.limits.aps} APs</p>
          <input type="search" placeholder="Search courses" aria-label="Search courses" value={search} onChange={(e) => setSearch(e.target.value)} />
          {subjects.length > 0 && (
            <TagPicker
              label="Subjects" empty="Any subject" options={subjects} picked={picked}
              onAdd={(s) => setPicked([...picked, s])} onRemove={(s) => setPicked(picked.filter((p) => p !== s))} onClear={() => setPicked([])}
            />
          )}
          <div className="filters">
            <label><input type="checkbox" checked={fitsOnly} onChange={(e) => setFitsOnly(e.target.checked)} /> Fits my schedule</label>
          </div>
          <ul>
            {shown.map(({ course, blocked }) => (
              <li key={course} className={blocked ? "dimmed" : ""}>
                <div className="row">
                  <strong>{display.catalog ? <Link className="quiet" to={coursePath(slugOf(course))}>{course}</Link> : course}</strong>
                  {blocked
                    ? <span className="dim">{blocked}</span>
                    : <button className="link" aria-label={`Add ${course}`} onClick={() => dispatch({ type: "addElective", course, year })}>Add</button>}
                </div>
                <p className="dim">{plural(school.courses[course]!.periods, "period")}{school.courses[course]!.isAp && " · AP"}</p>
                <p>{display.summary?.(course)}</p>
              </li>
            ))}
          </ul>
          {!shown.length && <p className="empty">No courses match</p>}
          {hidden > 0 && <button className="link" onClick={() => setFitsOnly(false)}>Show {hidden} more that don't fit</button>}
        </div>
      </aside>
    </>
  )
}
