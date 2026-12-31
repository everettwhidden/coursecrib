// what to show in each year, as plain data
import { type Dropdown, coursesIn, dropdownsIn, isOn, slotCourses } from "./plan"
import type { Plan, School } from "./types"

export interface Card {
  key: string
  course: string
  from: "required" | "slot" | "major" | "elective"
  slot?: string
  dropdown?: Dropdown
  toggle?: { on: boolean; locked: boolean }   // locked = the last one on in its group, has to stay
}

export function cardsIn(school: School, plan: Plan, year: string): Card[] {
  const cards: Card[] = (school.required[year] ?? []).map((course) => ({ key: course, course, from: "required" }))
  const dropdowns = dropdownsIn(school, plan, year)

  for (const slot of school.slots) {
    if (slot.year !== year || !(slot.when?.(plan) ?? true)) continue
    const on = isOn(slot, plan)
    const others = school.slots.filter((s) => s !== slot && s.group === slot.group && isOn(s, plan))
    const toggle = slot.optional?.(plan) ? { on, locked: on && !!slot.group && !others.length } : undefined
    const dropdown = dropdowns.find((d) => d.slot === slot.id)

    if (dropdown) cards.push({ key: slot.id, course: dropdown.value, from: "slot", slot: slot.id, dropdown, toggle })
    for (const course of slotCourses(slot, plan)) {
      if (course === dropdown?.value || school.freePeriods.includes(course)) continue
      cards.push({ key: `${slot.id} ${course}`, course, from: "slot", slot: slot.id, toggle: dropdown ? undefined : toggle })
    }
  }

  const major = school.majorCourses(plan, year).map((course): Card => ({ key: `major ${course}`, course, from: "major" }))
  const electives = plan.electives[year]!.map((course): Card => ({ key: `elective ${course}`, course, from: "elective" }))
  return [...cards, ...major, ...electives]
}

// true if the cards show exactly the courses that get counted
export function cardsMatch(school: School, plan: Plan, year: string): boolean {
  const shown = new Set(cardsIn(school, plan, year).filter((c) => c.toggle?.on ?? true).map((c) => c.course))
  for (const free of school.freePeriods) shown.delete(free)
  const counted = coursesIn(school, plan, year)
  return shown.size === counted.size && [...shown].every((c) => counted.has(c))
}
