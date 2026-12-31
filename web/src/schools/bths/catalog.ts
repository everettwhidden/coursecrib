// the converted json, reshaped into what the engine wants
import type { Course } from "../../engine/types"
import coursesJson from "./data/courses.json"
import listsJson from "./data/lists.json"
import majorsJson from "./data/majors.json"
import summariesJson from "./data/summaries.json"

interface CourseInfo {
  description: string
  periods: number
  semesters?: number
  credits: number
  isElective: boolean
  subject: string
  grades?: string[]
  availableGrades?: string[]
  covers?: string[]
  allowMultiple?: boolean
  lunchOrGym?: boolean
  color?: string
}

interface MajorInfo {
  url: string
  room: string
  note?: string
  Junior: string[]
  Senior: string[]
}

export const COURSE_INFO: Record<string, CourseInfo> = coursesJson
export const MAJOR_INFO: Record<string, MajorInfo> = majorsJson
export const SUMMARIES: Record<string, string> = summariesJson
export const LANGUAGES = listsJson.languages
export const ALTERNATING_PAIRS = listsJson.alternatingPairs
export const ALTERNATES_WITH_GYM = listsJson.alternatesWithGym

const ALTERNATING = [...ALTERNATING_PAIRS.flat(), ...ALTERNATES_WITH_GYM]

// "AP US Government / Constitutional Law" also counts as each half
function halves(name: string): string[] | undefined {
  return name.includes(" / ") ? name.split(" / ") : undefined
}

function toCourse(name: string, info: CourseInfo): Course {
  // language I's aren't marked as electives but can be taken as a second language
  const canAdd = info.isElective || LANGUAGES.includes(name)
  return {
    periods: info.periods,
    oneSemester: info.semesters === 1,
    alternates: ALTERNATING.includes(name),
    isAp: name.startsWith("AP "),
    electiveYears: canAdd ? (info.availableGrades ?? ["Junior", "Senior"]) : undefined,
    repeatable: info.allowMultiple,
    covers: info.covers,
    includes: halves(name),
  }
}

export const COURSES: Record<string, Course> = Object.fromEntries(
  Object.entries(COURSE_INFO).map(([name, info]) => [name, toCourse(name, info)]),
)
