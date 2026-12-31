// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import { start } from "../engine/actions"
import { example } from "../schools/example"
import { exampleDisplay } from "../schools/example/display"
import { DownloadMenu } from "./DownloadMenu"

const downloadPlan = vi.hoisted(() => vi.fn())
vi.mock("../download", () => ({ downloadPlan }))

const { plan } = start(example)
const open = () => {
  const dispatch = vi.fn()
  render(<DownloadMenu school={example} display={exampleDisplay} plan={plan} dispatch={dispatch} />)
  fireEvent.click(screen.getByRole("button", { name: "Download plan" }))
  return dispatch
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); downloadPlan.mockReset() })

test("picking a format downloads it and closes the menu", () => {
  open()
  fireEvent.click(screen.getByRole("button", { name: /PDF/ }))
  expect(downloadPlan).toHaveBeenCalledWith("pdf", example, exampleDisplay, plan)
  expect(screen.queryByRole("group")).toBeNull()
})

test("escape and clicking away close it", () => {
  open()
  fireEvent.keyDown(document.body, { key: "Escape" })
  expect(screen.queryByRole("group")).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Download plan" }))
  fireEvent.pointerDown(document.body)
  expect(screen.queryByRole("group")).toBeNull()
})

test("says so when it doesn't work", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  downloadPlan.mockRejectedValue(new Error("offline"))
  const dispatch = open()
  fireEvent.click(screen.getByRole("button", { name: /Image/ }))
  await waitFor(() => expect(dispatch).toHaveBeenCalledWith({ type: "say", message: expect.stringContaining("Couldn't make the download") }))
})
