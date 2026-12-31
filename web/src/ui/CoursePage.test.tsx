// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { App } from "./App"

const open = (path: string) => {
  cleanup()
  history.pushState(null, "", path)
  render(<App school={example} display={exampleDisplay} />)
}
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  vi.stubGlobal("scrollTo", () => {})
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

const click = (el: HTMLElement) => fireEvent.click(el)
const link = (name: string) => screen.getByRole("link", { name })
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name })
const title = () => screen.getByRole("heading", { level: 1 }).textContent
const yourPlan = () => within(screen.getByRole("region", { name: "Your plan" }))
const notes = () => yourPlan().getAllByRole("listitem").map((li) => li.textContent)

test("opens from explore, and back returns to the same search", async () => {
  open("/explore")
  fireEvent.change(screen.getByLabelText("Search courses"), { target: { value: "kite" } })
  click(link("Kite Club"))
  expect(location.pathname).toBe("/course/kite-club")
  expect(title()).toBe("Kite Club")
  click(within(screen.getByRole("main")).getByRole("button", { name: "Explore" }))
  await waitFor(() => expect(location.pathname).toBe("/explore"))
  expect(screen.getAllByRole("row")).toHaveLength(2)
})

test("a related course doesn't add another step to back", async () => {
  open("/explore")
  click(link("Kite Club"))
  const steps = history.length
  click(link("AP Map Making"))
  expect(title()).toBe("AP Map Making")
  expect(history.length).toBe(steps)
  fireEvent.keyDown(document.body, { key: "Escape" })   // same as the back button
  await waitFor(() => expect(location.pathname).toBe("/explore"))
})

test("electives are added and removed year by year", () => {
  open("/course/kite-club")
  expect(notes()).toEqual(["Lower3 openAdd", "Upper4 openAdd"])
  click(button("Add to Upper"))
  expect(notes()).toEqual(["Lower3 openAdd", "Upperin your planRemove"])
  expect(screen.getByRole("status").textContent).toContain("Added to upper year")
  click(link("Plan"))
  expect(within(screen.getByRole("region", { name: "Upper year" })).getByText("Kite Club")).toBeTruthy()
  open("/course/kite-club")
  click(button("Remove from Upper"))
  expect(notes()[1]).toBe("Upper4 openAdd")
  expect(screen.getByRole("status").textContent).toContain("Removed from upper year")
})

test("says why a year is blocked", () => {
  open("/course/ap-map-making")
  click(button("Add to Lower"))
  expect(notes()[1]).toBe("Upperalready in lowerAdd")
  expect(button("Add to Upper").disabled).toBe(true)
  open("/course/first-aid")
  expect(notes()[0]).toBe("Lowernot availableAdd")
})

test("courses that aren't electives explain where they fit", () => {
  open("/course/storytelling")
  expect(yourPlan().getByText(/^In your lower and upper year/)).toBeTruthy()
  open("/course/engine-building")
  expect(yourPlan().getByText("Only for Rocketry students. Your major is Beekeeping.")).toBeTruthy()
  open("/course/ap-launch-lab")
  expect(yourPlan().getByText(/^Not in your plan right now/)).toBeTruthy()
})

test("a major link shows just that major on explore", () => {
  open("/explore")
  fireEvent.change(screen.getByLabelText("Search courses"), { target: { value: "e" } })
  click(link("Hive Care"))
  click(screen.getAllByRole("link", { name: "Beekeeping" })[0]!)
  expect(location.pathname).toBe("/explore")
  expect(screen.getAllByRole("row").slice(1).map((r) => r.querySelector("td")!.textContent)).toEqual(["Hive Care", "Honey Tasting"])
})

test("dropdown cards also lead to the course, free periods don't", async () => {
  open("/plan")
  const upper = within(screen.getByRole("region", { name: "Upper year" }))
  expect(upper.queryByRole("link", { name: /^View/ })).toBeNull()   // starts as a free period
  fireEvent.change(upper.getByLabelText("Upper Lab"), { target: { value: "AP Launch Lab" } })
  click(upper.getByRole("link", { name: "View AP Launch Lab" }))
  expect(title()).toBe("AP Launch Lab")
  click(within(screen.getByRole("main")).getByRole("button", { name: "Plan" }))
  await waitFor(() => expect(location.pathname).toBe("/plan"))
})

test("the add panel is how you left it after looking at a course", async () => {
  open("/plan")
  click(within(screen.getByRole("region", { name: "Upper year" })).getByRole("button", { name: "Add a course" }))
  fireEvent.change(screen.getByLabelText("Search courses"), { target: { value: "kite" } })
  click(link("Kite Club"))
  expect(title()).toBe("Kite Club")
  expect(screen.queryByRole("complementary", { name: "Add courses" })).toBeNull()
  click(within(screen.getByRole("main")).getByRole("button", { name: "Plan" }))
  await waitFor(() => expect(location.pathname).toBe("/plan"))
  expect(screen.getByLabelText<HTMLInputElement>("Search courses").value).toBe("kite")
})

test("copying the link, and when the browser won't", async () => {
  const writeText = vi.fn(() => Promise.resolve())
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } })
  open("/course/kite-club")
  click(button("Copy link"))
  await screen.findByText("Link copied")
  expect(writeText).toHaveBeenCalledWith(location.href)
  expect(localStorage.length).toBe(0)   // not a change to the plan
  writeText.mockImplementation(() => Promise.reject(new Error("no")))
  click(button("Copy link"))
  await screen.findByText(/Couldn't copy/)
})

test("a bad link says so, and back goes to explore", () => {
  open("/course/nope")
  expect(title()).toBe("Course not found")
  click(within(screen.getByRole("main")).getByRole("button", { name: "Explore" }))
  expect(location.pathname).toBe("/explore")
})

test("explore and course pages both have the disclaimer", () => {
  for (const path of ["/explore", "/course/kite-club"]) {
    open(path)
    expect(screen.getByText("All of this is made up.")).toBeTruthy()
  }
})

test("each page has its own tab title", () => {
  const titles = ["/plan", "/explore", "/help", "/course/kite-club", "/course/nope"].map((path) => { open(path); return document.title })
  expect(titles).toEqual(["Plan Your Courses", "Explore Courses", "Help", "Kite Club", "Course not found"].map((t) => `CourseCrib - ${t}`))
  click(link("Plan"))
  expect(document.title).toBe("CourseCrib - Plan Your Courses")
})
