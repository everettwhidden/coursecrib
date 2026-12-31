// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { App } from "./App"

// uses the made up school, the ui shouldn't need a real one
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))   // jsdom doesn't have it
  vi.stubGlobal("innerWidth", 1600)
  render(<App school={example} display={exampleDisplay} />)
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

const upper = () => within(screen.getByRole("region", { name: "Upper year" }))
const panel = () => within(screen.getByRole("complementary", { name: "Add courses" }))
const click = (el: HTMLElement) => fireEvent.click(el)
const pick = (value: string) => fireEvent.change(upper().getByLabelText("Upper Lab"), { target: { value } })
const addToUpper = (course: string) => {
  click(upper().getByRole("button", { name: "Add a course" }))
  click(panel().getByRole("button", { name: `Add ${course}` }))
}

test("shows each year with its counts", () => {
  expect(screen.getAllByRole("region")).toHaveLength(2)
  expect(upper().getByText("4/8 periods")).toBeTruthy()
  expect(upper().getByText("0/1 APs")).toBeTruthy()
})

test("picking a course updates the plan", () => {
  pick("AP Launch Lab")
  expect(upper().getByText("Launch Safety")).toBeTruthy()
  expect(upper().getByText("1/1 APs")).toBeTruthy()
})

test("a side effect can be undone from the toast", () => {
  addToUpper("First Aid")
  pick("AP Launch Lab")
  expect(screen.getByRole("status").textContent).toContain("Removed First Aid from upper year")
  click(screen.getByRole("button", { name: "Undo" }))
  expect(upper().getByText("First Aid")).toBeTruthy()
  expect(upper().queryByText("Launch Safety")).toBeNull()
  expect(screen.queryByRole("button", { name: "Undo" })).toBeNull()
})

test("the undo button goes away once something else changes", () => {
  addToUpper("First Aid")
  pick("AP Launch Lab")
  fireEvent.change(screen.getByLabelText("Major"), { target: { value: "Rocketry" } })
  expect(screen.queryByRole("button", { name: "Undo" })).toBeNull()
})

