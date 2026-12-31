// replays every case the python planner saved in tests/fixtures/plans.json
import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import { act, start } from "../../engine/actions"
import { coursesIn, countAps, countPeriods, dropdownsIn } from "../../engine/plan"
import type { Action, Plan, Toast } from "../../engine/types"
import { bths } from "."

type SavedAction = [string, ...(string | boolean)[]]

interface SavedStep {
  action: SavedAction
  toast: Toast | null
  sidebar?: { major: string; language: string; credits: string[] }
  years?: {
    year: string
    courses: string[]
    periods: number
    ap_count: number
    dropdowns: { handler: string; value: string; options: string[]; on?: boolean }[]
  }[]
}

const cases: { name: string; steps: SavedStep[] }[] = JSON.parse(
  readFileSync(new URL("../../../../tests/fixtures/plans.json", import.meta.url), "utf-8"),
)

// python handler names to engine actions
function toAction([handler, ...args]: SavedAction): Action {
  const [first, second] = args as [string, string]
  switch (handler) {
    case "undo_last": return { type: "undo" }
    case "change_major": return { type: "major", major: first }
    case "toggle_pre_credit": return { type: "credit", credit: first, on: args[1] as boolean }
    case "change_pre_language": return { type: "setting", setting: "language", value: first }
    case "add_course": return { type: "addElective", course: first, year: second }
    case "delete_course": return { type: "removeElective", course: first, year: second }
    case "toggle_sn_math": return { type: "toggle", slot: "sn_math" }
    case "toggle_senior_physics": return { type: "toggle", slot: first === "AP Physics II" ? "sn_phys_2" : "sn_phys_c" }
  }
  if (!handler.startsWith("change_")) throw new Error(`don't know ${handler}`)
  return { type: "pick", slot: handler.replace("change_", ""), value: first }
}

const sidebar = (plan: Plan) => ({
  major: plan.major,
  language: plan.settings.language,
  credits: bths.credits.filter((c) => plan.credits.includes(c)),
})

const years = (plan: Plan) =>
  bths.years.map((year) => {
    const courses = coursesIn(bths, plan, year)
    return {
      year,
      courses: [...courses].sort(),
      periods: countPeriods(bths, courses),
      ap_count: countAps(bths, courses),
      dropdowns: dropdownsIn(bths, plan, year).map(({ slot, ...rest }) => ({ handler: `change_${slot}`, ...rest })),
    }
  })

test("the fixtures loaded", () => {
  expect(cases.length).toBeGreaterThan(300)
})

test.each(cases)("$name", ({ steps }) => {
  let session = start(bths)
  for (const step of steps) {
    const result = act(bths, session, toAction(step.action))
    session = result.session
    const live = { action: step.action, toast: result.toast }
    const full = { ...live, sidebar: sidebar(session.plan), years: years(session.plan) }
    expect(step.years ? full : live).toEqual(step)
  }
})
