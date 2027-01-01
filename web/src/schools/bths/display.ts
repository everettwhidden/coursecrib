import type { Display } from "../../ui/display"
import { ALTERNATING_PAIRS, ALTERNATES_WITH_GYM, COURSE_INFO, MAJOR_INFO, SUMMARIES } from "./catalog"
import { bthsHelp } from "./help"
import { bthsHome } from "./home"
import { bthsCatalog } from "./listings"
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
  shortName: "Brooklyn Tech",
  kinds: [
    { id: "English", color: "light-dark(#dfae5a, #9c7516)" },
    { id: "Social Studies", color: "light-dark(#a088cf, #674ea0)" },
    { id: "Math", color: "light-dark(#5f9fd6, #2662a0)" },
    { id: "Science", color: "light-dark(#74bd80, #507630)" },
    { id: "Language", color: "light-dark(#d98f63, #aa5a28)" },
    { id: "Required", color: "light-dark(#d87575, #a03648)" },
    { id: "Major", color: "light-dark(#d87575, #a03648)", major: true },
    { id: "Elective", color: "light-dark(#35bda6, #068278)" },
    { id: "Phys Ed/Lunch", color: "light-dark(#858589, #3c3c3c)", last: true },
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
  creditsTitle: "Middle school credits",
  creditLabel: (credit, plan) => {
    if (credit === "Language") return plan.settings.language!
    return credit === "Biology/Living Environment" ? "Biology" : credit
  },
  settingLabel: baseOf,
  summary: (course) => SUMMARIES[course],
  subject: (course) => COURSE_INFO[course]?.subject ?? "Other",
  catalog: bthsCatalog,
  help: bthsHelp,
  home: bthsHome,
}
