// questions about a plan. nothing in here changes it
import type { Plan, School, Slot } from "./types"

export function isOn(slot: Slot, plan: Plan): boolean {
  return !slot.optional?.(plan) || !plan.off.includes(slot.id)
}

export function slotCourses(slot: Slot, plan: Plan): string[] {
  return slot.courses ? slot.courses(plan) : [plan.picks[slot.id]!]
}

export function coursesIn(school: School, plan: Plan, year: string): Set<string> {
  const slots = school.slots.filter((s) => s.year === year && (s.when?.(plan) ?? true) && isOn(s, plan))
  const courses = new Set([
    ...(school.required[year] ?? []),
    ...slots.flatMap((s) => slotCourses(s, plan)),
    ...school.majorCourses(plan, year),
    ...plan.electives[year]!,
  ])
  for (const free of school.freePeriods) courses.delete(free)
  return courses
}

export function coursesBefore(school: School, plan: Plan, year: string): Set<string> {
  const earlier = school.years.slice(0, school.years.indexOf(year))
  return new Set(earlier.flatMap((y) => [...coursesIn(school, plan, y)]))
}

export function allCourses(school: School, plan: Plan): Set<string> {
  return new Set(school.years.flatMap((y) => [...coursesIn(school, plan, y)]))
}

export function countPeriods(school: School, courses: Set<string>): number {
  let total = 0
  const oneSemester = new Map<number, number>()   // periods -> how many
  for (const name of courses) {
    const course = school.courses[name]
    const periods = course?.periods ?? 1
    if (course?.oneSemester) oneSemester.set(periods, (oneSemester.get(periods) ?? 0) + 1)
    else total += course?.alternates ? periods - 1 : periods
  }
  // two one-semester classes of the same size share a spot
  for (const [periods, count] of oneSemester) total += Math.ceil(count / 2) * periods
  return total
}

export function countAps(school: School, courses: Set<string>): number {
  return [...courses].filter((c) => school.courses[c]?.isAp).length
}

export function yearProblem(school: School, plan: Plan, year: string): string | null {
  const courses = coursesIn(school, plan, year)
  const { periods, aps } = school.limits
  if (countPeriods(school, courses) > periods) return `Over ${periods} periods ${year.toLowerCase()} year`
  if (countAps(school, courses) > aps) return `Too many APs ${year.toLowerCase()} year`
  return null
}

export function planProblem(school: School, plan: Plan): string | null {
  for (const year of school.years) {
    const problem = yearProblem(school, plan, year)
    if (problem) return problem
  }
  return null
}

export function covers(school: School, courses: Iterable<string>): Set<string> {
  return new Set([...courses].flatMap((c) => school.courses[c]?.covers ?? []))
}

// why adding this would repeat a requirement, or null. only counts what the student picked,
// not what the major makes them take
export function alreadyCovered(school: School, plan: Plan, course: string): string | null {
  const picks = allCourses(school, plan)
  for (const year of school.years) for (const c of school.majorCourses(plan, year)) picks.delete(c)
  for (const tag of [...covers(school, [course])].sort()) {
    const pick = [...picks].sort().find((p) => school.courses[p]?.covers?.includes(tag))
    if (pick) return `${pick} already covers ${tag}`
  }
  return null
}

function slotOptions(school: School, plan: Plan, slot: Slot): string[] {
  const options = slot.options!(plan)
  if (slot.showAll?.(plan)) return options

  const current = plan.picks[slot.id]!
  const taken = [...coursesBefore(school, plan, slot.year)].flatMap((c) => [c, ...(school.courses[c]?.includes ?? [])])
  const isAp = (c: string) => school.courses[c]?.isAp ?? false
  const otherAps = countAps(school, coursesIn(school, plan, slot.year)) - (isAp(current) ? 1 : 0)
  const atLimit = otherAps >= school.limits.aps

  // the current pick is always listed, otherwise the dropdown shows up blank
  const all = options.includes(current) ? options : [current, ...options]
  return all.filter((o) => o === current || (!taken.includes(o) && !(isAp(o) && atLimit)))
}

export interface Dropdown {
  slot: string
  value: string
  options: string[]
  on?: boolean   // only there if it has a +/x button
}

export function dropdownsIn(school: School, plan: Plan, year: string): Dropdown[] {
  const found: Dropdown[] = []
  for (const slot of school.slots) {
    if (slot.year !== year || !slot.options || slot.locked?.(plan) || !(slot.when?.(plan) ?? true)) continue
    const options = slotOptions(school, plan, slot)
    if (slot.hideIfStuck && options.length < 2) continue
    found.push({
      slot: slot.id,
      value: plan.picks[slot.id]!,
      options,
      ...(slot.optional?.(plan) ? { on: isOn(slot, plan) } : {}),
    })
  }
  return found
}

export interface Offer {
  course: string
  blocked: "No room" | "AP limit reached" | null
}

// electives the student could add to one year
export function electivesFor(school: School, plan: Plan, year: string): Offer[] {
  const everything = allCourses(school, plan)
  const here = coursesIn(school, plan, year)
  const room = school.limits.periods - countPeriods(school, here)
  const atLimit = countAps(school, here) >= school.limits.aps

  const offers: Offer[] = []
  for (const [name, course] of Object.entries(school.courses)) {
    if (!course.electiveYears?.includes(year)) continue
    if (everything.has(name) && !course.repeatable) continue
    if (school.canOffer && !school.canOffer(plan, name, year, (y) => coursesIn(school, plan, y))) continue
    const blocked = course.periods > room ? "No room" : course.isAp && atLimit ? "AP limit reached" : null
    offers.push({ course: name, blocked })
  }
  return offers
}
