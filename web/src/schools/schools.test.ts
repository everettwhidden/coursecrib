// the same checks on every school, to show the engine doesn't care which one it gets
import { describe, expect, test } from "vitest"
import { planData } from "../download/planData"
import { act, start } from "../engine/actions"
import { type Card, cardsMatch, rowsOf } from "../engine/cards"
import { restore } from "../engine/saved"
import { allCourses, countAps, countPeriods, coursesIn, dropdownsIn, electivesFor, planProblem } from "../engine/plan"
import type { Action, Plan, School, Session } from "../engine/types"
import { bths } from "./bths"
import { bthsDisplay } from "./bths/display"
import { example } from "./example"
import { exampleDisplay } from "./example/display"

function run(school: School, ...actions: Action[]) {
  let session = start(school)
  const toasts = []
  for (const action of actions) {
    const result = act(school, session, action)
    session = result.session
    toasts.push(result.toast)
  }
  return { ...session, toasts }
}

// every click the page would offer right now
function clicks(school: School, { plan }: Session): Action[] {
  return [
    { type: "undo" },
    ...school.majors.map((major): Action => ({ type: "major", major })),
    ...school.credits.map((credit): Action => ({ type: "credit", credit, on: !plan.credits.includes(credit) })),
    ...school.settings.flatMap((s) => s.options.map((value): Action => ({ type: "setting", setting: s.id, value }))),
    ...school.years.flatMap((year) => [
      ...dropdownsIn(school, plan, year).flatMap((d): Action[] => [
        ...d.options.map((value): Action => ({ type: "pick", slot: d.slot, value })),
        ...(d.on === undefined ? [] : [{ type: "toggle", slot: d.slot } as const]),
      ]),
      ...electivesFor(school, plan, year).filter((o) => !o.blocked).map((o): Action => ({ type: "addElective", course: o.course, year })),
      ...plan.electives[year]!.map((course): Action => ({ type: "removeElective", course, year })),
    ]),
  ]
}

// small repeatable random numbers (mulberry32), so a failure happens again next run
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe.each([{ ...bths, display: bthsDisplay }, { ...example, display: exampleDisplay }])("$name", ({ display, ...school }) => {
  test("only uses courses in its catalog", () => {
    const known = (c: string) => c in school.courses || school.freePeriods.includes(c)
    for (const major of school.majors) {
      const { plan } = run(school, { type: "major", major })
      const used = [...allCourses(school, plan), ...school.slots.flatMap((s) => [s.initial ?? [], s.fallback ?? [], s.options?.(plan) ?? []].flat())]
      expect(used.filter((c) => !known(c))).toEqual([])
    }
  })

  test("every major starts within the limits", () => {
    for (const major of school.majors) {
      expect(planProblem(school, run(school, { type: "major", major }).plan), major).toBeNull()
    }
  })

  test("random clicking never breaks a plan", () => {
    for (let seed = 0; seed < 40; seed++) {
      const next = random(seed)
      let session = start(school)
      for (let i = 0; i < 25; i++) {
        const options = clicks(school, session)
        const action = options[Math.floor(next() * options.length)]!
        const before = structuredClone(session)
        const { session: after, toast } = act(school, session, action)
        const where = `seed ${seed}, click ${i}: ${JSON.stringify(action)}`

        expect(session, `${where} changed the old session`).toEqual(before)
        expect(planProblem(school, after.plan), where).toBeNull()
        if (toast?.kind === "error") expect(after.plan, where).toEqual(before.plan)
        if (toast?.undo) expect(act(school, after, { type: "undo" }).session.plan, where).toEqual(before.plan)
        expect(restore(school, JSON.parse(JSON.stringify(after.plan))), `${where} doesn't survive a save`).toEqual({ plan: after.plan, lostSome: false })
        for (const year of school.years) {
          expect(cardsMatch(school, after.plan, year), `${where}, ${year} shows something it doesn't count`).toBe(true)
          for (const d of dropdownsIn(school, after.plan, year)) expect(d.options, where).toContain(d.value)
        }
        // what the spreadsheet's formulas do has to match what the page counts
        for (const { year, courses, periods, aps } of planData(school, display, after.plan).years) {
          expect(new Set(courses.map((c) => c.name)), `${where}, ${year} download`).toEqual(coursesIn(school, after.plan, year))
          expect(Math.ceil(courses.reduce((sum, c) => sum + c.cost, 0)), `${where}, ${year} download periods`).toBe(periods)
          expect(courses.filter((c) => c.name.startsWith("AP ")).length, `${where}, ${year} download aps`).toBe(aps)
        }
        session = after
      }
    }
  })
})

