import type { Card } from "../engine/cards"
import type { Dispatch } from "./usePlanner"

interface Props {
  card: Card
  year: string
  label: string
  color: string
  hint?: string
  dispatch: Dispatch
}

export function CourseCard({ card, year, label, color, hint, dispatch }: Props) {
  const { course, dropdown, toggle, slot } = card
  return (
    <div className={toggle && !toggle.on ? "card off" : "card"} style={{ "--kind": color } as React.CSSProperties} title={hint}>
      <div className="card-text">
        <span className="card-label">{label}</span>
        <span className="card-title">{course}{dropdown && <span className="arrow" aria-hidden> ▾</span>}</span>
        {dropdown && (
          // invisible select on top of the text: long names can wrap, and phones get their own picker
          <select
            aria-label={`${year} ${label}`} value={dropdown.value}
            onChange={(e) => dispatch({ type: "pick", slot: dropdown.slot, value: e.target.value })}
          >
            {dropdown.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        )}
      </div>
      {toggle && slot && (
        <button
          className="card-btn" disabled={toggle.locked} title={toggle.locked ? "You have to keep at least one" : undefined}
          aria-label={toggle.on ? `Drop ${course}` : `Take ${course}`} onClick={() => dispatch({ type: "toggle", slot })}
        >
          {toggle.on ? "×" : "+"}
        </button>
      )}
      {card.from === "elective" && (
        <button className="card-btn" aria-label={`Remove ${course}`} onClick={() => dispatch({ type: "removeElective", course, year })}>×</button>
      )}
    </div>
  )
}
