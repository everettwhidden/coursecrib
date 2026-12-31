// turns a saved plan back into a real one. it could be from before a course got renamed
// or a rule changed, so nothing in it is trusted. bad parts go back to the default
import { start } from "./actions"
import { planProblem } from "./plan"
import type { Plan, School } from "./types"

const asObject = (x: unknown) => (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>
const asList = (x: unknown) => (Array.isArray(x) ? x : [])

export function restore(school: School, saved: unknown): { plan: Plan; lostSome: boolean } {
  const fresh = start(school).plan
  const plan = structuredClone(fresh)
  const old = asObject(saved)
  let lostSome = false

  const keepIf = (ok: boolean) => {
    if (!ok) lostSome = true
    return ok
  }
  const keepKnown = (list: unknown, known: (x: string) => boolean): string[] =>
    [...new Set(asList(list))].filter((x) => keepIf(typeof x === "string" && known(x)))

  if (keepIf(school.majors.includes(old.major as string))) plan.major = old.major as string
  plan.credits = keepKnown(old.credits, (c) => school.credits.includes(c))
  plan.off = keepKnown(old.off, (id) => school.slots.some((s) => s.id === id))

  const settings = asObject(old.settings)
  for (const { id, options } of school.settings) {
    if (id in settings && keepIf(options.includes(settings[id] as string))) plan.settings[id] = settings[id] as string
  }

  const electives = asObject(old.electives)
  for (const year of school.years) {
    plan.electives[year] = keepKnown(electives[year], (c) =>
      Object.hasOwn(school.courses, c) && !!school.courses[c]!.electiveYears?.includes(year))
  }

  // copy every pick before checking any, since what one slot allows can depend on another
  const picks = asObject(old.picks)
  const slots = school.slots.filter((s) => s.id in plan.picks && s.id in picks)
  for (const { id } of slots) plan.picks[id] = picks[id] as string
  for (const { id, options, initial, fallback } of slots) {
    // any major's options count, switching majors can leave a pick only the old one lists
    const offered = school.majors.flatMap((major) => options?.({ ...plan, major }) ?? [])
    const allowed = [...offered, initial, fallback]
    if (!keepIf(allowed.includes(plan.picks[id]))) plan.picks[id] = initial!
  }

  // every part is fine but they don't fit together anymore
  if (planProblem(school, plan)) return { plan: fresh, lostSome: true }
  return { plan, lostSome }
}
