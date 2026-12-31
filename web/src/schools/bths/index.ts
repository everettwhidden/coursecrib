import { countAps, coursesIn } from "../../engine/plan"
import type { Action, Plan, School } from "../../engine/types"
import { COURSES, LANGUAGES, MAJOR_INFO } from "./catalog"
import {
  FREE, PHYSICS_C, PIG, SENIOR_MATH_AFTER, defaultJuniorHistory, defaultSeniorHistory, isWrongLanguage,
  languageOf, majorCourses, skippedLevelOne, tookCalcJunior,
} from "./rules"
import { SLOTS } from "./slots"

const EVERY_YEAR = ["Physical Education", "Lunch"]

export const bths: School = {
  name: "Brooklyn Technical High School",
  years: ["Freshman", "Sophomore", "Junior", "Senior"],
  limits: { periods: 10, aps: 3 },
  courses: COURSES,
  freePeriods: Object.values(FREE),
  majors: Object.keys(MAJOR_INFO),
  initialMajor: "Aerospace Engineering",
  credits: ["Algebra I", "Geometry", "US History", "Biology/Living Environment", "Language"],
  settings: [{ id: "language", options: LANGUAGES, initial: "Spanish I", controls: "f_lang" }],
  required: {
    Freshman: ["English 9", "Design & Drafting for Production (DDP)", "Pre-AP World History", ...EVERY_YEAR],
    Sophomore: ["AP Computer Science Principles", "Health Education", "Regents Chemistry", ...EVERY_YEAR],
    Junior: EVERY_YEAR,
    Senior: EVERY_YEAR,
  },
  slots: SLOTS,
  majorCourses,
  react,
  canOffer,
}

function dropElectives(plan: Plan, year: string, unwanted: (course: string) => boolean) {
  plan.electives[year] = plan.electives[year]!.filter((c) => !unwanted(c))
}

function react(plan: Plan, action: Action, before: Plan, fits: (year: string) => boolean) {
  if (action.type === "credit") return creditChanged(plan, action.credit, action.on, fits)

  if (action.type === "setting") {
    // ap spanish and advanced spanish don't make sense for a french student
    for (const year of ["Junior", "Senior"]) dropElectives(plan, year, (c) => isWrongLanguage(plan, c))
  }

  if (action.type !== "pick") return
  const { slot, value } = action

  if (slot === "so_eng") {
    // seminar leads to research, and research needs seminar
    if (value === "AP Capstone Seminar") {
      if (seniorApCount(plan) < bths.limits.aps) plan.picks.sn_eng = "AP Capstone Research"
    } else if (plan.picks.sn_eng === "AP Capstone Research") plan.picks.sn_eng = "Creative Writing"
  }

  if (slot === "j_his") juniorHistoryChanged(plan, before.picks.j_his!, value)

  if (slot === "sn_his") {
    if (value === FREE.econJunior) plan.picks.j_his = "Economics"
    if (value === FREE.govJunior) plan.picks.j_his = PIG
  }

  if (slot === "j_math" && !pickSeniorMath(plan, fits)) {
    return { block: "No senior math fits with that, free up a period or an AP first" }
  }

  if (slot === "sn_math") dropElectives(plan, "Senior", (c) => c === value)
}

const seniorApCount = (plan: Plan) => countAps(bths, coursesIn(bths, plan, "Senior"))

function creditChanged(plan: Plan, credit: string, on: boolean, fits: (year: string) => boolean): { note?: string } | void {
  if (credit === "US History") {
    plan.picks.j_his = defaultJuniorHistory(plan)
    plan.picks.sn_his = defaultSeniorHistory(plan)
  }
  if (credit === "Biology/Living Environment") plan.picks.f_sci = on ? "Regents Physics" : "Regents Biology"
  if (credit !== "Geometry") return

  // bc if junior year has room for its 2 periods, otherwise ab
  plan.picks.j_math = on ? "AP Calculus BC" : "Pre-Calculus"
  const tooFull = on && !fits("Junior")
  if (tooFull) plan.picks.j_math = "AP Calculus AB"
  pickSeniorMath(plan, fits)
  if (tooFull) return { note: "Junior math set to AP Calc AB, BC doesn't fit" }
}

// first senior math after this junior math that fits. false if none do
function pickSeniorMath(plan: Plan, fits: (year: string) => boolean): boolean {
  return SENIOR_MATH_AFTER[plan.picks.j_math!]!.some((option) => {
    plan.picks.sn_math = option
    return fits("Senior")
  })
}

// whichever half of gov and econ just left junior year has to happen senior year
function juniorHistoryChanged(plan: Plan, was: string, now: string) {
  const econLeft = ["Economics", FREE.econSenior].includes(was) && now !== "Economics"
  const govLeft = [PIG, FREE.govSenior].includes(was) && now !== PIG
  if (now === FREE.econSenior || econLeft) {
    plan.picks.sn_his = "Economics"
    dropElectives(plan, "Senior", (c) => c === "AP Macroeconomics with Government")
  }
  if (now === FREE.govSenior || govLeft) {
    plan.picks.sn_his = PIG
    dropElectives(plan, "Senior", (c) => c === "AP US Government" || c === "AP Comparative Government")
  }
}

function canOffer(plan: Plan, course: string, year: string, coursesIn: (year: string) => Set<string>): boolean {
  const language = languageOf(plan)
  // picked from the senior history dropdown, as an elective it would repeat econ
  if (course === "AP Macroeconomics with Government") return false
  if (course === "Linear Algebra" || course === "Multivariable Calculus") return tookCalcJunior(plan)

  const [mechanics, electricity] = PHYSICS_C as [string, string]
  if (course === mechanics && coursesIn("Senior").has(electricity)) return false
  // physics majors get these from their own cards
  if (plan.major === "Physics" && (course === "AP Physics II" || PHYSICS_C.includes(course))) return false

  if (isWrongLanguage(plan, course)) return false
  // the ap language class comes after level iii, so only skipping level i makes it fit junior year
  if (course === "Advanced Spanish" || course === `AP ${language} Language & Culture`) {
    return year === "Senior" || skippedLevelOne(plan)
  }

  // a second language, once they've finished their own
  if (LANGUAGES.includes(course)) {
    const finished = year === "Senior" || (year === "Junior" && coursesIn("Sophomore").has(`${language} III`))
    return finished && !course.startsWith(language)
  }
  return true
}