test("courses that don't fit are hidden until asked for", () => {
  pick("AP Launch Lab")
  click(upper().queryByRole("button", { name: "Add a course" }) ?? screen.getByRole("region", { name: "Lower year" }).querySelector<HTMLElement>("button.add")!)
  click(panel().getByRole("button", { name: "Upper" }))
  expect(panel().queryByText("AP Map Making")).toBeNull()
  click(panel().getByRole("button", { name: /more that don't fit/ }))
  expect(panel().getByText("AP Map Making")).toBeTruthy()
})

test("electives can be removed, and toasts close on their own", () => {
  vi.useFakeTimers()
  addToUpper("Kite Club")
  expect(screen.getByRole("status").textContent).toContain("Added to upper year")
  fireEvent.click(upper().getByRole("button", { name: "Remove Kite Club" }))
  expect(upper().queryByText("Kite Club")).toBeNull()
  addToUpper("Kite Club")
  act(() => { vi.advanceTimersByTime(5000) })
  expect(screen.getByRole("status").textContent).toBe("")
})

test("the subject filter takes more than one subject", () => {
  cleanup()
  const subjects: Record<string, string> = { "First Aid": "Health", "Kite Club": "Clubs" }
  render(<App school={example} display={{ ...exampleDisplay, subject: (c) => subjects[c] ?? "Other" }} />)
  click(upper().getByRole("button", { name: "Add a course" }))
  const listed = () => panel().queryAllByRole("button", { name: /^Add / }).map((b) => b.getAttribute("aria-label"))
  const all = listed()
  expect(all.length).toBeGreaterThan(2)

  click(panel().getByRole("button", { name: "Subjects: none" }))
  click(panel().getByRole("button", { name: "Health" }))
  expect(panel().queryByRole("button", { name: "Health" })).toBeNull()   // moved to the box
  expect(listed()).toEqual(["Add First Aid"])
  click(panel().getByRole("button", { name: "Clubs" }))
  expect(listed().sort()).toEqual(["Add First Aid", "Add Kite Club"])
  click(panel().getByRole("button", { name: "Remove Health" }))
  expect(listed()).toEqual(["Add Kite Club"])
  expect(panel().getByRole("button", { name: "Health" })).toBeTruthy()   // and back
  click(panel().getByRole("button", { name: "Clear subjects" }))
  expect(listed()).toEqual(all)

  // first escape closes the menu, second one the panel
  fireEvent.keyDown(document.body, { key: "Escape" })
  expect(panel().queryByRole("button", { name: "Health" })).toBeNull()
  fireEvent.keyDown(document.body, { key: "Escape" })
  expect(screen.queryByRole("complementary", { name: "Add courses" })).toBeNull()
})

const refresh = () => {
  cleanup()
  render(<App school={example} display={exampleDisplay} />)
}

test("the plan is still there after a refresh", () => {
  addToUpper("Kite Club")
  pick("AP Launch Lab")
  refresh()
  expect(upper().getByText("Kite Club")).toBeTruthy()
  expect(upper().getByText("Launch Safety")).toBeTruthy()
  expect(screen.getByRole("status").textContent).toBe("")
})

test("opening the page doesn't touch what's saved, and a bad save doesn't crash it", () => {
  expect(localStorage.length).toBe(0)
  addToUpper("Kite Club")
  const key = localStorage.key(0)!

  const old = localStorage.getItem(key)!.replace("Kite Club", "Old Club")
  localStorage.setItem(key, old)
  refresh()
  expect(screen.getByRole("status").textContent).toContain("Some courses changed")
  expect(localStorage.getItem(key)).toBe(old)

  localStorage.setItem(key, "{oops")
  refresh()
  expect(upper().getByText("4/8 periods")).toBeTruthy()
})

test("works when the browser blocks storage", () => {
  const blocked = () => { throw new Error("blocked") }
  const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked)
  const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked)
  refresh()
  addToUpper("Kite Club")
  expect(upper().getByText("Kite Club")).toBeTruthy()
  get.mockRestore()
  set.mockRestore()
})

test("credits move between the list and the box, and clearing them can be undone", () => {
  const box = (picked: string) => screen.getByRole("button", { name: `Already took: ${picked}` })
  click(box("none"))
  click(screen.getByRole("button", { name: "Garden Lab" }))
  expect(box("Garden Lab")).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Garden Lab" })).toBeNull()

  click(screen.getByRole("button", { name: "Clear already took" }))
  expect(box("none")).toBeTruthy()
  click(screen.getByRole("button", { name: "Undo" }))
  expect(box("Garden Lab")).toBeTruthy()

  click(screen.getByRole("button", { name: "Remove Garden Lab" }))
  expect(box("none")).toBeTruthy()
})

test("reset clears everything and can be undone", () => {
  click(screen.getByRole("button", { name: "Reset" }))   // nothing to reset yet
  expect(screen.getByRole("status").textContent).toBe("")
  addToUpper("Kite Club")
  fireEvent.change(screen.getByLabelText("Major"), { target: { value: "Rocketry" } })
  addToUpper("Kite Club")
  click(screen.getByRole("button", { name: "Reset" }))
  expect(upper().queryByText("Kite Club")).toBeNull()
  expect(screen.getByLabelText<HTMLSelectElement>("Major").value).toBe("Beekeeping")
  click(screen.getByRole("button", { name: "Reset" }))   // again, shouldn't lose the undo

  click(screen.getByRole("button", { name: "Undo" }))
  expect(upper().getByText("Kite Club")).toBeTruthy()
  expect(screen.getByLabelText<HTMLSelectElement>("Major").value).toBe("Rocketry")
})

test("light or dark is remembered once it's picked", () => {
  expect(localStorage.getItem("theme")).toBeNull()
  click(screen.getByRole("button", { name: "Dark mode" }))
  refresh()
  expect(document.documentElement.dataset.theme).toBe("dark")
  expect(screen.getByRole("button", { name: "Light mode" })).toBeTruthy()
})

test("the plan's options move into a popup when there's no room", () => {
  cleanup()
  vi.stubGlobal("innerWidth", 390)
  render(<App school={example} display={exampleDisplay} />)
  expect(screen.queryByLabelText("Major")).toBeNull()

  click(screen.getByRole("button", { name: "Options" }))
  const sheet = within(screen.getByRole("dialog", { name: "Options" }))
  fireEvent.change(sheet.getByLabelText("Major"), { target: { value: "Rocketry" } })
  expect(upper().getByText("Engine Building")).toBeTruthy()
  expect(screen.getByRole("dialog")).toBeTruthy()   // stays open to change more

  fireEvent.keyDown(document.body, { key: "Escape" })
  expect(screen.queryByRole("dialog")).toBeNull()
})
