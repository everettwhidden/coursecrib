// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { App } from "./App"
import type { HomeText } from "./display"

const home: HomeText = {
  title: "Plan your days",
  tagline: "All of them.",
  drawing: { light: "light.svg", dark: "dark.svg" },
  about: { text: "Made up.", by: "Nobody" },
  helpOut: { text: "Please.", items: [
    { question: "Found a bug?", answer: ["Say so ", { text: "here", url: "https://example.com/bug" }, "."] },
    { question: "Bored?", answer: ["Same."] },
  ] },
  footer: { note: "Not real.", links: [{ text: "Code", url: "https://example.com/code" }] },
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  vi.stubGlobal("scrollTo", () => {})
  history.replaceState(null, "", "/")
  render(<App school={example} display={{ ...exampleDisplay, home }} />)
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  history.replaceState(null, "", "/")
})

const link = (name: string) => screen.getByRole("link", { name })
const drawing = () => document.querySelector(".hero img")!.getAttribute("src")

test("home is the first page, and leads to the plan and back", () => {
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Plan your days")
  expect(screen.queryByRole("region", { name: "Upper year" })).toBeNull()
  fireEvent.click(link("Go to plan"))
  expect(location.pathname).toBe("/plan")
  expect(screen.getByRole("region", { name: "Upper year" })).toBeTruthy()
  fireEvent.click(link("CourseCrib"))
  expect(location.pathname).toBe("/")
  fireEvent.click(link("Explore courses"))
  expect(location.pathname).toBe("/explore")
})

test("the first question starts open, and links work", () => {
  expect(screen.getByRole("button", { name: "Found a bug?" }).getAttribute("aria-expanded")).toBe("true")
  expect(screen.getByRole("button", { name: "Bored?" }).getAttribute("aria-expanded")).toBe("false")
  expect(link("here").getAttribute("href")).toBe("https://example.com/bug")
})

test("the drawing matches light and dark", () => {
  expect(drawing()).toBe("light.svg")
  fireEvent.click(screen.getByRole("button", { name: "Dark mode" }))
  expect(drawing()).toBe("dark.svg")
})
