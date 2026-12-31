import { cardsIn, rowsOf } from "../engine/cards"
import { countAps, countPeriods, coursesIn } from "../engine/plan"
import type { Plan, School } from "../engine/types"
import { CourseCard } from "./CourseCard"
import type { Display } from "./display"
import type { Dispatch } from "./usePlanner"

interface Props {
  school: School
  display: Display
  plan: Plan
  addingTo: string | null   // year the add panel is open for
  onAdd: (year: string) => void
  dispatch: Dispatch
}

export function PlanTable({ school, display, plan, addingTo, onAdd, dispatch }: Props) {
  const { limits, courses: catalog } = school
  const kindOf = (id: string) => display.kinds.find((k) => k.id === id)!

  const years = school.years.map((year) => {
    const courses = coursesIn(school, plan, year)
    const cards = cardsIn(school, plan, year)
      .map((card) => ({ card, kind: kindOf(display.kindOf(card, plan)), ap: catalog[card.course]?.isAp ?? false }))
      .sort((a, b) => display.kinds.indexOf(a.kind) - display.kinds.indexOf(b.kind) || Number(b.ap) - Number(a.ap))
    const inOrder = (last: boolean) => rowsOf(school, cards.filter((c) => !!c.kind.last === last).map((c) => c.card))

    const open = limits.periods - countPeriods(school, courses)
    return { year, courses, open, top: inOrder(false), bottom: inOrder(true) }
  })
  const rowCount = Math.max(...years.map((y) => y.top.length + (y.open > 0 ? 1 : 0) + y.bottom.length))

  return (
    <div className="table-scroll">
      <div className="table" style={{ "--years": years.length, "--rows": rowCount } as React.CSSProperties}>
        {years.map(({ year, courses, open, top, bottom }) => {
          const aps = countAps(school, courses)
          const row = (cards: typeof top[number]) => (
            <div className="table-row" key={cards[0]!.key}>
              {cards.map((card) => (
                <CourseCard
                  key={card.key} card={card} year={year} course={catalog[card.course]} dispatch={dispatch}
                  linked={!!display.catalog} kind={kindOf(display.kindOf(card, plan))} hint={display.hint?.(card.course, [...courses])}
                />
              ))}
            </div>
          )
          return (
            <section key={year} className={year === addingTo ? "year target" : "year"} aria-label={`${year} year`}>
              <header>
                <h2>{year}</h2>
                <p>
                  <span className={open <= 0 ? "full" : ""}>{limits.periods - open}/{limits.periods} periods</span>
                  <span className={aps >= limits.aps ? "full" : ""}>{aps}/{limits.aps} APs</span>
                </p>
              </header>
              <div className="semesters"><span>1st sem</span><span>2nd sem</span></div>
              {top.map(row)}
              {open > 0 && <div className="table-row"><button className="link add" onClick={() => onAdd(year)}>Add a course</button></div>}
              {bottom.map(row)}
            </section>
          )
        })}
      </div>
    </div>
  )
}
