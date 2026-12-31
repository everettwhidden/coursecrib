// the explore page's search, filters and sorting

export interface Listing {
  name: string
  summary: string
  description: string
  subject: string
  grades: string[]    // years it's open to
  periods: number
  semesters: number
  isAp: boolean
  isElective: boolean
  credit: string      // "Core", "Major" or "Elective"
  majors: string[]    // majors that require it
  requiredIn: { year: string; majors: string[] }[]   // same majors, by the year they take it
  credits: number
  links: { label: string; url: string; tip?: string }[]
  notAClass?: boolean // like a lunch period, never suggested
}

export const TYPES = ["AP", "Elective", "Non-elective"]
export const PERIODS = ["1 period", "2 periods"]
export const SEMESTERS = ["1 semester", "2 semesters"]
export const ORDERS = ["A-Z", "Z-A", "Grade level"]

// what's picked in each group, empty = anything
export interface Filters {
  grades: string[]
  types: string[]
  subjects: string[]
  majors: string[]
  periods: string[]
  semesters: string[]
}

export const NO_FILTERS: Filters = { grades: [], types: [], subjects: [], majors: [], periods: [], semesters: [] }

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

// a course needs one of the picks from every group
const passes = (picked: string[], has: string[]) => !picked.length || picked.some((p) => has.includes(p))

export function findCourses(courses: Listing[], years: string[], search: string, filters: Filters, order: string): Listing[] {
  const query = search.trim().toLowerCase()
  const found = courses.filter((c) =>
    (c.name.toLowerCase().includes(query) || c.description.toLowerCase().includes(query)) &&
    // ap is its own thing, "AP" + "Elective" means ap electives
    (!filters.types.includes("AP") || c.isAp) &&
    passes(filters.types.filter((t) => t !== "AP"), [c.isElective ? "Elective" : "Non-elective"]) &&
    passes(filters.grades, c.grades) &&
    passes(filters.subjects, [c.subject]) &&
    passes(filters.majors, c.majors) &&
    passes(filters.periods, [plural(c.periods, "period")]) &&
    passes(filters.semesters, [plural(c.semesters, "semester")]))

  const byName = (a: Listing, b: Listing) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1)
  if (order === "Z-A") return found.sort((a, b) => byName(b, a))
  if (order === "Grade level") {
    // youngest year that can take it. no years listed goes last
    const rank = (c: Listing) => (c.grades.length ? Math.min(...c.grades.map((g) => years.indexOf(g))) : years.length)
    return found.sort((a, b) => rank(a) - rank(b) || byName(a, b))
  }
  return found.sort(byName)
}
