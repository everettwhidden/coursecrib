import type { Card } from "../engine/cards"
import { slugOf } from "../engine/coursePage"
import type { Course } from "../engine/types"
import type { Kind } from "./display"
import { ChevronDown, Plus, X } from "./icons"
import { Link } from "./Link"
import { coursePath } from "./usePage"
import type { Dispatch } from "./usePlanner"

interface Props {
  card: Card
  year: string
  course?: Course   // missing for a free period
  kind: Kind
  hint?: string
  linked: boolean   // clicking it opens the course's page
  dispatch: Dispatch
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

export function CourseCard({ card, year, course, kind, hint, linked, dispatch }: Props) {
  const { course: name, dropdown, toggle, slot } = card
  const half = course?.oneSemester
  // trades days with another class, so it only takes up one of its periods. the tooltip explains it
  const periods = (course?.periods ?? 0) - (course?.alternates ? 1 : 0)
  // long names take two lines in half a card, so everything gets a bit tighter
  const size = half ? (name.length > 18 ? "card half tight" : "card half") : "card"

  const button =
    card.from === "elective" ? { label: `Remove ${name}`, onClick: () => dispatch({ type: "removeElective", course: name, year }) }
    : toggle ? { label: `${toggle.on ? "Drop" : "Take"} ${name}`, onClick: () => dispatch({ type: "toggle", slot: slot! }) }
    : null
  const off = toggle && !toggle.on
  // the name opens the dropdown and the rest opens the course's page.
  // a free period has no page, so all of it is the dropdown
  const split = !!dropdown && linked && !!course
  // the arrow sticks to the last word, so it never wraps onto a line by itself
  const lastWord = name.split(" ").at(-1)!
  const start = name.slice(0, -lastWord.length)

  return (
    <div className={`${size}${off ? " off" : ""}${split ? " split" : ""}${kind.last ? " plain" : ""}`} style={kind.last ? undefined : { background: kind.color }} title={hint}>
      <span className="card-title">
        {dropdown ? <>{start}<span className="with-arrow">{lastWord}<ChevronDown /></span></>
          : linked ? <Link className="cover" to={coursePath(slugOf(name))}>{name}</Link> : name}
        {dropdown && (
          // invisible select on top: long names can wrap, and phones get their own picker
          <select
            aria-label={`${year} ${kind.id}`} value={dropdown.value}
            onChange={(e) => dispatch({ type: "pick", slot: dropdown.slot, value: e.target.value })}
          >
            {dropdown.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        )}
      </span>
      {split && <Link className="cover" to={coursePath(slugOf(name))} aria-label={`View ${name}`} />}
      {!kind.last && <span>{kind.id}</span>}
      {course && <span>{plural(periods, "period")}{half && ", 1 semester"}</span>}
      {button && (
        <button
          className="card-x" aria-label={button.label} onClick={button.onClick}
          disabled={toggle?.locked} title={toggle?.locked ? "You have to keep at least one" : undefined}
        >
          {off ? <Plus /> : <X />}
        </button>
      )}
    </div>
  )
}
