import { cardsIn } from "../engine/cards"
import { countAps, countPeriods, coursesIn } from "../engine/plan"
import type { Plan, School } from "../engine/types"
import { CourseCard } from "./CourseCard"
import type { Display } from "./display"
import type { Dispatch } from "./usePlanner"

interface Props {
  school: School
  display: Display
  plan: Plan
  year: string
  isTarget: boolean   // the add panel is adding to this year
  onAdd: () => void
  dispatch: Dispatch
}

export function YearColumn({ school, display, plan, year, isTarget, onAdd, dispatch }: Props) {
  const courses = coursesIn(school, plan, year)
  const periods = countPeriods(school, courses)
  const aps = countAps(school, courses)
  const { limits } = school
  const open = limits.periods - periods

  const order = display.kinds.map((k) => k.id)
  const cards = cardsIn(school, plan, year)
    .map((card) => ({ card, kind: display.kindOf(card, plan) }))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))

  return (
    <section className={isTarget ? "year target" : "year"} aria-label={`${year} year`}>
      <h2>{year}</h2>
      <p className="stats">
        <span className={open <= 0 ? "full" : ""}>{periods}/{limits.periods} periods</span>
        {" · "}
        <span className={aps >= limits.aps ? "full" : ""}>{aps}/{limits.aps} APs</span>
      </p>
      {cards.map(({ card, kind }) => (
        <CourseCard
          key={card.key} card={card} year={year} dispatch={dispatch}
          label={kind} color={display.kinds.find((k) => k.id === kind)!.color}
          hint={display.hint?.(card.course, [...courses])}
        />
      ))}
      <p className="open-slot">
        {open > 0 ? <><button className="link" onClick={onAdd}>Add course</button><span>{open} open</span></> : <span>Schedule full</span>}
      </p>
    </section>
  )
}