test("one-semester courses share a row when they're the same length", () => {
  const school = { ...example, courses: { A: { periods: 1 }, B: { periods: 1, oneSemester: true }, C: { periods: 2, oneSemester: true }, D: { periods: 1, oneSemester: true } } }
  const cards = ["B", "A", "C", "D", "None (free period)"].map((course): Card => ({ key: course, course, from: "required" }))
  expect(rowsOf(school, cards).map((row) => row.map((c) => c.course))).toEqual([["B", "D"], ["A"], ["C"], ["None (free period)"]])
})

describe("old or broken saves", () => {
  const fresh = start(example).plan
  const saved = (changes: object) => restore(example, { ...fresh, ...changes })

  test("junk turns into a fresh plan", () => {
    for (const junk of [null, 5, "hi", [], {}, { picks: 3, electives: "x", credits: {} }]) {
      expect(restore(example, junk).plan).toEqual(fresh)
    }
  })

  test("a course that's gone is dropped and the rest stays", () => {
    const { plan, lostSome } = saved({
      major: "Rocketry",
      picks: { lower_lab: "Old Lab", upper_lab: "AP Launch Lab" },
      electives: { Lower: ["Kite Club", "Old Club", "constructor"], Upper: [] },
    })
    expect(lostSome).toBe(true)
    expect(plan.major).toBe("Rocketry")
    expect(plan.picks).toEqual({ lower_lab: "Garden Lab", upper_lab: "AP Launch Lab" })
    expect(plan.electives.Lower).toEqual(["Kite Club"])
  })

  test("a plan that breaks the limits now starts over", () => {
    const tooManyAps = { picks: { ...fresh.picks, upper_lab: "AP Launch Lab" }, electives: { Lower: [], Upper: ["AP Map Making"] } }
    expect(saved(tooManyAps)).toEqual({ plan: fresh, lostSome: true })
  })

  test("a slot added after the save gets its default, quietly", () => {
    expect(saved({ picks: { upper_lab: "AP Launch Lab" } })).toMatchObject({ plan: { picks: { lower_lab: "Garden Lab" } }, lostSome: false })
  })
})

describe("example school", () => {
  const upper = (plan: Plan) => coursesIn(example, plan, "Upper")
  const launch: Action = { type: "pick", slot: "upper_lab", value: "AP Launch Lab" }
  const add = (course: string, year = "Upper"): Action => ({ type: "addElective", course, year })

  test("counts periods and aps its own way", () => {
    const { plan } = run(example)
    // storytelling 2, hive care 2 but alternating, honey tasting one semester
    expect(countPeriods(example, upper(plan))).toBe(4)
    expect(countAps(example, upper(run(example, launch).plan))).toBe(1)
  })

  test("special rule: launching adds the safety class", () => {
    expect(upper(run(example).plan)).not.toContain("Launch Safety")
    expect(upper(run(example, launch).plan)).toContain("Launch Safety")
  })

  test("special rule: launching replaces first aid, and undo brings it back", () => {
    const { plan, toasts } = run(example, add("First Aid"), launch)
    expect(plan.electives.Upper).toEqual([])
    expect(toasts[1]).toEqual({ kind: "info", message: "Removed First Aid from upper year", undo: true })
    expect(run(example, add("First Aid"), launch, { type: "undo" }).plan.electives.Upper).toEqual(["First Aid"])
  })

  test("blocks a requirement that's already covered", () => {
    expect(run(example, launch, add("First Aid")).toasts[1]?.message).toBe("Can't add First Aid, Launch Safety already covers safety")
  })

  test("uses its own limits", () => {
    expect(run(example, launch, add("AP Map Making")).toasts[1]?.message).toBe("Too many APs upper year")
    const full = run(example, { type: "major", major: "Rocketry" }, launch, add("Kite Club"), add("AP Map Making"))
    expect(full.toasts.slice(1)).toEqual([null, null, { kind: "error", message: "Over 8 periods upper year", undo: false }])
  })

  test("taking a course earlier frees up the later spot", () => {
    const { plan, toasts } = run(example, launch, { type: "pick", slot: "lower_lab", value: "AP Launch Lab" })
    expect(plan.picks.upper_lab).toBe("None (free period)")
    expect(toasts[1]?.message).toBe("Upper lab is now a free period")
  })
})
