// every spot in the four years that isn't the same for everyone.
// ids match the field names in the python planner
import type { Plan, Slot } from "../../engine/types"
import {
  FREE, PHYSICS_C, PIG, SENIOR_MATH_AFTER, defaultJuniorHistory, defaultSeniorHistory, econIsCovered, electiveCoversGov,
  hasCredit, isAccelerated, juniorHistoryOptions, languageOf, majorCourses, majorCoversBoth, majorCoversGovOnly, majorHasMath,
  seniorHistoryDone, seniorHistoryOptions, seniorNeedsEcon, skippedLevelOne, tookCalcJunior,
} from "./rules"

const BIO = "Biology/Living Environment"

const SENIOR_ENGLISH = [
  "AP English Literature & Composition", "Creative Writing", "Film & Literature", "Graphic Novels", "Journalism",
  "Science Fiction & Fantasy", "Mystery, Horror & the Supernatural", "Live, Love, & Death", "Drama", "Yearbook",
]

const freshman: Slot[] = [
  {
    id: "f_sci", year: "Freshman", label: "Freshman science",
    initial: "Regents Biology",
    options: () => ["Regents Physics", "AP Biology"],
    locked: (plan) => !hasCredit(plan, BIO),
  },
  {
    id: "f_math", year: "Freshman",
    courses: (plan) =>
      isAccelerated(plan) ? ["Algebra II"] : hasCredit(plan, "Algebra I") ? ["Geometry"] : ["Algebra I", "Geometry"],
  },
  {
    id: "f_lang", year: "Freshman", label: "Freshman language",
    courses: (plan) => [`${languageOf(plan)} ${skippedLevelOne(plan) ? "II" : "I"}`],
  },
]

const sophomore: Slot[] = [
  {
    id: "so_eng", year: "Sophomore", label: "Sophomore English",
    initial: "English 10", fallback: "English 10",
    options: () => ["English 10", "AP Capstone Seminar"],
  },
  {
    id: "so_hist", year: "Sophomore", label: "Sophomore history",
    initial: "AP European History", fallback: "Regents Global History",
    options: () => ["AP European History", "AP World History", "Regents Global History"],
  },
  { id: "so_math", year: "Sophomore", courses: (plan) => [isAccelerated(plan) ? "Pre-Calculus" : "Algebra II"] },
  {
    id: "so_lang", year: "Sophomore",
    courses: (plan) => [`${languageOf(plan)} ${skippedLevelOne(plan) ? "III" : "II"}`],
  },
]

const junior: Slot[] = [
  {
    id: "j_eng", year: "Junior", label: "Junior English",
    when: (plan) => plan.major !== "LIU Pharmacy",   // ap lang is part of that major
    initial: "English 11", fallback: "English 11", onMajorChange: () => "English 11",
    options: () => ["AP English Language & Composition", "English 11"],
  },
  {
    id: "j_his", year: "Junior", label: "Junior history",
    when: (plan) =>
      !(hasCredit(plan, "US History") && majorCoversBoth(plan)) &&
      ![FREE.econSenior, FREE.govSenior].includes(plan.picks.j_his!),
    initial: "Regents US History", fallback: "Regents US History", onMajorChange: defaultJuniorHistory,
    options: juniorHistoryOptions,
  },
  {
    // gov and econ are a semester each, so picking one junior year brings the other
    id: "j_his_other_half", year: "Junior",
    courses: (plan) => {
      if (econIsCovered(plan)) return []
      if (plan.picks.j_his === PIG) return ["Economics"]
      const needsGov = plan.picks.j_his === "Economics" && !majorCoversGovOnly(plan) && !electiveCoversGov(plan)
      return needsGov ? [plan.picks.sn_gov!] : []
    },
  },
  {
    id: "j_phys", year: "Junior", label: "Junior science",
    when: (plan) =>
      plan.picks.f_sci !== "Regents Physics" && !majorHasPhysics(plan) &&
      !plan.electives.Junior!.includes("AP Physics I") && !plan.electives.Senior!.includes("AP Physics I"),
    initial: "Regents Physics", onMajorChange: () => "Regents Physics",
    options: () => ["Regents Physics", "AP Physics I"],
    hideIfStuck: true,
  },
  {
    id: "j_math", year: "Junior", label: "Junior math",
    initial: "Pre-Calculus", onMajorChange: (plan) => (isAccelerated(plan) ? plan.picks.j_math! : "Pre-Calculus"),
    options: (plan) => [
      ...(isAccelerated(plan) ? [] : ["Pre-Calculus"]),
      ...(plan.major === "Applied Mathematics" ? [] : ["AP Calculus AB"]),
      "AP Calculus BC",
    ],
  },
  { id: "j_lang", year: "Junior", when: (plan) => !skippedLevelOne(plan), courses: (plan) => [`${languageOf(plan)} III`] },
]

