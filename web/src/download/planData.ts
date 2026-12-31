// the plan as plain data. all three downloads are made from this, so they always agree
import { rowsOf } from "../engine/cards"
import { countAps, countPeriods, coursesIn } from "../engine/plan"
import type { Plan, School } from "../engine/types"
import type { Display, Kind } from "../ui/display"
import { sortCards } from "../ui/sortCards"

export interface PlanCourse {
  name: string
  kind: Kind
  subject: string
  periods: number   // what the card says
  cost: number      // what it adds to the year, half if it shares its spot
  isAp: boolean
  oneSemester: boolean
}

export interface PlanYear {
  year: string
  rows: PlanCourse[][]   // one-semester courses are two to a row
  courses: PlanCourse[]
  periods: number
  aps: number
}

export interface PlanData {
  school: string
  shortName: string
  major: string
  creditsTitle: string
  credits: string[]
  limits: { periods: number; aps: number }
  years: PlanYear[]
}

export function planData(school: School, display: Display, plan: Plan): PlanData {
  const years = school.years.map((year): PlanYear => {
    const counted = coursesIn(school, plan, year)
    // no free periods, and nothing that's switched off
    const cards = sortCards(school, display, plan, year).filter(({ card }) => (card.toggle?.on ?? true) && counted.has(card.course))
    const kinds = new Map(cards.map(({ card, kind }) => [card, kind]))

    const rows = rowsOf(school, cards.map(({ card }) => card)).map((row) => row.map((card): PlanCourse => {
      const course = school.courses[card.course]
      const periods = (course?.periods ?? 1) - (course?.alternates ? 1 : 0)
      const oneSemester = course?.oneSemester ?? false
      // a single period one is always 0.5, the total rounds up. a double one with no partner
      // takes both periods, and rounding can't fix that
      const shares = oneSemester && (row.length === 2 || periods === 1)
      return {
        name: card.course, kind: kinds.get(card)!, subject: display.subject?.(card.course) ?? "",
        periods, cost: shares ? periods / 2 : periods, isAp: course?.isAp ?? false, oneSemester,
      }
    }))
    return { year, rows, courses: rows.flat(), periods: countPeriods(school, counted), aps: countAps(school, counted) }
  })

  return {
    school: school.name,
    shortName: display.shortName ?? school.name,
    major: plan.major,
    creditsTitle: display.creditsTitle,
    credits: school.credits.filter((c) => plan.credits.includes(c)).map((c) => display.creditLabel?.(c, plan) ?? c),
    limits: school.limits,
    years,
  }
}
