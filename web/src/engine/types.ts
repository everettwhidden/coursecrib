// what a school has to provide, and what a student's plan looks like.
// nothing in this folder knows about any real school

export interface Course {
  periods: number
  oneSemester?: boolean     // two of these share a slot
  alternates?: boolean      // double period that trades days with something else, so it costs one less
  isAp?: boolean
  electiveYears?: string[]  // years it can be added as an elective, missing = never
  repeatable?: boolean      // can be taken more than one year
  covers?: string[]         // requirements it takes care of, like "econ"
  includes?: string[]       // other courses this one counts as
}

export interface Plan {
  major: string
  credits: string[]                     // taken before freshman year
  settings: Record<string, string>      // sidebar pickers that aren't a course in some year
  picks: Record<string, string>         // slot id -> course
  off: string[]                         // optional slots that are switched off
  electives: Record<string, string[]>   // year -> courses
}

// one spot in a year. either the student picks from `options`, or `courses` works it out
export interface Slot {
  id: string
  year: string
  label?: string                            // "Junior math", for toasts. no label = changes stay quiet
  when?: (plan: Plan) => boolean            // is this spot in the plan at all
  courses?: (plan: Plan) => string[]        // what it adds to the year, the pick by default

  // only for slots with a dropdown
  initial?: string
  options?: (plan: Plan) => string[]
  locked?: (plan: Plan) => boolean          // still counts, but there's nothing to choose
  showAll?: (plan: Plan) => boolean         // list options even if they're taken or over the ap limit
  hideIfStuck?: boolean                     // no dropdown when only one option is left
  fallback?: string                         // replaces a pick that's already taken in an earlier year
  repeats?: (pick: string, earlier: Set<string>) => boolean   // is it already taken, if it's not just the name
  onMajorChange?: (plan: Plan) => string    // the pick after switching major. missing = keep it

  // only for slots with a +/x button
  optional?: (plan: Plan) => boolean
  startsOff?: boolean
  group?: string                            // at least one slot in a group has to stay on
}

export interface Setting {
  id: string
  options: string[]
  initial: string
  controls?: string   // slot this directly changes, so it isn't announced as a side effect
}

export type Action =
  | { type: "major"; major: string }
  | { type: "credit"; credit: string; on: boolean }
  | { type: "setting"; setting: string; value: string }
  | { type: "pick"; slot: string; value: string }
  | { type: "toggle"; slot: string }
  | { type: "addElective"; course: string; year: string }
  | { type: "removeElective"; course: string; year: string }
  | { type: "undo" }

export interface Toast {
  kind: "info" | "error"
  message: string
  undo: boolean
}

export interface School {
  name: string
  years: string[]   // youngest first
  limits: { periods: number; aps: number }
  courses: Record<string, Course>
  freePeriods: string[]   // dropdown options that aren't a class
  majors: string[]
  initialMajor: string
  credits: string[]
  settings: Setting[]
  required: Record<string, string[]>   // year -> courses everyone takes
  slots: Slot[]                        // in the order toasts and dropdowns use

  majorCourses: (plan: Plan, year: string) => string[]

  // special rules: change `plan` to follow up on what the student just did.
  // return note to add to the toast, or block to cancel the whole thing
  react?: (plan: Plan, action: Action, before: Plan, fits: (year: string) => boolean) => { note?: string; block?: string } | void

  // extra limits on what shows up in the add course list
  canOffer?: (plan: Plan, course: string, year: string, coursesIn: (year: string) => Set<string>) => boolean
}

export interface Session {
  plan: Plan
  undo: Plan | null
}