const senior: Slot[] = [
  {
    id: "sn_eng", year: "Senior", label: "Senior English",
    initial: "Creative Writing", fallback: "Creative Writing", onMajorChange: () => "Creative Writing",
    options: (plan) => [...(plan.picks.so_eng === "AP Capstone Seminar" ? ["AP Capstone Research"] : []), ...SENIOR_ENGLISH],
  },
  {
    id: "sn_his", year: "Senior", label: "Senior history",
    when: (plan) => !seniorHistoryDone(plan),
    initial: PIG, fallback: PIG, onMajorChange: defaultSeniorHistory,
    repeats: (pick, earlier) => earlier.has(pick) || earlier.has("Economics"),
    courses: (plan) => {
      if (electiveCoversGov(plan)) return ["Economics"]
      return [plan.picks.sn_his!, ...(seniorNeedsEcon(plan) ? ["Economics"] : [])]
    },
    options: seniorHistoryOptions,
  },
  {
    id: "sn_gov", year: "Senior", label: "Senior government",
    when: (plan) =>
      !seniorHistoryDone(plan) && plan.picks.sn_his === "Economics" && !majorCoversGovOnly(plan) && !electiveCoversGov(plan),
    initial: PIG, fallback: PIG, onMajorChange: () => PIG,
    options: () => ["AP US Government", PIG, "AP Comparative Government"],
  },
  {
    id: "sn_math", year: "Senior", label: "Senior math",
    initial: "AP Calculus BC",
    onMajorChange: (plan) => {
      if (!isAccelerated(plan)) return "AP Calculus BC"
      return plan.major === "Applied Mathematics" && plan.picks.j_math === "AP Calculus AB" ? "AP Calculus BC" : "Multivariable Calculus"
    },
    options: (plan) => {
      if (!tookCalcJunior(plan)) return SENIOR_MATH_AFTER["Pre-Calculus"]!
      return ["Multivariable Calculus", "Linear Algebra", ...(plan.picks.j_math === "AP Calculus AB" ? ["AP Calculus BC"] : [])]
    },
    showAll: (plan) => !tookCalcJunior(plan),
    locked: (plan) => plan.major === "Applied Mathematics",
    // up to them after calc junior year, unless the major needs it
    optional: (plan) => tookCalcJunior(plan) && !majorHasMath(plan),
  },
  {
    id: "sn_phys_2", year: "Senior", group: "senior physics",
    when: isPhysicsMajor, optional: isPhysicsMajor, startsOff: true,
    courses: () => ["AP Physics II"],
  },
  {
    id: "sn_phys_c", year: "Senior", group: "senior physics",
    when: isPhysicsMajor, optional: isPhysicsMajor,
    initial: "AP Physics C: Electricity & Magnetism",
    options: () => PHYSICS_C,
    showAll: () => true,
  },
]

function isPhysicsMajor(plan: Plan): boolean {
  return plan.major === "Physics"
}

function majorHasPhysics(plan: Plan): boolean {
  return majorCourses(plan, "Junior").includes("AP Physics I")
}

export const SLOTS: Slot[] = [...freshman, ...sophomore, ...junior, ...senior]
