// what a course's own page needs to know
import { type Listing, plural } from "./explore"
import { allCourses, countPeriods, coursesIn, electivesFor } from "./plan"
import type { Plan, School } from "./types"

// "Intro to Kites: Part 1" -> "intro-to-kites-part-1"
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

export interface YearRow {
  year: string
  note: string
  action: "add" | "remove" | "blocked" | null   // null = it's there but not as an elective, so nothing to click
}

export type PlanStatus =
  | { type: "rows"; rows: YearRow[] }          // electives go in year by year
  | { type: "taking"; years: string[] }
  | { type: "otherMajor"; majors: string[] }
  | { type: "notPicked" }

export function planStatus(school: School, plan: Plan, course: Listing): PlanStatus {
  const { name } = course
  const taking = school.years.filter((y) => coursesIn(school, plan, y).has(name))
  const info = school.courses[name]
  if (!info?.electiveYears) {
    if (taking.length) return { type: "taking", years: taking }
    return course.credit === "Major" ? { type: "otherMajor", majors: course.majors } : { type: "notPicked" }
  }

  const taken = allCourses(school, plan).has(name) && !info.repeatable
  const rows = school.years.map((year): YearRow => {
    if (taking.includes(year)) return { year, note: "in your plan", action: plan.electives[year]!.includes(name) ? "remove" : null }
    if (taken) return { year, note: `already in ${taking.join(" and ").toLowerCase()}`, action: "blocked" }
    const offer = electivesFor(school, plan, year).find((o) => o.course === name)
    if (!offer) return { year, note: "not available", action: "blocked" }
    if (offer.blocked) return { year, note: offer.blocked === "No room" ? "year is full" : "at AP limit", action: "blocked" }
    return { year, note: `${school.limits.periods - countPeriods(school, coursesIn(school, plan, year))} open`, action: "add" }
  })
  return { type: "rows", rows }
}

// rough match: same subject counts the most, then shared majors and grades
export function relatedTo(course: Listing, courses: Listing[], count = 4): Listing[] {
  const shared = (a: string[], b: string[]) => a.filter((x) => b.includes(x)).length
  const score = (c: Listing) =>
    (c.subject === course.subject ? 5 : 0) + 2 * shared(c.majors, course.majors) + shared(c.grades, course.grades) + (c.isAp === course.isAp ? 1 : 0)
  return courses
    .filter((c) => c.name !== course.name && !c.notAClass)
    .map((c) => ({ c, score: score(c) }))
    .sort((a, b) => b.score - a.score || (a.c.name < b.c.name ? -1 : 1))
    .slice(0, count)
    .map(({ c }) => c)
}

export const factsLine = (c: Listing) =>
  [plural(c.periods, "period"), c.isElective ? "Elective" : "Non-elective", ...(c.isAp ? ["AP"] : [])].join(" · ")
