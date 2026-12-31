// makes a file from the plan and saves it. each kind only loads its code when it's asked for
import type { Plan, School } from "../engine/types"
import type { Display } from "../ui/display"
import type { Rgb } from "./excel"
import { planData } from "./planData"

export type Format = "xlsx" | "pdf" | "png"

// turns any css color into "rgb(1, 2, 3)", even light-dark() and variables, by letting the browser do it
function colorOf(css: string, scheme = ""): string {
  const el = document.createElement("i")
  el.style.colorScheme = scheme
  el.style.color = css
  document.body.append(el)
  const color = getComputedStyle(el).color
  el.remove()
  return color
}

async function makeFile(format: Format, school: School, display: Display, plan: Plan): Promise<Blob> {
  const data = planData(school, display, plan)
  if (format === "xlsx") {
    const { planExcel } = await import("./excel")
    // always the light mode colors, spreadsheets are white
    const rgbOf = (css: string) => colorOf(css, "light").match(/[\d.]+/g)!.slice(0, 3).map(Number) as Rgb
    return new Blob([planExcel(data, rgbOf)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
  }
  if (format === "pdf") {
    const { planPdf } = await import("./pdf")
    return new Blob([planPdf(data, new Date().toLocaleDateString("en-US"))], { type: "application/pdf" })
  }
  const { planImage } = await import("./image")
  return planImage(data, (css) => colorOf(css), getComputedStyle(document.body).fontFamily)
}

export async function downloadPlan(format: Format, school: School, display: Display, plan: Plan) {
  const url = URL.createObjectURL(await makeFile(format, school, display, plan))
  const link = document.createElement("a")
  link.href = url
  link.download = `${(display.shortName ?? school.name).toLowerCase().replace(/[^a-z0-9]+/g, "_")}_plan.${format}`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)   // safari needs it to stick around for a bit
}
