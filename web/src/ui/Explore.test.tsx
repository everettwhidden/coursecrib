// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { App } from "./App"

const open = (path = "/explore") => {
  history.replaceState(null, "", path)
  render(<App school={example} display={exampleDisplay} />)
}
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  vi.stubGlobal("scrollTo", () => {})
  open()
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  history.replaceState(null, "", "/")
})

const click = (el: HTMLElement) => fireEvent.click(el)
const button = (name: string) => screen.getByRole("button", { name })
const rows = () => screen.getAllByRole("row").slice(1).map((r) => r.querySelector("td")!.textContent)
const search = (value: string) => fireEvent.change(screen.getByLabelText("Search courses"), { target: { value } })

test("lists every course a to z", () => {
  expect(rows()).toHaveLength(Object.keys(example.courses).length)
  expect(rows()[0]).toBe("AP Launch Lab")
  expect(rows().at(-1)).toBe("Storytelling")
})

test("search looks at names and descriptions", () => {
  search("  LAB ")
  expect(rows()).toEqual(["AP Launch Lab", "Garden Lab"])
  search("string")
  expect(rows()).toEqual(["Kite Club"])
  search("zzz")
  expect(rows()).toEqual([])
  expect(screen.getByText("No courses found")).toBeTruthy()
})

test("filters: any pick in a group, but every group", () => {
  click(button("AP"))
  expect(rows()).toEqual(["AP Launch Lab", "AP Map Making"])
  click(button("Elective"))
  expect(rows()).toEqual(["AP Map Making"])
  click(button("Non-elective"))   // both = either
  expect(rows()).toEqual(["AP Launch Lab", "AP Map Making"])
  click(button("2 periods"))
  expect(rows()).toEqual(["AP Launch Lab"])
  expect(button("Filters").textContent).toBe("Filters(4)")
  click(button("Clear"))
  expect(rows()).toHaveLength(Object.keys(example.courses).length)
  click(button("1 semester"))
  expect(rows()).toEqual(["Honey Tasting"])
})

test("sorting", () => {
  const sort = (value: string) => fireEvent.change(screen.getByLabelText("Sort"), { target: { value } })
  const az = rows()
  sort("Z-A")
  expect(rows()).toEqual([...az].reverse())
  sort("Grade level")
  expect(rows().slice(-4)).toEqual(["Engine Building", "First Aid", "Hive Care", "Honey Tasting"])   // upper only
})

test("typing in the major box, enter picks and backspace takes it back", () => {
  const majors = screen.getByLabelText("Majors", { selector: "input" })
  fireEvent.change(majors, { target: { value: "rock" } })
  const menu = within(screen.getByRole("group", { name: "Majors" }))
  expect(menu.getAllByRole("button").map((b) => b.textContent)).toEqual(["Rocketry"])
  fireEvent.keyDown(majors, { key: "Enter" })
  expect(rows()).toEqual(["Engine Building"])
  fireEvent.keyDown(majors, { key: "Backspace" })
  expect(rows()).toHaveLength(Object.keys(example.courses).length)
  fireEvent.change(majors, { target: { value: "zzz" } })
  expect(screen.getByText("No matches")).toBeTruthy()
})

test("grid view shows the count", () => {
  click(button("Show as grid"))
  click(button("AP"))
  expect(screen.getByText(/^Showing/).textContent).toBe(`Showing 2 of ${Object.keys(example.courses).length} courses`)
  expect(screen.getByRole("heading", { name: "AP Map Making" })).toBeTruthy()
  click(button("Show as rows"))
  expect(rows()).toEqual(["AP Launch Lab", "AP Map Making"])
})

test("tabs switch pages, and explore remembers the search", () => {
  search("kite")
  click(screen.getByRole("link", { name: "Plan" }))
  expect(location.pathname).toBe("/plan")
  expect(screen.getByRole("region", { name: "Upper year" })).toBeTruthy()
  expect(screen.queryByRole("table")).toBeNull()
  click(screen.getByRole("link", { name: "Explore" }))
  expect(location.pathname).toBe("/explore")
  expect(rows()).toEqual(["Kite Club"])
})

test("a school without a catalog has no explore page", () => {
  cleanup()
  history.replaceState(null, "", "/explore")
  render(<App school={example} display={{ ...exampleDisplay, catalog: undefined }} />)
  expect(screen.queryByRole("link", { name: "Explore" })).toBeNull()
  expect(screen.getByRole("region", { name: "Upper year" })).toBeTruthy()
})
