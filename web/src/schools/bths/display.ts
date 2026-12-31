import type { Display } from "../../ui/display"
import { ALTERNATING_PAIRS, ALTERNATES_WITH_GYM, COURSE_INFO, MAJOR_INFO, SUMMARIES } from "./catalog"
import { baseOf, majorHasMath } from "./rules"

// catalog subject -> card label
const SUBJECT_KINDS: Record<string, string> = {
  "English": "English",
  "History & Social Science": "Social Studies",
  "Science": "Science",
  "Math": "Math",
  "World Languages": "Language",
}

export const bthsDisplay: Display = {
  kinds: [
    { id: "English", color: "light-dark(rgb(234 194 17), rgb(235 192 0))" },
    { id: "Social Studies", color: "light-dark(#a53effdb, #640cf1)" },
    { id: "Science", color: "light-dark(rgb(41 210 86), rgb(0 171 46))" },
    { id: "Math", color: "light-dark(rgb(7 127 255), rgb(0 121 249))" },
    { id: "Language", color: "light-dark(rgb(237 119 23), rgb(233 97 0))" },
    { id: "Required", color: "light-dark(rgb(205 16 88), rgb(210 17 91))" },
    { id: "Major", color: "light-dark(rgb(205 16 88), rgb(210 17 91))" },
    { id: "Elective", color: "light-dark(#00b4d8, #00e5ff)" },
    { id: "Phys Ed/Lunch", color: "light-dark(#6b6767a3, #5e5e5e)" },
  ],

  kindOf: ({ course, from, slot }, plan) => {
    if (from === "elective") return "Elective"
    if (from === "major" || slot?.startsWith("sn_phys")) return "Major"
    if (slot?.endsWith("_math") && slot !== "f_math" && slot !== "so_math" && majorHasMath(plan)) return "Major"
    if (slot?.endsWith("_eng")) return "English"   // yearbook counts as english but isn't filed under it
    const info = COURSE_INFO[course]
    if (info?.lunchOrGym) return "Phys Ed/Lunch"
    return SUBJECT_KINDS[info?.subject ?? ""] ?? "Required"
  },

  hint: (course, year) => {
    const partner = ALTERNATING_PAIRS.find((p) => p.includes(course))?.find((c) => c !== course)
    if (partner && year.includes(partner)) return `Double period, alternates daily with ${partner}`
    if (ALTERNATES_WITH_GYM.includes(course)) return "Double period, alternates daily with Phys Ed"
  },

  majorNote: (major) => MAJOR_INFO[major]?.note,
  majorsLink: "https://www.bths.edu/apps/pages/index.jsp?uREC_ID=222176&type=d&termREC_ID=&pREC_ID=1201473f",
  creditsTitle: "Already took in middle school",
  creditLabel: (credit, plan) => {
    if (credit === "Language") return plan.settings.language!
    return credit === "Biology/Living Environment" ? "Biology" : credit
  },
  settingLabel: baseOf,
  summary: (course) => SUMMARIES[course],
  subject: (course) => COURSE_INFO[course]?.subject ?? "Other",
}
