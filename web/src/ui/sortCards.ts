import { cardsIn } from "../engine/cards"
import type { Plan, School } from "../engine/types"
import type { Display } from "./display"

// a year's cards with their colors, in the order the plan shows them. aps go first in each kind
export function sortCards(school: School, display: Display, plan: Plan, year: string) {
  const place = (id: string) => display.kinds.findIndex((k) => k.id === id)
  const isAp = (course: string) => Number(school.courses[course]?.isAp ?? false)
  return cardsIn(school, plan, year)
    .map((card) => ({ card, kind: display.kinds[place(display.kindOf(card, plan))]! }))
    .sort((a, b) => place(a.kind.id) - place(b.kind.id) || isAp(b.card.course) - isAp(a.card.course))
}
