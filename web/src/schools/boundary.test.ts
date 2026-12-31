// school-specific things stay in their school's folder, and none of this needs react
import { readFileSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { expect, test } from "vitest"
import { bths } from "./bths"

const src = fileURLToPath(new URL("..", import.meta.url))
const files = readdirSync(src, { recursive: true, encoding: "utf-8" }).filter((f) => /\.(tsx?|json|css|html)$/.test(f))
const read = (file: string) => readFileSync(src + file, "utf-8")

const THIS_FILE = "schools/boundary.test.ts"   // has to say what it's looking for
const outside = files.filter((f) => !f.startsWith("schools/bths/") && f !== THIS_FILE)

test("nothing outside the school's folder names it, its courses or its majors", () => {
  const names = [bths.name, "Brooklyn", "BTHS Planner", ...Object.keys(bths.courses), ...bths.majors]
  const found = outside.flatMap((file) => {
    const text = read(file)
    return names
      // whole words only, so "Bandwidth" isn't "Band"
      .filter((name) => new RegExp(`(?<!\\w)${RegExp.escape(name)}(?!\\w)`).test(text))
      .map((name) => `${file}: ${name}`)
  })
  expect(found).toEqual([])
})

test("the engine and the schools don't import react", () => {
  const rules = files.filter((f) => /^(engine|schools)\/.*\.tsx?$/.test(f) && f !== THIS_FILE)
  expect(rules.length).toBeGreaterThan(5)
  expect(rules.filter((f) => /from "react|import "react/.test(read(f)))).toEqual([])
})
