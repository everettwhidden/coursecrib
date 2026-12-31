// everything the student can do. takes a session, gives back a new one and maybe a toast
import { allCourses, alreadyCovered, coursesIn, isOn, planProblem, slotCourses, yearProblem } from "./plan"
import type { Action, Plan, School, Session, Slot, Toast } from "./types"

export interface Result {
  session: Session
  toast: Toast | null
}

export function start(school: School): Session {
  return {
    undo: null,
    plan: {
      major: school.initialMajor,
      credits: [],
      settings: Object.fromEntries(school.settings.map((s) => [s.id, s.initial])),
      picks: Object.fromEntries(school.slots.filter((s) => s.initial).map((s) => [s.id, s.initial!])),
      off: school.slots.filter((s) => s.startsOff).map((s) => s.id),
      electives: Object.fromEntries(school.years.map((y) => [y, []])),
    },
  }
}

const error = (message: string): Toast => ({ kind: "error", message, undo: false })

function findSlot(school: School, id: string): Slot {
  const slot = school.slots.find((s) => s.id === id)
  if (!slot) throw new Error(`no slot called ${id}`)
  return slot
}

export function act(school: School, session: Session, action: Action): Result {
  const before = session.plan
  const plan = structuredClone(before)   // free to change this one
  const nothing: Result = { session, toast: null }

  switch (action.type) {
    case "undo":
      return { session: { plan: session.undo ?? before, undo: null }, toast: null }

    case "major":
      switchMajor(school, plan, action.major)
      return { session: { plan, undo: null }, toast: null }

    case "removeElective":
      return removeElective(school, session, plan, action.course, action.year)

    case "toggle": {
      const slot = findSlot(school, action.slot)
      if (!slot.optional?.(plan)) return nothing
      if (isOn(slot, plan)) {
        const others = school.slots.filter((s) => s.group === slot.group && s !== slot && isOn(s, plan))
        if (slot.group && !others.length) return nothing
        // turning something off can't break anything, so there's nothing to check
        plan.off.push(slot.id)
        return { session: { ...session, plan }, toast: null }
      }
      plan.off = plan.off.filter((id) => id !== slot.id)
      break
    }

    case "addElective": {
      const electives = plan.electives[action.year]!
      if (electives.includes(action.course)) break
      const covered = alreadyCovered(school, plan, action.course)
      if (covered) return { session: { plan: before, undo: null }, toast: error(`Can't add ${action.course}, ${covered}`) }
      electives.push(action.course)
      break
    }

    case "credit":
      plan.credits = plan.credits.filter((c) => c !== action.credit)
      if (action.on) plan.credits.push(action.credit)
      break

    case "setting":
      plan.settings[action.setting] = action.value
      break

    case "pick":
      plan.picks[findSlot(school, action.slot).id] = action.value
      break
  }

  const reaction = school.react?.(plan, action, before, (year) => !yearProblem(school, plan, year))
  if (reaction?.block) return { session, toast: error(reaction.block) }
  return finish(school, before, plan, action, reaction?.note)
}

// shared ending: drop repeats, block if a limit breaks, otherwise tell the student
// about anything that changed besides what they clicked
function finish(school: School, before: Plan, plan: Plan, action: Action, note?: string): Result {
  dropRepeats(school, plan)
  const problem = planProblem(school, plan)
  if (problem) return { session: { plan: before, undo: null }, toast: error(problem) }

  const messages = [...(note ? [note] : []), ...sideEffects(school, before, plan, action)]
  if (!messages.length) return { session: { plan, undo: null }, toast: null }
  return { session: { plan, undo: before }, toast: { kind: "info", message: messages.join(". "), undo: true } }
}

function switchMajor(school: School, plan: Plan, major: string) {
  plan.major = major
  // in order, so senior math can look at the new junior math
  const reset = school.slots.filter((s) => s.onMajorChange)
  for (const slot of reset) plan.picks[slot.id] = slot.onMajorChange!(plan)
  plan.off = plan.off.filter((id) => !reset.some((s) => s.id === id))
  // years the major has a say in start over
  for (const year of school.years) if (reset.some((s) => s.year === year)) plan.electives[year] = []
}

function removeElective(school: School, session: Session, plan: Plan, course: string, year: string): Result {
  if (!plan.electives[year]!.includes(course)) return { session, toast: null }
  const had = allCourses(school, plan)
  plan.electives[year] = plan.electives[year]!.filter((c) => c !== course)

  // an elective can stand in for a required course, so removing it can bring that one
  // back and overfill a year
  const cameBack = [...allCourses(school, plan)].filter((c) => !had.has(c)).sort()
  const problem = planProblem(school, plan)
  if (cameBack.length && problem) {
    const message = `Can't remove ${course}, ${cameBack.join(" and ")} would come back. ${problem}`
    return { session: { plan: session.plan, undo: null }, toast: error(message) }
  }
  return { session: { plan, undo: null }, toast: null }
}

function dropRepeats(school: School, plan: Plan) {
  // work out every year first, so fixing one year doesn't change what the next one is checked against
  const earlier = new Set<string>()
  const checks = school.years.map((year) => {
    const check = { year, taken: new Set(earlier) }
    for (const c of coursesIn(school, plan, year)) earlier.add(c)
    return check
  })
  for (const { year, taken } of checks) {
    for (const slot of school.slots) {
      if (slot.year !== year || !slot.fallback) continue
      const pick = plan.picks[slot.id]!
      if (slot.repeats ? slot.repeats(pick, taken) : taken.has(pick)) plan.picks[slot.id] = slot.fallback
    }
    plan.electives[year] = plan.electives[year]!.filter((c) => !taken.has(c) || school.courses[c]?.repeatable)
  }
}

function sideEffects(school: School, before: Plan, after: Plan, action: Action): string[] {
  const clicked =
    action.type === "pick" ? action.slot
    : action.type === "setting" ? school.settings.find((s) => s.id === action.setting)?.controls
    : undefined
  const messages: string[] = []

  for (const slot of school.slots) {
    if (!slot.label || slot.id === clicked) continue
    const value = (plan: Plan) => plan.picks[slot.id] ?? slotCourses(slot, plan).join(" and ")
    const now = value(after)
    if (now === value(before)) continue
    messages.push(`${slot.label} ${school.freePeriods.includes(now) ? "is now a free period" : `changed to ${now}`}`)
  }

  for (const year of school.years) {
    for (const course of before.electives[year]!) {
      if (!after.electives[year]!.includes(course)) messages.push(`Removed ${course} from ${year.toLowerCase()} year`)
    }
  }

  for (const group of new Set(school.slots.map((s) => s.group))) {
    if (!group) continue
    const inGroup = (plan: Plan) =>
      school.slots.filter((s) => s.group === group && !plan.off.includes(s.id)).flatMap((s) => slotCourses(s, plan))
    const now = inGroup(after)
    for (const course of inGroup(before)) if (!now.includes(course)) messages.push(`Removed ${course} from ${group}`)
  }
  return messages
}
