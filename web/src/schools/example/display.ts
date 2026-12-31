import type { Display } from "../../ui/display"
import { example } from "."

const ELECTIVES = ["AP Map Making", "First Aid", "Kite Club"]

export const exampleDisplay: Display = {
  kinds: [
    { id: "Core", color: "steelblue" },
    { id: "Lab", color: "seagreen" },
    { id: "Major", color: "crimson", major: true },
    { id: "Elective", color: "darkorange" },
  ],
  kindOf: ({ from }) => (from === "major" ? "Major" : from === "elective" ? "Elective" : from === "slot" ? "Lab" : "Core"),
  creditsTitle: "Already took",
  help: [
    { title: "Basics", items: [{ question: "Is this school real?", answer: "No." }] },
    { title: "Limits", items: [{ question: "How long is a day?", answer: "It depends.", list: [["Lower", "8 periods"], ["Upper", "8 periods"]] }] },
  ],
  catalog: {
    subjects: ["Outdoors", "Indoors"],
    disclaimer: "All of this is made up.",
    courses: Object.entries(example.courses).map(([name, course]) => {
      const isElective = ELECTIVES.includes(name)
      const majors = example.majors.filter((major) => example.majorCourses({ major } as never, "Upper").includes(name))
      return {
        name,
        summary: `A bit of ${name.toLowerCase()}.`,
        description: name === "Kite Club" ? "Wind, string and patience." : "",
        subject: /Garden|Map|Kite|Hive|Launch/.test(name) ? "Outdoors" : "Indoors",
        grades: course.electiveYears ?? (majors.length ? ["Upper"] : ["Lower"]),
        periods: course.periods,
        semesters: course.oneSemester ? 1 : 2,
        isAp: !!course.isAp,
        isElective,
        credit: isElective ? "Elective" : majors.length ? "Major" : "Core",
        majors,
        requiredIn: majors.length ? [{ year: "Upper", majors }] : [],
        credits: 1,
        links: [],
      }
    }),
  },
}
