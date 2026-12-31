import { strFromU8, unzipSync } from "fflate"
import { expect, test } from "vitest"
import { act, start } from "../engine/actions"
import type { Action, School } from "../engine/types"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { planExcel } from "./excel"
import { planPdf } from "./pdf"
import { planData } from "./planData"

const dataAfter = (school: School, ...actions: Action[]) => {
  const { plan } = actions.reduce((session, action) => act(school, session, action).session, start(school))
  return planData(school, exampleDisplay, plan)
}
const launch: Action = { type: "pick", slot: "upper_lab", value: "AP Launch Lab" }
const sheets = (data: ReturnType<typeof planData>) => {
  const files = unzipSync(planExcel(data, () => [0, 100, 200]))
  return { plan: strFromU8(files["xl/worksheets/sheet1.xml"]!), courses: strFromU8(files["xl/worksheets/sheet2.xml"]!) }
}

test("lists what's in the plan, without free periods", () => {
  const upper = dataAfter(example).years[1]!
  expect(upper.courses.map((c) => [c.name, c.kind.id, c.cost])).toEqual([["Storytelling", "Core", 2], ["Hive Care", "Major", 1], ["Honey Tasting", "Major", 0.5]])
  expect([upper.periods, upper.aps]).toEqual([4, 0])
})

test("a double one-semester course only counts as half when it has a partner", () => {
  const costs = (...names: string[]) => {
    const courses = { ...example.courses, "Pond Lab": { periods: 2, oneSemester: true }, "Cave Lab": { periods: 2, oneSemester: true } }
    const school = { ...example, courses, required: { Lower: names, Upper: [] } }
    const lower = dataAfter(school).years[0]!
    return [lower.courses.filter((c) => names.includes(c.name)).map((c) => c.cost), lower.periods]
  }
  expect(costs("Pond Lab")).toEqual([[2], 3])   // garden lab is the other period
  expect(costs("Pond Lab", "Cave Lab")).toEqual([[1, 1], 3])
})

test("the spreadsheet has the courses, and counts with formulas", () => {
  const { plan, courses } = sheets(dataAfter(example, launch))
  expect(plan).toContain("AP Launch Lab")
  // two years, so the upper courses are in D and their periods in E. header is row 10, 5 courses, 3 empty rows
  expect(plan).toContain("<f>ROUNDUP(SUM(E11:E18),0)</f><v>7</v>")
  expect(plan).toContain('<f>COUNTIF(D11:D18,&quot;AP *&quot;)</f><v>1</v>')
  expect(courses).toContain('<autoFilter ref="A1:G9"/>')
})

test("odd characters don't break the spreadsheet", () => {
  const data = { ...dataAfter(example), major: `Arts & "Crafts" <3` }
  expect(sheets(data).plan).toContain("Arts &amp; &quot;Crafts&quot; &lt;3")
})

test("the pdf is one page with every course and a * on major ones", () => {
  const data = dataAfter(example, launch)
  const text = new TextDecoder("latin1").decode(planPdf(data, "1/2/2030"))
  expect(text.match(/\/Type \/Page\b(?!s)/g)).toHaveLength(1)
  for (const { courses } of data.years) for (const c of courses) expect(text).toContain(`(${c.name}${c.kind.major ? " *" : ""})`)
  expect(text).toContain("Example Academy: 2-Year Course Plan")
  expect(text).toContain("on 1/2/2030.")
})
