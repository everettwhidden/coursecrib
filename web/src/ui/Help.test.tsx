// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { App } from "./App"

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  vi.stubGlobal("scrollTo", () => {})
  history.replaceState(null, "", "/help")
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  history.replaceState(null, "", "/")
})

const isOpen = (text: string) => screen.getByRole("button", { name: text }).getAttribute("aria-expanded") === "true"
const tab = (name: string) => screen.getByRole("link", { name })

test("questions open, and stay open after visiting another page", () => {
  render(<App school={example} display={exampleDisplay} />)
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Basics", "Limits"])
  expect(isOpen("How long is a day?")).toBe(false)
  fireEvent.click(screen.getByRole("button", { name: "How long is a day?" }))
  expect(isOpen("How long is a day?")).toBe(true)
  expect(isOpen("Is this school real?")).toBe(false)
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Lower: 8 periods", "Upper: 8 periods"])

  fireEvent.click(screen.getByRole("button", { name: "Is this school real?" }))
  fireEvent.click(screen.getByRole("button", { name: "Is this school real?" }))
  expect(isOpen("Is this school real?")).toBe(false)

  fireEvent.click(tab("Plan"))
  expect(location.pathname).toBe("/plan")
  expect(screen.getByRole("region", { name: "Upper year" })).toBeTruthy()
  fireEvent.click(tab("Help"))
  expect(tab("Help").getAttribute("aria-current")).toBe("page")
  expect(isOpen("How long is a day?")).toBe(true)
})

test("a school without help text has no help page", () => {
  render(<App school={example} display={{ ...exampleDisplay, help: undefined }} />)
  expect(screen.queryByRole("link", { name: "Help" })).toBeNull()
  expect(screen.getByRole("region", { name: "Upper year" })).toBeTruthy()
})
