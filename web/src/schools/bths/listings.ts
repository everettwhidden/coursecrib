// what the explore page shows
import type { Listing } from "../../engine/explore"
import type { Catalog } from "../../ui/display"
import { COURSE_INFO, MAJOR_INFO, SUMMARIES } from "./catalog"
import listsJson from "./data/lists.json"

function toListing(name: string): Listing {
  const info = COURSE_INFO[name]!
  const majors = Object.keys(MAJOR_INFO).filter((m) => MAJOR_INFO[m]!.Junior.includes(name) || MAJOR_INFO[m]!.Senior.includes(name))
  // what kind of credit it is, not whether you have to take it. the core list is hand picked so it wins
  const credit = listsJson.coreCourses.includes(name) ? "Core" : info.isElective ? "Elective" : majors.length ? "Major" : "Core"
  return {
    name,
    summary: SUMMARIES[name] ?? "",
    description: info.description,
    subject: info.subject ?? "Other",
    grades: info.grades ?? info.availableGrades ?? (info.isElective ? ["Junior", "Senior"] : []),
    periods: info.periods,
    semesters: info.semesters ?? 2,
    isAp: listsJson.apCourses.includes(name),
    isElective: info.isElective,
    credit,
    majors,
  }
}

export const bthsCatalog: Catalog = {
  courses: Object.keys(COURSE_INFO).map(toListing),
  subjects: [
    "Math", "Science", "Engineering", "Computer Science", "English", "History & Social Science", "World Languages",
    "Law", "Business & Finance", "Art & Media", "Music & Theater", "Health & PE", "Other",
  ],
  shortYears: { Freshman: "Fr", Sophomore: "So", Junior: "Jr", Senior: "Sr" },
  disclaimer:
    "Course information comes from online sources and personal knowledge, so check with your guidance counselor if you're unsure. " +
    "Some descriptions were written with AI when the Brooklyn Tech website didn't have them, and may contain mistakes.",
  feedbackUrl: "https://docs.google.com/forms/d/e/1FAIpQLSebmbV4Ce9doWAPPl86DheyuMYkaYKGf_dxDp0k2z1sfz0BSQ/viewform?usp=header",
}
