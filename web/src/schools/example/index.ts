// a made up school, just big enough to show the engine isn't built around one place
import type { Plan, School } from "../../engine/types"

const MAJOR_COURSES: Record<string, string[]> = {
  Rocketry: ["Engine Building"],
  Beekeeping: ["Hive Care", "Honey Tasting"],
}

const flies = (plan: Plan) => plan.picks.upper_lab === "AP Launch Lab"

export const example: School = {
  name: "Example Academy",
  years: ["Lower", "Upper"],
  limits: { periods: 8, aps: 1 },
  courses: {
    "Storytelling": { periods: 2 },
    "Number Games": { periods: 2 },
    "Garden Lab": { periods: 1 },
    "AP Launch Lab": { periods: 2, isAp: true },
    "AP Map Making": { periods: 1, isAp: true, electiveYears: ["Lower", "Upper"] },
    "Launch Safety": { periods: 1, covers: ["safety"] },
    "First Aid": { periods: 1, electiveYears: ["Upper"], covers: ["safety"] },
    "Kite Club": { periods: 1, electiveYears: ["Lower", "Upper"], repeatable: true },
    "Engine Building": { periods: 2 },
    "Hive Care": { periods: 2, alternates: true },
    "Honey Tasting": { periods: 1, oneSemester: true },
  },
  freePeriods: ["None (free period)"],
  majors: Object.keys(MAJOR_COURSES),
  initialMajor: "Beekeeping",
  credits: ["Garden Lab"],
  settings: [],
  required: { Lower: ["Storytelling", "Number Games"], Upper: ["Storytelling"] },
  slots: [
    {
      id: "lower_lab", year: "Lower", label: "Lower lab",
      initial: "Garden Lab",
      options: (plan) => (plan.credits.includes("Garden Lab") ? ["None (free period)", "AP Launch Lab"] : ["Garden Lab", "AP Launch Lab"]),
    },
    {
      id: "upper_lab", year: "Upper", label: "Upper lab",
      initial: "None (free period)", fallback: "None (free period)", onMajorChange: () => "None (free period)",
      options: () => ["None (free period)", "AP Launch Lab"],
    },
    // the special rule: nobody launches anything without the safety class
    { id: "safety", year: "Upper", when: flies, courses: () => ["Launch Safety"] },
  ],
  majorCourses: (plan, year) => (year === "Upper" ? MAJOR_COURSES[plan.major]! : []),
  react: (plan, action) => {
    if (action.type === "credit") plan.picks.lower_lab = action.on ? "None (free period)" : "Garden Lab"
    // flying makes a first aid elective pointless
    if (flies(plan)) plan.electives.Upper = plan.electives.Upper!.filter((c) => c !== "First Aid")
  },
}
