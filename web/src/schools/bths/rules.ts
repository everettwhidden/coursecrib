// the rules that only make sense at brooklyn tech, as questions about a plan
import type { Plan } from "../../engine/types"
import { COURSES, LANGUAGES, MAJOR_INFO } from "./catalog"

export const PIG = "Participation in Government"
export const FREE = {
  econSenior: "None (free period, econ senior year)",
  econJunior: "None (free period, econ junior year)",
  govSenior: "None (free period, gov senior year)",
  govJunior: "None (free period, gov junior year)",
}
export const PHYSICS_C = ["AP Physics C: Mechanics", "AP Physics C: Electricity & Magnetism"]

const CALCS = ["AP Calculus AB", "AP Calculus BC"]
const MAJOR_MATH = ["Pre-Calculus", ...CALCS, "Multivariable Calculus"]
const HIGHER_LANGUAGE = [...LANGUAGES.map((l) => `AP ${baseOf(l)} Language & Culture`), "Advanced Spanish"]

export const hasCredit = (plan: Plan, credit: string) => plan.credits.includes(credit)

// ---------- majors ----------

export function majorCourses(plan: Plan, year: string): string[] {
  if (year !== "Junior" && year !== "Senior") return []
  // physics majors pick theirs, see the senior physics slots
  if (plan.major === "Physics" && year === "Senior") return ["Modern Physics"]

  let courses = MAJOR_INFO[plan.major]![year]
  if (plan.picks.f_sci === "AP Biology") {
    // already took ap bio freshman year
    if (year === "Junior") courses = courses.map((c) => (c === "AP Biology" ? "AP Chemistry" : c))
    else if (plan.major === "LIU Pharmacy") courses = courses.filter((c) => c !== "AP Biology")
  }
  // a major's math goes through the math dropdowns instead
  return courses.filter((c) => !MAJOR_MATH.includes(c))
}

export const majorHasMath = (plan: Plan) => MAJOR_INFO[plan.major]!.Senior.some((c) => MAJOR_MATH.includes(c))

// ---------- math ----------

export const isAccelerated = (plan: Plan) => hasCredit(plan, "Geometry")
export const tookCalcJunior = (plan: Plan) => isAccelerated(plan) || CALCS.includes(plan.picks.j_math!)

// senior math to try after each junior math, best first
export const SENIOR_MATH_AFTER: Record<string, string[]> = {
  "AP Calculus BC": ["Multivariable Calculus", "Linear Algebra"],
  "AP Calculus AB": ["AP Calculus BC", "Multivariable Calculus", "Linear Algebra"],
  "Pre-Calculus": ["AP Calculus BC", "AP Calculus AB"],
}

// ---------- languages ----------

export function baseOf(language: string): string {
  return language.split(" ")[0]!   // "Spanish I" -> "Spanish"
}

export const languageOf = (plan: Plan) => baseOf(plan.settings.language!)
export const skippedLevelOne = (plan: Plan) => hasCredit(plan, "Language")
export const isWrongLanguage = (plan: Plan, course: string) =>
  HIGHER_LANGUAGE.includes(course) && !course.includes(languageOf(plan))

// ---------- gov and econ ----------

const covered = (courses: string[]) => new Set(courses.flatMap((c) => COURSES[c]?.covers ?? []))
const byMajor = (plan: Plan) => covered([...majorCourses(plan, "Junior"), ...majorCourses(plan, "Senior")])
const byElective = (plan: Plan) => covered([...plan.electives.Junior!, ...plan.electives.Senior!])

// liu pharmacy, ap macro with gov is part of the major
export const majorCoversBoth = (plan: Plan) => byMajor(plan).has("econ") && byMajor(plan).has("gov")
// law & society
export const majorCoversGovOnly = (plan: Plan) => byMajor(plan).has("gov") && !byMajor(plan).has("econ")
// finance, or an elective
export const econIsCovered = (plan: Plan) => byMajor(plan).has("econ") || byElective(plan).has("econ")
export const electiveCoversGov = (plan: Plan) => byElective(plan).has("gov")

// the major or junior year already took care of it, so senior year has no history
export const seniorHistoryDone = (plan: Plan) =>
  majorCoversBoth(plan) || plan.picks.j_his === "Economics" || plan.picks.j_his === PIG

export function defaultJuniorHistory(plan: Plan): string {
  if (!hasCredit(plan, "US History")) return "Regents US History"
  return majorCoversGovOnly(plan) ? "Economics" : PIG
}

export const defaultSeniorHistory = (plan: Plan) =>
  majorCoversGovOnly(plan) || electiveCoversGov(plan) ? "Economics" : PIG

export function juniorHistoryOptions(plan: Plan): string[] {
  // still need us history, so gov, econ and free periods have to wait
  if (!hasCredit(plan, "US History")) return ["AP US History", "Regents US History", "AP African American Studies"]
  if (econIsCovered(plan)) return ["AP US History", PIG, "AP African American Studies", FREE.govSenior]
  if (majorCoversGovOnly(plan)) return ["AP US History", "Economics", "AP African American Studies", FREE.econSenior]
  return ["AP US History", PIG, "AP African American Studies", FREE.econSenior]
}

export function seniorHistoryOptions(plan: Plan): string[] {
  const credit = hasCredit(plan, "US History")
  const gov = electiveCoversGov(plan) ? ["AP US Government"] : ["AP US Government", PIG, "AP Comparative Government"]
  if (econIsCovered(plan)) return [...gov, ...(credit ? [FREE.govJunior] : [])]
  return [
    "AP Macroeconomics with Government",
    // econ only needs to be picked when gov is already covered
    ...(majorCoversGovOnly(plan) || electiveCoversGov(plan) ? ["Economics"] : []),
    ...gov,
    ...(credit ? [FREE.econJunior] : []),
  ]
}

// a senior gov class without econ in it needs the other semester filled
export function seniorNeedsEcon(plan: Plan): boolean {
  const pick = covered([plan.picks.sn_his!])
  return pick.has("gov") && !pick.has("econ") && !econIsCovered(plan) && !electiveCoversGov(plan)
}
